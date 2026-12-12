import { expect, test } from "@playwright/test";
import { generateQuiz } from "@sambungayat/quiz-engine/quiz/engine";
import { decodeConfig } from "@sambungayat/quiz-engine/quiz/url";
import ar from "../../locales/ar/quiz.json" with { type: "json" };
import id from "../../locales/id/quiz.json" with { type: "json" };
import { diskLoader } from "../unit/helpers";

const query = "?mode=sambung&scope=surah:78&n=5&d=mudah&seed=reader";

for (const [prefix, labels] of [["", id], ["/ar", ar]] as const) {
  test(`quiz reader links at 360 px (${prefix || "id"})`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    const config = decodeConfig(query).config;
    const data = await diskLoader.load(config.scope);
    const { questions } = generateQuiz(config, data);
    const [s, a] = questions[0]!.correctKey.split(":").map(Number);
    expect(s).toBe(78);
    const readerPath = `${prefix}/surah/an-naba`;
    const firstHref = `${readerPath}#ayah-${a}`;
    const quizOptions = page.getByRole("group", { name: labels.options_label }).getByRole("button");
    const checkWidth = async () => {
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
    };

    await page.goto(`${prefix}/kuis${query}`);
    if (prefix) await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    const inQuiz = page.getByRole("link", { name: labels.read_in_surah });
    await expect(inQuiz).toHaveCount(0);
    for (const [i, q] of questions.entries()) {
      const wrong = q.options.findIndex((o) => o.key !== q.correctKey);
      await quizOptions.nth(wrong).click();
      const next = page.getByRole("button", { name: i === questions.length - 1 ? labels.see_result : labels.next, exact: true });
      await expect(next).toBeFocused();
      if (i === 0) {
        await expect(inQuiz).toHaveAttribute("href", firstHref);
        await checkWidth();
        await inQuiz.click();
        await expect(page).toHaveURL(firstHref);
        await expect(page.locator(`#ayah-${a}:target`)).toBeInViewport();
        await page.goBack();
        await expect(inQuiz).toHaveAttribute("href", firstHref);
      }
      await next.click();
    }

    const wrongLinks = page.getByRole("link", { name: labels.read_in_surah });
    await expect(wrongLinks).toHaveCount(questions.length);
    await checkWidth();
    const fullSurah = page.getByRole("link", { name: labels["review.read"], exact: true });
    await expect(fullSurah).toHaveAttribute("href", readerPath);
    await expect(wrongLinks.first()).toHaveAttribute("href", firstHref);
    await wrongLinks.first().click();
    await expect(page).toHaveURL(firstHref);
    await expect(page.locator(`#ayah-${a}:target`)).toBeInViewport();
    await page.goBack();
    await expect(wrongLinks).toHaveCount(questions.length);
    await expect(page.getByRole("button", { name: /Latih|تدرّب/ })).toBeVisible();
    await page.getByRole("button", { name: /Latih|تدرّب/ }).click();
    await expect(quizOptions.first()).toBeEnabled();
    const history = await page.evaluate(() => JSON.parse(localStorage.getItem("sa:v1:history") ?? "[]"));
    expect(history).toHaveLength(1);
  });
}
