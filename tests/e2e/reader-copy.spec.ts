import { expect, test } from "@playwright/test";

test("copies the Arabic verse, translation and reference", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/en/surah/al-fatihah");

  const row = page.locator("#ayah-1");
  const arabic = (await row.locator(".reader-arabic").textContent())!.trim();
  const translation = (await row.locator(".reader-translation").textContent())!.trim();
  const expected = `${arabic}\n\n${translation}\n\nAl-Fatihah 1:1`;

  await row.getByRole("button", { name: "Copy ayah 1" }).click();
  await expect.poll(async () => {
    const clipboard = await page.evaluate(() => navigator.clipboard.readText());
    return clipboard.replace(/\r\n/g, "\n");
  }).toBe(expected);
  await expect(row.locator("[data-copy-status]")).toHaveText("Ayah copied.");
});