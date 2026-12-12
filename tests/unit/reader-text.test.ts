import { readFileSync } from "node:fs";
import { tokenize } from "@sambungayat/quiz-engine/quran/tokenize";
import type { SurahFile } from "@sambungayat/quiz-engine/quran/types";
import { describe, expect, it } from "vitest";
import { splitFirstWord } from "../../src/lib/quran/readerText";

describe("splitFirstWord", () => {
  const { ayahs } = JSON.parse(readFileSync("public/data/v1/surah/002.json", "utf8")) as SurahFile;

  it("isolates the tokenizer's first word without changing any source text", () => {
    for (const { ar } of ayahs) {
      const parts = splitFirstWord(ar);
      expect(parts.join("")).toBe(ar);
      expect(tokenize(parts[0])).toEqual(tokenize(ar).slice(0, 1));
      expect(tokenize(parts[1])).toEqual(tokenize(ar).slice(1));
    }
  });

  it("keeps stand-alone marks attached to the first word and preserves original spacing", () => {
    const [first, second] = ayahs.find(({ words }) => words.length > 1)!.words;
    const sign = String.fromCharCode(0x6da);
    const prefix = `  ${first}\t${sign}`;
    const suffix = `   ${second}`;
    expect(splitFirstWord(prefix + suffix)).toEqual([prefix, suffix]);
  });
});
