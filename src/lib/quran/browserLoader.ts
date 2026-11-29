import { createLoader } from "@sambungayat/quiz-engine/quran/loader";

export const DATA_ROOT = "/data/v1/";

export const browserLoader = createLoader(async (path) => {
  const res = await fetch(DATA_ROOT + path);
  if (!res.ok) throw new Error(`failed to load ${path}: ${res.status}`);
  return res.json();
});
