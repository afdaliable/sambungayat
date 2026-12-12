import { PREFIX, readJson, writeJson } from "./index";

const key = "reader";
export const READER_STORAGE_KEY = PREFIX + key;
export const READER_MODES = ["all", "hide", "first"] as const;
type ReaderMode = (typeof READER_MODES)[number];

export type ReaderSettings = {
  mode: ReaderMode;
  showTranslation: boolean;
};

export function readerMode(value: unknown): ReaderMode {
  return READER_MODES.find((mode) => mode === value) ?? "all";
}

export function getReaderSettings(): ReaderSettings {
  const saved = readJson<Partial<ReaderSettings> | null>(key, null);
  return {
    mode: readerMode(saved?.mode),
    showTranslation: saved?.showTranslation !== false,
  };
}

export function saveReaderSettings(settings: ReaderSettings): void {
  writeJson(key, settings);
}
