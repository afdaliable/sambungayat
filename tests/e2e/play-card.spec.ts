import { expect, test } from "@playwright/test";

const ANDROID_UA =
  "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36";
const DESKTOP_UA =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36";

test.describe("Google Play card on the home page", () => {
  test.describe("Android browser", () => {
    test.use({ userAgent: ANDROID_UA });
    test("is shown and links to the Play listing with a web referrer", async ({ page }) => {
      await page.goto("/");
      const card = page.locator("[data-android-only]");
      await expect(card).toBeVisible();
      await expect(card).toHaveAttribute(
        "href",
        /play\.google\.com\/store\/apps\/details\?id=com\.sambungayat\.app/,
      );
      await expect(card).toHaveAttribute("href", /referrer=utm_source%3Dsambungayat\.com/);
    });
  });

  test.describe("desktop browser", () => {
    test.use({ userAgent: DESKTOP_UA });
    test("is not shown", async ({ page }) => {
      await page.goto("/");
      await expect(page.locator("[data-android-only]")).toHaveCount(0);
    });
  });
});
