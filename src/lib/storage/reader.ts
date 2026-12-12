import { PREFIX, readJson, writeJson } from "./index";

const key = "reader";
export const READER_STORAGE_KEY = PREFIX + key;
export const READER_MODES = ["all", "hide", "first"] as const;
type ReaderMode = (typeof READER_MODES)[number];

export type ReaderSettings = {
  mode: ReaderMode;
  showTranslation: boolean;
};

export type AyahReference = { s: number; a: number };
export type ReaderProgress = { last: AyahReference | null; bookmarks: AyahReference[] };
export const MAX_BOOKMARKS = 200;

function readerRecord(): Record<string, unknown> {
  const saved = readJson<unknown>(key, null);
  return typeof saved === "object" && saved !== null && !Array.isArray(saved)
    ? (saved as Record<string, unknown>)
    : {};
}

function ayahReference(value: unknown, ayahCounts: readonly number[]): AyahReference | null {
  if (typeof value !== "object" || value === null || !("s" in value) || !("a" in value)) {
    return null;
  }
  const { s, a } = value;
  return typeof s === "number" &&
    Number.isInteger(s) &&
    s > 0 &&
    typeof a === "number" &&
    Number.isInteger(a) &&
    a > 0 &&
    a <= (ayahCounts[s - 1] ?? 0)
    ? { s, a }
    : null;
}

export function ayahKey({ s, a }: AyahReference): string {
  return `${s}:${a}`;
}

export function readerProgress(ayahCounts: readonly number[]) {
  function read(): ReaderProgress {
    const saved = readerRecord();
    const bookmarks: AyahReference[] = [];
    const seen = new Set<string>();
    if (Array.isArray(saved.bookmarks)) {
      for (const entry of saved.bookmarks) {
        const ref = ayahReference(entry, ayahCounts);
        if (!ref || seen.has(ayahKey(ref))) continue;
        seen.add(ayahKey(ref));
        bookmarks.push(ref);
        if (bookmarks.length === MAX_BOOKMARKS) break;
      }
    }
    return { last: ayahReference(saved.last, ayahCounts), bookmarks };
  }

  function setLast(ref: AyahReference): void {
    const last = ayahReference(ref, ayahCounts);
    const previous = ayahReference(readerRecord().last, ayahCounts);
    if (last && (!previous || ayahKey(previous) !== ayahKey(last))) {
      writeJson(key, { ...readerRecord(), last });
    }
  }

  function setBookmark(ref: AyahReference, saved: boolean): void {
    const bookmark = ayahReference(ref, ayahCounts);
    if (!bookmark) return;
    const { bookmarks } = read();
    const others = bookmarks.filter((entry) => ayahKey(entry) !== ayahKey(bookmark));
    writeJson(key, {
      ...readerRecord(),
      bookmarks: saved ? [bookmark, ...others].slice(0, MAX_BOOKMARKS) : others,
    });
  }

  return { read, setLast, setBookmark };
}

export function readerMode(value: unknown): ReaderMode {
  return READER_MODES.find((mode) => mode === value) ?? "all";
}

export function getReaderSettings(): ReaderSettings {
  const saved = readerRecord();
  return {
    mode: readerMode(saved.mode),
    showTranslation: saved.showTranslation !== false,
  };
}

export function saveReaderSettings(settings: ReaderSettings): void {
  writeJson(key, { ...readerRecord(), ...settings });
}
