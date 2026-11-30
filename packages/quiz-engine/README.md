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

## Node example

From the repo root, using the Node version in [`.nvmrc`](../../.nvmrc):

```sh
npm ci
npm run data:fetch -- --missing-only && npm run data:build
node packages/quiz-engine/examples/node.mjs
```

The example runs the engine from source, reads the files from disk and prints five questions as JSON. No separate engine build is needed. Running it again with the same data and seed gives identical output.

## Data format

[`scripts/build-data.ts`](../../scripts/build-data.ts) writes the v1 files to `public/data/v1/`. The loader's `loadJson` callback receives paths relative to that directory and returns parsed JSON:

- `index.json`: array of surah metadata, including number, slug, Arabic and Latin names, revelation type, ayah count, juz membership and whether to show the Basmalah as a header.
- `juz.json`: array of juz records with a juz number, inclusive `start` and `end` references (`{ s, a }` for surah and ayah numbers), and a list of surah numbers.
- `surah/NNN.json`: one file per surah, named by its zero-padded number (for example, `surah/001.json`). Each file has `n`, `slug`, `nameLatin` and an `ayahs` array. Each ayah has its local and global numbers (`a`, `g`), `juz`, `page`, Arabic text (`ar`), normalized Arabic (`arNorm`), word tokens (`words`) and Indonesian translation (`id`).
- `ambiguous.json`: array of global ayah numbers whose normalized Arabic text occurs more than once; the loader also reads this file when loading a quiz scope.

## Compatibility contract

The RNG key (`mode|scope|difficulty|seed`), generator logic, tier order and `neededSurahs` define every shared link. Changing any of them is a breaking change (new salt or major version).

[`tests/scope-pins.test.ts`](tests/scope-pins.test.ts) pins the first five question IDs for all six modes using fixed configs and a fixed seed. Updating an output pin is a breaking change: version the change, and treat it as semver-major once the package is published.
