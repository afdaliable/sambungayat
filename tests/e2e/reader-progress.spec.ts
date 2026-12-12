import { expect, test } from "@playwright/test";

test.use({ serviceWorkers: "block" });

const key = "sa:v1:reader";

test("the home card is hidden without a valid position, even before modules load", async ({
  page,
}) => {
  await page.goto("/");
  const card = page.locator("[data-continue-reading]");
  await expect(card).toBeHidden();
  expect(await card.boundingBox()).toBeNull();
  await page.evaluate((key) => localStorage.setItem(key, '{"last":{"s":1,"a":8}}'), key);
  await page.reload();
  await expect(card).toBeHidden();
  await page.evaluate((key) => localStorage.setItem(key, '{"last":{"s":1,"a":7}}'), key);
  await page.route("**/_astro/*.js", (route) =>
    route.request().url().includes("/continueReading.") ? route.continue() : route.abort(),
  );
  await page.reload();
  await expect(card.getByRole("link", { name: /Lanjut baca.*Al-Fatihah, ayat 7/ })).toHaveAttribute(
    "href",
    "/surah/al-fatihah#ayah-7",
  );
});

test("a reading pause is saved locally and resumes through the current language's anchor", async ({
  page,
}) => {
  await page.goto("/en/surah/an-naba");
  await page.evaluate(() => document.fonts.ready);
  await page.locator("#ayah-12").evaluate((row) => {
    const { top, height } = row.getBoundingClientRect();
    window.scrollBy({ top: top + height / 2 - window.innerHeight / 4, behavior: "instant" });
  });
  await expect
    .poll(() => page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "{}").last, key))
    .toEqual({ s: 78, a: 12 });

  await page.goto("/en");
  const resume = page.getByRole("link", { name: /Continue reading.*An-Naba', ayah 12/ });
  await expect(resume).toHaveAttribute("href", "/en/surah/an-naba#ayah-12");
  await resume.click();
  await expect(page.locator("#ayah-12:target")).toBeInViewport();

  await page.goto("/riwayat");
  await expect(page.getByRole("link", { name: /Lanjut baca.*An-Naba', ayat 12/ })).toHaveAttribute(
    "href",
    "/surah/an-naba#ayah-12",
  );
});

test("bookmarks persist, can be opened and removed, and fit a 360px RTL viewport", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/ar/surah/al-fatihah#ayah-3");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  const row = page.locator("#ayah-3");
  const bookmark = row.getByRole("button", { name: "وضع علامة على الآية 3" });
  await bookmark.click();
  await expect(bookmark).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator('script[src*="googletagmanager"]')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.reload();
  await expect(bookmark).toHaveAttribute("aria-pressed", "true");

  await page.goto("/ar/riwayat");
  const list = page.getByRole("region", { name: "علامات الآيات" });
  const link = list.getByRole("link", { name: /Al-Fatihah/ });
  await expect(link).toHaveAttribute("href", "/ar/surah/al-fatihah#ayah-3");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await link.click();
  await expect(page.locator("#ayah-3:target")).toBeInViewport();
  await page.goBack();
  await list.getByRole("button", { name: /إزالة علامة.*Al-Fatihah/ }).click();
  await expect(list.getByText("لا توجد علامات للآيات بعد.")).toBeVisible();
  await page.goto("/ar/surah/al-fatihah#ayah-3");
  await expect(bookmark).toHaveAttribute("aria-pressed", "false");
  await bookmark.click();
  await bookmark.click();
  await expect(bookmark).toHaveAttribute("aria-pressed", "false");
});
