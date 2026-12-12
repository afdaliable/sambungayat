import { readFileSync } from "node:fs";
import { audioUrl } from "@sambungayat/quiz-engine/reciters";
import type { SurahFile } from "@sambungayat/quiz-engine/quran/types";
import { expect, test } from "@playwright/test";
import { AUDIO_CACHE } from "../../src/lib/audioCache";

const surah = (n: string) =>
  JSON.parse(readFileSync(`public/data/v1/surah/${n}.json`, "utf8")) as SurahFile;

test.describe("static reader", () => {
  test.use({ javaScriptEnabled: false });

  for (const { prefix, lang, meaning } of [
    { prefix: "", lang: "id", meaning: "Pembukaan" },
    { prefix: "/en", lang: "en", meaning: "The Opening" },
    { prefix: "/ar", lang: "en", meaning: "The Opening" },
  ]) {
    test(`shows the surah name meaning in the list, detail and reader at ${prefix || "/"}`, async ({ page }) => {
      await page.goto(`${prefix}/surah`);
      const link = page.locator(`a[href="${prefix}/surah/al-fatihah"]`);
      const listMeaning = link.getByText(meaning, { exact: true });
      await expect(listMeaning).toBeVisible();
      await expect(listMeaning).toHaveAttribute("lang", lang);
      await link.click();
      const main = page.locator("main");
      const meanings = main.getByText(meaning, { exact: true });
      await expect(meanings).toHaveCount(2);
      await expect(meanings.first()).toBeVisible();
      await expect(meanings.first()).toHaveAttribute("lang", lang);
      const readerMeaning = main.locator("[data-reader-section] header").getByText(meaning, { exact: true });
      await expect(readerMeaning).toBeVisible();
      await expect(readerMeaning).toHaveAttribute("lang", lang);
    });
  }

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

test("reader fetches the selected reciter on demand and stops a failed loop", async ({ page }) => {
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
  await page.locator("#ayah-12").getByRole("combobox", { name: "Pemutaran" }).selectOption("loop");
  await button.click();
  await expect.poll(() => requests).toEqual([url]);
  await expect(page.getByRole("status").filter({ hasText: "Audio tidak dapat diputar." })).toHaveCount(1);
  await expect(page.getByText(/^Audio tidak dapat diputar/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Hentikan audio" })).toBeHidden();
  await expect(button).toHaveAttribute("aria-pressed", "false");
  await expect(button).toBeEnabled();
});

test("reader repeats and advances through downloaded audio offline", async ({ page, context }) => {
  await page.goto("/");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.goto("/en/surah/an-nas");
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);

  const wav = Buffer.alloc(44 + 2400, 128);
  wav.write("RIFF", 0);
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write("WAVEfmt ", 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(8000, 24);
  wav.writeUInt32LE(8000, 28);
  wav.writeUInt16LE(1, 32);
  wav.writeUInt16LE(8, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(wav.length - 44, 40);
  const reciter = "Husary_128kbps";
  const urls = [5, 6].map((ayah) => audioUrl(reciter, 114, ayah));
  await page.evaluate(async ({ wav, urls, reciter, cacheName }) => {
    localStorage.setItem("sa:v1:settings", JSON.stringify({ reciter }));
    const cache = await caches.open(cacheName);
    for (const url of urls) {
      await cache.put(url, new Response(Uint8Array.from(atob(wav), (c) => c.charCodeAt(0)), {
        headers: { "Content-Type": "audio/wav" },
      }));
    }
    const reader = document.querySelector<HTMLElement>("[data-reader-section]")!;
    const audio = reader.querySelector("audio")!;
    audio.addEventListener("ended", () => {
      reader.dataset.ended = (reader.dataset.ended ?? "") + new URL(audio.src).pathname.slice(-7, -4) + " ";
    }, { capture: true });
  }, { wav: wav.toString("base64"), urls, reciter, cacheName: AUDIO_CACHE });
  await context.setOffline(true);
  expect(await page.evaluate(async (url) => (await fetch(url, { headers: { Range: "bytes=0-43" } })).status, urls[0]!)).toBe(206);

  const section = page.locator("[data-reader-section]");
  const fifth = page.locator("#ayah-5");
  const sixth = page.locator("#ayah-6");
  const mode = fifth.getByRole("combobox", { name: "Playback", exact: true });
  const gap = fifth.getByRole("combobox", { name: "Pause between plays" });
  const play = fifth.getByRole("button", { name: "Play ayah 5" });
  await expect(section.locator("audio")).toHaveCount(1);
  await mode.selectOption("3");
  await play.press("Enter");
  await expect(section).toHaveAttribute("data-ended", "005 005 005 ");
  await expect(play).toHaveAttribute("aria-pressed", "false");

  await mode.selectOption("continuous");
  await gap.selectOption("1");
  await play.click();
  await expect(fifth).toHaveAttribute("data-audio-current", "");
  await expect(section).toHaveAttribute("data-ended", "005 005 005 005 ");
  await expect(fifth).toHaveAttribute("data-audio-current", "");
  await expect(sixth).toBeInViewport();
  await expect(section).toHaveAttribute("data-ended", "005 005 005 005 006 ");
  await expect(sixth.getByRole("button", { name: "Play ayah 6" })).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByRole("button", { name: "Stop audio" })).toBeHidden();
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
