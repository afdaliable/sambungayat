import { describe, expect, it } from "vitest";
import { dailySeed } from "@sambungayat/quiz-engine/quiz/daily";
import { DEFAULT_CONFIG, decodeConfig } from "@sambungayat/quiz-engine/quiz/url";
import type { Scope } from "@sambungayat/quiz-engine/quiz/types";
import { getDict, type Lang } from "../../src/lib/i18n";
import { resultCardData } from "../../src/lib/resultCardData";
import { diskLoader } from "./helpers";

const card = async (lang: Lang, scope: Scope) => {
  const { index } = await diskLoader.loadMeta();
  return resultCardData(
    { ...DEFAULT_CONFIG, seed: "result-card", scope },
    index,
    lang,
    getDict(lang, ["quiz"]),
  );
};

describe("result card data", () => {
  it.each([
    ["id", "ltr", "Surah", "Al-Baqarah"],
    ["en", "ltr", "Surah", "Al-Baqarah"],
    ["ar", "rtl", "السورة", "البَقَرَة"],
  ] as const)("uses %s labels, direction, and quiz route", async (lang, dir, label, name) => {
    const scope: Scope = { kind: "surah", surah: [2] };
    const data = await card(lang, scope);
    const url = new URL(data.quizUrl);
    expect(url.origin).toBe("https://sambungayat.com");
    expect(url.pathname).toBe(lang === "id" ? "/kuis" : `/${lang}/kuis`);
    expect(decodeConfig(url.searchParams)).toMatchObject({
      complete: true,
      config: { ...DEFAULT_CONFIG, scope, seed: "result-card" },
    });
    expect(data.dir).toBe(dir);
    expect(data.scope).toContain(label);
    expect(data.scope).toContain(name);
  });

  it("keeps the exact date-seeded daily quiz replayable from the QR URL", () => {
    const config = { ...DEFAULT_CONFIG, seed: dailySeed(new Date("2026-11-21T03:00:00Z")) };
    const { quizUrl } = resultCardData(config, [], "id", getDict("id", ["quiz"]));
    expect(decodeConfig(new URL(quizUrl).searchParams).config).toEqual(config);
  });

  it("summarizes long selections and labels ayah ranges without verse text", async () => {
    const juz = await card("en", { kind: "juz", juz: [30, 2, 1, 3] });
    expect(juz.scope.replace(/[\u2068\u2069]/g, "")).toBe("Juz 1–3 & 30");
    const ayat = await card("en", { kind: "ayat", surah: 2, from: 255, to: 260 });
    expect(ayat.scope.replace(/[\u2068\u2069]/g, "")).toBe("Surah Al-Baqarah, ayah 255–260");
    const severalSurahs = await card("en", { kind: "surah", surah: [112, 113, 114] });
    expect(severalSurahs.scope).toBe("3 surahs selected.");
  });
});
