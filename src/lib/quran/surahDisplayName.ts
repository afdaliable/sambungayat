import type { SurahMeta } from "@sambungayat/quiz-engine/quran/types";
import { LANGS, type Lang } from "../i18n/core";

const ARABIC_SURAH_PREFIX = "\u0633\u064f\u0648\u0631\u064e\u0629\u064f ";

export function surahDisplayName(surah: Pick<SurahMeta, "nameAr" | "nameLatin">, lang: Lang) {
  if (LANGS[lang].dir !== "rtl") return surah.nameLatin;
  return surah.nameAr.startsWith(ARABIC_SURAH_PREFIX)
    ? surah.nameAr.slice(ARABIC_SURAH_PREFIX.length)
    : surah.nameAr;
}
