import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { answerAll } from "./helpers";

for (const colorScheme of ["light", "dark"] as const) {
  test(`accessibility of the quiz flow and teacher page in ${colorScheme} mode`, async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "One Chromium viewport covers both themes");
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });

    async function check(screen: string) {
      await expect(page.locator("html.dark")).toHaveCount(colorScheme === "dark" ? 1 : 0);
      const { violations } = await new AxeBuilder({ page }).analyze();
      // Only allow the two existing findings on their exact elements. The
      // same rules still run everywhere else, including the shared header.
      const unexpected = [];
      for (const { id, nodes } of violations) {
        for (const { target } of nodes) {
          const [selector] = target;
          if (target.length === 1 && typeof selector === "string") {
            const known =
              id === "label-content-name-mismatch"
                ? "#lang-switch > summary"
                : id === "region"
                  ? 'a[href="#main"]'
                  : null;
            if (
              known &&
              (await page.locator(selector).evaluate((el, css) => el.matches(css), known))
            ) {
              continue;
            }
          }
          unexpected.push({ id, target });
        }
      }
      expect.soft(unexpected, screen).toEqual([]);
    }

    await page.goto("/");
    await expect(page.getByRole("button", { name: "Mulai kuis" })).toBeVisible();
    await check("home");

    await page.goto("/kuis?mode=tebak-surah&scope=juz:30&n=5&d=mudah&seed=abc");
    await expect(page.getByRole("group", { name: "Pilihan jawaban" })).toBeVisible();
    await check("question");
    await answerAll(page, 5);
    await expect(page.getByRole("button", { name: "Ulangi" })).toBeVisible();
    await check("result");

    await page.goto("/riwayat");
    await expect(page.locator("#history-title")).toBeVisible();
    await check("history");

    await page.goto("/guru");
    await expect(page.getByLabel("Jenis cakupan")).toBeVisible();
    await check("teacher");
  });
}
