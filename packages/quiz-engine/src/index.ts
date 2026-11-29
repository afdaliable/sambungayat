// Public API of the engine. Everything else is internal; app code may deep-import `@sambungayat/quiz-engine/<path>`.
export { generateQuiz } from "./quiz/engine";
export { createRng, hashString, newSeed } from "./quiz/rng";
export { DEFAULT_CONFIG, decodeConfig, encodeConfig, parseScope } from "./quiz/url";
export { createLoader } from "./quran/loader";
export type { FetchJson, QuranData } from "./quran/loader";
export { ayahInScope, neededSurahs, scopeKey, scopeSurahs } from "./quran/scope";
export type * from "./quiz/types";
export type * from "./quran/types";
