import { answerAyahRef } from "@sambungayat/quiz-engine/quiz/answerRef";
import type { Question } from "@sambungayat/quiz-engine/quiz/types";
import type { SurahMeta } from "@sambungayat/quiz-engine/quran/types";
import { localePath, type Lang } from "./i18n/core";

export function surahReaderLink(lang: Lang, slug: string, ayah?: number): string {
  return localePath(lang, `/surah/${slug}`) + (ayah === undefined ? "" : `#ayah-${ayah}`);
}

export function answerReaderLink(
  lang: Lang,
  question: Question,
  index: readonly Pick<SurahMeta, "slug">[],
): string | undefined {
  const { s, a } = answerAyahRef(question);
  const surah = index[s - 1];
  return surah && surahReaderLink(lang, surah.slug, a);
}
