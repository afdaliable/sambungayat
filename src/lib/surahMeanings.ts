import { readFileSync } from "node:fs";
import { DEFAULT_LANG, type Lang } from "./i18n/core";

type MeaningLang = "id" | "en";
const cache: Partial<Record<MeaningLang, string[]>> = {};

export function surahMeanings(lang: Lang) {
  const meaningLang = lang === DEFAULT_LANG ? DEFAULT_LANG : "en";
  const names = (cache[meaningLang] ??= JSON.parse(
    readFileSync(`public/data/v1/meanings/${meaningLang}.json`, "utf8"),
  ) as string[]);
  return { meaningLang, names };
}
