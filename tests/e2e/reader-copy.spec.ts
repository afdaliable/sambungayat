import { expect, test } from "@playwright/test";

test("copies the Arabic verse, translation and reference", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/en/surah/al-fatihah");

  const row = page.locator("#ayah-1");
  const arabic = (await row.locator(".reader-arabic").textContent())!.trim();
  const translation = (await row.locator(".reader-translation").textContent())!.trim();
  const expected = `${arabic}\n\n${translation}\n\nAl-Fatihah 1:1`;

  await row.getByRole("button", { name: "Copy ayah 1" }).click();
  await expect
    .poll(async () => {
      const clipboard = await page.evaluate(() => navigator.clipboard.readText());
      return clipboard.replace(/\r\n/g, "\n");
    })
    .toBe(expected);
  await expect(row.locator("[data-copy-status]")).toHaveText("Ayah copied.");
});

test("announces repeated copies", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/en/surah/al-fatihah");

  const button = page.locator("#ayah-1 [data-copy-ayah]");
  const announcement = page.locator("[data-copy-announcement]");

  await expect(announcement).toHaveCount(1);
  await expect(page.locator('[data-copy-status][role="status"]')).toHaveCount(0);
  await button.click();
  await expect(announcement).toHaveText("Ayah copied.");

  await announcement.evaluate((element) => {
    const changes: string[] = [];
    new MutationObserver(() => {
      changes.push(element.textContent ?? "");
      element.setAttribute("data-test-changes", JSON.stringify(changes));
    }).observe(element, { childList: true });
  });

  await button.click();
  await expect(announcement).toHaveAttribute("data-test-changes", '["","Ayah copied."]');
});
test("copies using clipboard fallback on Arabic pages", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: undefined,
    });
  });
  await page.goto("/ar/surah/al-fatihah");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");

  const row = page.locator("#ayah-1");
  const arabic = (await row.locator(".reader-arabic").textContent())!.trim();
  const translation = (await row.locator(".reader-translation").textContent())!.trim();
  const reference = await row.locator("[data-copy-ayah]").getAttribute("data-copy-reference");
  const success = await page.locator("[data-reader]").getAttribute("data-copy-success");

  await row.locator("[data-copy-ayah]").click();
  await expect(page.locator("[data-copy-announcement]")).toHaveText(success!);
  await page.evaluate(() => Reflect.deleteProperty(navigator, "clipboard"));

  await expect
    .poll(async () => {
      const clipboard = await page.evaluate(() => navigator.clipboard.readText());
      return clipboard.replace(/\r\n/g, "\n");
    })
    .toBe(`${arabic}\n\n${translation}\n\n${reference}`);
});
