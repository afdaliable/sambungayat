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
