import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  getReaderSettings,
  MAX_BOOKMARKS,
  readerProgress,
  READER_STORAGE_KEY,
  saveReaderSettings,
} from "../../src/lib/storage/reader";

const progress = readerProgress([7, 286]);
const storage = new Map<string, string>();

beforeEach(() => {
  storage.clear();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  });
});
afterEach(() => vi.unstubAllGlobals());

it("ignores missing, malformed, and legacy settings-only progress", () => {
  expect(progress.read()).toEqual({ last: null, bookmarks: [] });
  for (const raw of ["{", "null", "42", "[]", '{"mode":"hide"}']) {
    storage.set(READER_STORAGE_KEY, raw);
    expect(progress.read()).toEqual({ last: null, bookmarks: [] });
  }
});

it("validates actual ayah bounds, removes duplicates, and retains only numeric references", () => {
  const valid = { s: 2, a: 286 };
  storage.set(
    READER_STORAGE_KEY,
    JSON.stringify({
      last: { s: 1, a: 8 },
      bookmarks: [
        null,
        {},
        { s: 0, a: 1 },
        { s: 3, a: 1 },
        { s: "2", a: 1 },
        { s: 2, a: 1.5 },
        { s: 2, a: 0 },
        { s: 2, a: 287 },
        { ...valid, extra: true },
        valid,
      ],
    }),
  );
  expect(progress.read()).toEqual({ last: null, bookmarks: [valid] });
});

it("caps stored references on read and drops the oldest bookmark when adding at the cap", () => {
  const bookmarks = Array.from({ length: MAX_BOOKMARKS + 1 }, (_, i) => ({ s: 2, a: i + 1 }));
  storage.set(READER_STORAGE_KEY, JSON.stringify({ bookmarks }));
  expect(progress.read().bookmarks).toEqual(bookmarks.slice(0, MAX_BOOKMARKS));
  const newest = { s: 1, a: 1 };
  progress.setBookmark(newest, true);
  expect(progress.read().bookmarks).toEqual([newest, ...bookmarks.slice(0, MAX_BOOKMARKS - 1)]);
  progress.setBookmark(newest, false);
  expect(progress.read().bookmarks).toEqual(bookmarks.slice(0, MAX_BOOKMARKS - 1));
});

it("preserves existing memorization settings and progress when either is updated", () => {
  const ref = { s: 1, a: 7 };
  storage.set(READER_STORAGE_KEY, '{"mode":"hide","showTranslation":false}');
  progress.setLast(ref);
  progress.setBookmark(ref, true);
  expect(getReaderSettings()).toEqual({ mode: "hide", showTranslation: false });
  saveReaderSettings({ mode: "first", showTranslation: true });
  expect(JSON.parse(storage.get(READER_STORAGE_KEY)!)).toEqual({
    mode: "first",
    showTranslation: true,
    last: ref,
    bookmarks: [ref],
  });
});
