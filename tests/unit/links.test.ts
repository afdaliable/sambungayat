import { describe, expect, it } from "vitest";
import { toAppPath } from "../../src/lib/native/links";
import { generateQuiz } from "@sambungayat/quiz-engine/quiz/engine";
import { decodeConfig } from "@sambungayat/quiz-engine/quiz/url";
import type { Question, QuizMode } from "@sambungayat/quiz-engine/quiz/types";
import { answerReaderLink, surahReaderLink } from "../../src/lib/surahReaderLink";
import { loadAll } from "./helpers";

const Q = "?mode=sambung&scope=juz:30&n=5&d=mudah&seed=t1";

describe("quiz reader links", () => {
  const index = [{ slug: "al-fatihah" }, { slug: "al-baqarah" }];
  const cases: [QuizMode, string, string][] = [
    ["sambung", "2:1", "/surah/al-baqarah#ayah-1"],
    ["sebelum", "1:6", "/surah/al-fatihah#ayah-6"],
    ["lengkapi", "1:1", "/surah/al-fatihah#ayah-7"],
    ["tebak-audio", "1:7", "/surah/al-fatihah#ayah-7"],
    ["tebak-surah", "1", "/surah/al-fatihah#ayah-7"],
    ["tebak-juz", "1", "/surah/al-fatihah#ayah-7"],
  ];

  it.each(cases)("%s links to the correct ayah or the prompt", (mode, correctKey, href) => {
    const source = { s: 1, a: 7 };
    const q: Question = {
      id: mode, mode, correctKey, source, prompt: { ayahRef: source }, options: [], answerTranslation: "",
    };
    expect(answerReaderLink("id", q, index)).toBe(href);
    expect(answerReaderLink("ar", q, index)).toBe(`/ar${href}`);
  });

  it("can open the full surah in the quiz language", () => {
    expect(surahReaderLink("en", "al-baqarah")).toBe("/en/surah/al-baqarah");
  });
});

describe("toAppPath (A2)", () => {
  it("maps pages to the bundled .html file and keeps query and hash", () => {
    expect(toAppPath(`https://sambungayat.com/kuis${Q}`)).toBe(`/kuis.html${Q}`);
    expect(toAppPath("https://www.sambungayat.com/harian")).toBe("/harian.html");
    expect(toAppPath("https://sambungayat.com/surah/an-naba")).toBe("/surah/an-naba.html");
    expect(toAppPath("https://sambungayat.com/juz/30#x")).toBe("/juz/30.html#x");
    expect(toAppPath("https://sambungayat.com/rekap/")).toBe("/rekap.html");
    expect(toAppPath("https://sambungayat.com/privasi")).toBe("/privasi.html");
  });

  it("handles language prefixes", () => {
    expect(toAppPath(`https://sambungayat.com/en/kuis${Q}`)).toBe(`/en/kuis.html${Q}`);
    expect(toAppPath("https://sambungayat.com/ar")).toBe("/ar.html");
    expect(toAppPath("https://sambungayat.com/ur/surah/an-naba")).toBe("/ur/surah/an-naba.html");
  });

  it("opens home for the root and for unknown paths on our hosts", () => {
    expect(toAppPath("https://sambungayat.com/")).toBe("/");
    expect(toAppPath("https://sambungayat.com")).toBe("/");
    expect(toAppPath("https://sambungayat.com/nope")).toBe("/");
    expect(toAppPath("https://sambungayat.com/zz/kuis")).toBe("/");
    expect(toAppPath("https://sambungayat.com/juz/300")).toBe("/");
  });

  it("rejects other hosts, schemes, ports, credentials and junk", () => {
    for (const bad of [
      "https://evil.com/kuis",
      "https://sambungayat.com.evil.com/kuis",
      "http://sambungayat.com/kuis",
      "javascript:alert(1)",
      "https://sambungayat.com:8443/kuis",
      "https://user:pw@sambungayat.com/kuis",
      "not a url",
      "",
    ]) {
      expect(toAppPath(bad)).toBeNull();
    }
  });

  it("does not let path tricks escape the allow-list", () => {
    expect(toAppPath("https://sambungayat.com/kuis/../../x")).toBe("/"); // normalised to /x, unknown
    expect(toAppPath("https://sambungayat.com/surah/..%2Fx")).toBe("/");
  });
});

describe("link parity (A3)", () => {
  it("the app route keeps the exact query, so the same config and first question result", async () => {
    const web = `https://sambungayat.com/kuis${Q}`;
    const app = toAppPath(web)!;
    const q = (s: string) => new URL(s, "https://x").search;
    expect(q(app)).toBe(q(web));
    const data = await loadAll();
    const first = (s: string) => generateQuiz(decodeConfig(q(s)).config, data).questions[0]!.id;
    expect(first(app)).toBe(first(web));
  });
});
