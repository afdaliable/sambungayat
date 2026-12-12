import type { QuizConfig, Scope } from "@sambungayat/quiz-engine/quiz/types";
import { encodeConfig } from "@sambungayat/quiz-engine/quiz/url";
import type { SurahMeta } from "@sambungayat/quiz-engine/quran/types";
import { SITE } from "../config/site";
import { LANGS, localePath, t, tp, type Dict, type Lang } from "./i18n/core";

const isolate = (text: string) => `\u2068${text}\u2069`;
const ARABIC_SURAH_PREFIX = "\u0633\u064f\u0648\u0631\u064e\u0629\u064f ";

function scopeText(scope: Scope, index: SurahMeta[], lang: Lang, dict: Dict) {
  const locale = LANGS[lang].locale;
  const number = (n: number) => n.toLocaleString(locale);
  const list = new Intl.ListFormat(locale, { type: "conjunction", style: "short" });
  const range = (from: string, to: string) => `${from}\u2013${to}`;
  const name = (n: number) => {
    const surah = index[n - 1];
    if (!surah) return isolate(number(n));
    const arabic = surah.nameAr.startsWith(ARABIC_SURAH_PREFIX)
      ? surah.nameAr.slice(ARABIC_SURAH_PREFIX.length)
      : surah.nameAr;
    return isolate(LANGS[lang].dir === "rtl" ? arabic : surah.nameLatin);
  };

  switch (scope.kind) {
    case "juz": {
      const runs: { first: number; last: number }[] = [];
      for (const n of [...scope.juz].sort((a, b) => a - b)) {
        const run = runs.at(-1);
        if (run && n === run.last + 1) run.last = n;
        else runs.push({ first: n, last: n });
      }
      const labels = runs.map(({ first, last }) =>
        first === last ? number(first) : isolate(range(number(first), number(last))),
      );
      return t(dict, "quiz.juz_n", { n: list.format(labels) });
    }
    case "surah":
      return scope.surah.length <= 2
        ? t(dict, "quiz.surah_n", { n: list.format(scope.surah.map(name)) })
        : tp(lang, dict, "quiz.setup.surah_selected", scope.surah.length, {
            n: number(scope.surah.length),
          });
    case "range":
      return t(dict, "quiz.surah_n", {
        n: scope.from === scope.to ? name(scope.from) : range(name(scope.from), name(scope.to)),
      });
    case "ayat":
      return t(dict, "quiz.context", {
        surah: name(scope.surah),
        ayah:
          scope.from === scope.to
            ? number(scope.from)
            : isolate(range(number(scope.from), number(scope.to))),
      });
  }
}

export function resultCardData(config: QuizConfig, index: SurahMeta[], lang: Lang, dict: Dict) {
  return {
    dir: LANGS[lang].dir,
    scope: scopeText(config.scope, index, lang, dict),
    quizUrl: `${SITE.url}${localePath(lang, "/kuis")}?${encodeConfig(config)}`,
    callToAction: t(dict, "quiz.share.image_try"),
  };
}
