# @sambungayat/quiz-engine

Deterministic, seed-based Quran quiz engine used by [Sambung Ayat](https://sambungayat.com). Same config + same seed = same questions on every device, which is what makes shared teacher and daily links work without a backend.

- 6 modes: `sambung`, `sebelum`, `lengkapi`, `tebak-surah`, `tebak-juz`, `tebak-audio`
- Scope by juz, surah, surah range or ayah range; 2 difficulty levels
- Repeated ayahs are filtered out so every question has one correct answer
- Pure TypeScript, no DOM, no Node APIs, no dependencies
- The package ships **no Quran text**. You supply the data (see [NOTICE](https://github.com/afdaliable/sambungayat/blob/main/NOTICE.md) for the terms of the Tanzil text)

After the first release, install with `npm install @sambungayat/quiz-engine`.

```ts
import { createLoader, generateQuiz, type QuizConfig } from "@sambungayat/quiz-engine";

async function createQuiz(loadJson: (path: string) => Promise<unknown>) {
  const loader = createLoader(loadJson);
  const config: QuizConfig = {
    mode: "sambung",
    scope: { kind: "juz", juz: [30] },
    count: 10,
    difficulty: "mudah",
    seed: "kelas-5a",
  };
  return generateQuiz(config, await loader.load(config.scope));
}
```

The data layout the loader expects is produced by `scripts/build-data.ts` in the repo root. The caller's `loadJson` receives relative paths and returns parsed JSON.

## Compatibility contract

The RNG key (`mode|scope|difficulty|seed`), generator logic, tier order and `neededSurahs` define every shared link. Changing any of them is a breaking change (new salt or major version).

[`tests/unit/scope-pins.test.ts`](../../tests/unit/scope-pins.test.ts) pins the first five question IDs for all six modes using fixed configs and a fixed seed. Updating an output pin is a breaking change: version the change, and treat it as semver-major once the package is published.
