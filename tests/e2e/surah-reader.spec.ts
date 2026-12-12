import { readFileSync } from "node:fs";
import { audioUrl } from "@sambungayat/quiz-engine/reciters";
import type { SurahFile } from "@sambungayat/quiz-engine/quran/types";
import { expect, test } from "@playwright/test";

const surah = (n: string) =>
  JSON.parse(readFileSync(`public/data/v1/surah/${n}.json`, "utf8")) as SurahFile;

test.describe("static reader", () => {
  test.use({ javaScriptEnabled: false });

  test("An-Naba has 40 translated ayahs, the Basmalah and a working fragment without JS", async ({ page }) => {
    await page.goto("/surah/an-naba#ayah-12");
    await expect(page).toHaveTitle(/An-Naba/i);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("An-Naba");
    await expect(page.locator("[data-basmalah]")).toHaveText(surah("001").ayahs[0]!.ar);
    await expect(page.locator("[data-reader] > li")).toHaveCount(40);
    const target = page.locator("#ayah-12:target");
    await expect(target).toBeInViewport();
    const verse = surah("078").ayahs[11]!;
    await expect(target.locator("p[lang=ar]")).toHaveText(verse.ar);
    await expect(target.locator("p:not([lang])")).toHaveText(verse.id);
    await expect(target.getByRole("button")).toHaveCount(0);
    await expect(page.getByRole("group", { name: "Mode hafalan" })).toHaveCount(0);
  });

  test("translated juz ranges link to the first included ayah", async ({ page }) => {
    await page.goto("/en/juz/2");
    const link = page.getByRole("link", { name: /Al-Baqarah/ });
    await expect(link).toContainText("Ayah 142–252");
    await expect(link).toHaveAttribute("href", "/en/surah/al-baqarah#ayah-142");
    await link.click();
    const target = page.locator("#ayah-142:target");
    await expect(target).toBeInViewport();
    const texts = JSON.parse(readFileSync("public/data/v1/tr/en/002.json", "utf8")) as string[];
    await expect(target.locator("p:not([lang])")).toHaveText(texts[141]!);
  });

  test("Al-Fatihah and At-Taubah have no separate Basmalah header", async ({ page }) => {
    for (const slug of ["al-fatihah", "at-taubah"]) {
      await page.goto(`/surah/${slug}`);
      await expect(page.locator("#ayah-1")).toBeAttached();
      await expect(page.locator("[data-basmalah]")).toHaveCount(0);
    }
  });
});

test("reader fetches the selected reciter on demand and resets quietly on failure", async ({ page }) => {
  const reciter = "Husary_128kbps";
  const url = audioUrl(reciter, 78, 12);
  await page.addInitScript((id) => localStorage.setItem("sa:v1:settings", JSON.stringify({ reciter: id })), reciter);
  const requests: string[] = [];
  await page.route("https://everyayah.com/**", async (route) => {
    requests.push(route.request().url());
    await route.abort();
  });
  await page.goto("/surah/an-naba#ayah-12");
  const button = page.locator("#ayah-12").getByRole("button", { name: "Putar audio ayat 12" });
  await expect(button).toBeVisible();
  expect(requests).toEqual([]);
  await button.click();
  await expect.poll(() => requests).toEqual([url]);
  await expect(button).toHaveAttribute("aria-pressed", "false");
  await expect(button).toBeEnabled();
});

test("short surah can hide and reveal a single ayah via keyboard without shifting the row", async ({ page }) => {
  await page.goto("/en/surah/al-fatihah");
  const showAll = page.getByRole("radio", { name: "Show all" });
  const first = page.locator("#ayah-1");
  const arabic = first.locator("p[lang=ar]");
  await expect(showAll).toBeChecked();
  await expect(arabic).toBeVisible();
  await showAll.press("ArrowRight");
  await expect(page.getByRole("radio", { name: "Hide ayah text" })).toBeChecked();
  await expect(arabic).toBeHidden();
  await expect(first.locator("p:not([lang])")).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const height = await first.evaluate((row) => row.getBoundingClientRect().height);
  const reveal = first.getByRole("button", { name: "Reveal ayah 1" });
  await expect(reveal).toHaveAttribute("aria-expanded", "false");
  await reveal.press("Enter");
  await expect(first.getByRole("button", { name: "Hide ayah 1" })).toHaveAttribute("aria-expanded", "true");
  await expect(arabic).toBeVisible();
  await expect(page.locator("#ayah-2 p[lang=ar]")).toBeHidden();
  expect(await first.evaluate((row) => row.getBoundingClientRect().height)).toBe(height);
  await first.getByRole("button", { name: "Hide ayah 1" }).press("Space");
  await expect(arabic).toBeHidden();
  await showAll.check();
  await expect(arabic).toBeVisible();
  await expect(reveal).toHaveCount(0);
});

test("first word and translation preferences persist on Al-Baqarah without persisting individual reveals", async ({ page }) => {
  await page.goto("/en/surah/al-baqarah");
  await expect(page.locator("[data-reader] > li")).toHaveCount(286);
  const mode = page.getByRole("radio", { name: "First word only" });
  const translation = page.getByRole("checkbox", { name: "Show translation" });
  await mode.check();
  await translation.uncheck();
  const row = page.locator("#ayah-286");
  const arabic = row.locator("p[lang=ar]");
  const first = arabic.locator("span").first();
  const rest = arabic.locator("span").last();
  const verse = surah("002").ayahs[285]!;
  await expect(first).toHaveText(verse.words[0]!);
  await expect(first).toBeVisible();
  await expect(rest).toBeHidden();
  await page.evaluate(() => document.fonts.ready);
  const height = await row.evaluate((element) => element.getBoundingClientRect().height);
  await row.getByRole("button", { name: "Reveal ayah 286" }).click();
  await expect(rest).toBeVisible();
  expect(await arabic.textContent()).toBe(verse.ar);
  expect(await row.evaluate((element) => element.getBoundingClientRect().height)).toBe(height);
  await expect(row.locator("p:not([lang])")).toBeHidden();
  await page.reload();
  await expect(mode).toBeChecked();
  await expect(translation).not.toBeChecked();
  await expect(first).toBeVisible();
  await expect(rest).toBeHidden();
  await expect(row.locator("p:not([lang])")).toBeHidden();
});

test("saved controls and visibility apply before reader modules load", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("sa:v1:reader", JSON.stringify({ mode: "hide", showTranslation: false }));
  });
  await page.route("**/_astro/*.js", (route) => route.abort());
  await page.goto("/en/surah/al-fatihah");
  await expect(page.getByRole("radio", { name: "Hide ayah text" })).toBeChecked();
  await expect(page.getByRole("radio", { name: "Show all" })).not.toBeChecked();
  await expect(page.getByRole("checkbox", { name: "Show translation" })).not.toBeChecked();
  const first = page.locator("#ayah-1");
  await expect(first.locator("[data-audio-ayah]")).toBeHidden();
  await expect(first.locator("p[lang=ar]")).toBeHidden();
  await expect(first.locator("p:not([lang])")).toBeHidden();
});
