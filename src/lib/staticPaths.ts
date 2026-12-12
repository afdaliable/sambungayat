import { readFileSync } from "node:fs";
import type { JuzMeta, SurahFile, SurahMeta } from "@sambungayat/quiz-engine/quran/types";
import { PREFIXED_LANGS, type Lang } from "./i18n";

/** Reads the built data at build time, so `npm run data:build` must run first. */
const readJson = <T>(file: string) =>
  JSON.parse(readFileSync(`public/data/v1/${file}`, "utf8")) as T;

export function readerIndex() {
  return readJson<SurahMeta[]>("index.json").map(({ slug, nameLatin, ayahCount }) => ({
    slug,
    nameLatin,
    ayahCount,
  }));
}

export function surahPaths() {
  const all = readJson<SurahMeta[]>("index.json");
  const surahs = all.map((s) =>
    readJson<SurahFile>(`surah/${String(s.n).padStart(3, "0")}.json`),
  );
  const basmalah = surahs[0]!.ayahs[0]!.ar;
  return all.map((s, i) => {
    return {
      slug: s.slug,
      props: {
        s,
        prev: all[i - 1],
        next: all[i + 1],
        verses: surahs[i]!.ayahs,
        basmalah: s.hasBasmalah ? basmalah : undefined,
      },
    };
  });
}

export function juzPaths() {
  const surahs = readJson<SurahMeta[]>("index.json");
  return readJson<JuzMeta[]>("juz.json").map((j) => ({
    n: String(j.juz),
    props: { j, list: j.surahs.map((n) => surahs[n - 1]!) },
  }));
}

/** Cross product of prefixed languages and page paths, for [lang]/ routes. */
export function forLangs<P extends { props: object }>(
  paths: P[],
  key: keyof P & string,
): { params: { lang: Lang } & Record<string, string>; props: P["props"] & { lang: Lang } }[] {
  return PREFIXED_LANGS.flatMap((lang) =>
    paths.map((p) => ({
      params: { lang, [key]: String(p[key]) } as { lang: Lang } & Record<string, string>,
      props: { ...p.props, lang },
    })),
  );
}
