# Sambung Ayat

[![npm](https://img.shields.io/npm/v/@sambungayat/quiz-engine?label=%40sambungayat%2Fquiz-engine)](https://www.npmjs.com/package/@sambungayat/quiz-engine) [![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE) [![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)

A free Quran memorization quiz with no login: Continue the Ayah, Previous Ayah, Complete the Ayah, Guess the Surah, Guess the Juz, and Guess the Ayah from Audio. Site: <https://sambungayat.com> · Android: [Get it on Google Play](https://play.google.com/store/apps/details?id=com.sambungayat.app)

Bahasa Indonesia: [README.id.md](README.id.md). Technical docs: [English](docs/developer-guide.md) · [Bahasa Indonesia](docs/developer-guide.id.md).

## Screenshots

<img src="docs/screenshots/home.png" width="230" alt="Home screen with six quiz modes and a juz selector"> <img src="docs/screenshots/reader.png" width="230" alt="Surah reader in first-word-only mode, with ayah 1 revealed and bookmarked and audio set to repeat three times"> <img src="docs/screenshots/teacher-link.png" width="230" alt="Teacher Mode with a shareable quiz link and QR code">

**Quiz question and result**

<img src="docs/screenshots/quiz.png" width="700" alt="Continue the Verse quiz with four ayah choices, next to the 4 out of 5 result with buttons to practice the missed question and read the surah">

Quran text shown in the screenshots: [Tanzil Project](https://tanzil.net) (Uthmani edition; see [NOTICE.md](NOTICE.md)).

## Features

- 6 quiz modes, scope by juz / surah / surah range / ayah range, 2 difficulty levels, 12 interface languages (including Arabic and Urdu).
- Daily Challenge: the same 10 questions for everyone (Jakarta day); the official score is the first attempt.
- Teacher Mode: a link and QR code that produce identical questions on every device.
- History and per-surah mastery, stored on the device (localStorage).
- 114 static surah pages for SEO, offline PWA (Juz 30), Android APK (Capacitor).

## Architecture

```mermaid
flowchart LR
  A[data/raw<br/>api.alquran.cloud] --> B[scripts/build-data.ts]
  B --> C[Astro build and per-surah JSON]
  C --> D[Cloudflare Pages / PWA]
  C --> G[Android app / Capacitor]
  D --> E[Deterministic quiz engine]
  G --> E
  E --> F[(localStorage)]
```

Quran data is served as static JSON, and quiz logic and history stay on the device. A Cloudflare API is used only for the optional quiz-completion counter on the web, never to run a quiz.

## Key decisions

- **Seed-based deterministic quizzes.** RNG key = `mode|scope|difficulty|seed`; the question count is not part of it, so a 5-question quiz is a prefix of a 10-question quiz. This is what makes daily and teacher links identical on every device. Changing the generator, tier order, `neededSurahs`, the key format, or `dailySeed` breaks existing links (see `CLAUDE.md`).
- **Repeated ayahs.** A Continue question is dropped when the ayah text is followed by different ayahs in the data the generator uses; Guess the Surah/Audio exclude repeated ayahs listed in `ambiguous.json`.
- **Basmalah** is split from ayah 1 by matching the first 4 normalized words.
- **Normalization is for comparison only.** Displayed text is never altered.
- **Versioned data path** (`/data/v1/`, immutable for 1 year). Any change to the data output must bump to `v2` (the places to update are listed in `CLAUDE.md`).
- Strict CSP; inline script hashes are filled in automatically by `scripts/postbuild.ts`, which also enforces the `/kuis` JS budget (120 KB gzip).

## Use the quiz engine in your project

The question engine (deterministic, seed-based, 6 modes) is published as the npm package [`@sambungayat/quiz-engine`](https://www.npmjs.com/package/@sambungayat/quiz-engine). The same seed produces the same questions on every device. The package ships no Quran data; you supply it through `createLoader`. Node example: [packages/quiz-engine/examples/node.mjs](packages/quiz-engine/examples/node.mjs), docs: [packages/quiz-engine/README.md](packages/quiz-engine/README.md).

```bash
npm install @sambungayat/quiz-engine
```

## Contributing

Beginners are very welcome. The easiest way in is to [review an interface translation](https://github.com/afdaliable/sambungayat/issues?q=is%3Aopen+label%3A%22good+first+issue%22) in your native language (about 30 minutes; no Git needed, a comment on the issue is enough). Full guide in [CONTRIBUTING.md](CONTRIBUTING.md).

## Run locally

Requires Node 26.13.0 (`.nvmrc`; with nvm just run `nvm use`).

```bash
npm ci
npm run data:fetch -- --missing-only   # download Quran translations (not stored in the repo)
npm run data:build                     # build data into public/data/v1
npm run dev                            # http://localhost:4321
```

Built data lives in `public/data/v1` (not committed). If the quiz page is empty, the two data steps above usually have not been run.

Production build and local preview:

```bash
npm run build      # data:build + astro build + postbuild (CSP, JS budget)
npm run preview    # http://localhost:4321
```

| Command                      | Purpose                                      |
| ---------------------------- | -------------------------------------------- |
| `npm run lint` / `typecheck` | ESLint / `astro check`                       |
| `npm test`                   | data:build, data:verify, Vitest              |
| `npm run test:e2e`           | Playwright (Chromium, Pixel 5 + desktop)     |
| `npm run data:fetch`         | Re-download all raw data into `data/raw`     |
| `npm run data:verify-audio`  | Check each reciter's audio URLs              |
| `npm run android:apk`        | Debug APK (needs JDK 21 and the Android SDK) |

For Playwright, install the browser once: `npx playwright install chromium`.

## Testing and CI

Unit tests (Vitest) run against real built data, including property tests of the generator across many seeds. E2E tests (Playwright) cover the home-to-result flow, teacher and daily links in two contexts, offline use, and surah pages. GitHub Actions (`.github/workflows/ci.yml`) runs everything on PRs and pushes to `main`.

## Stats

There are no accounts. The optional counter receives a mode ID, stores totals per UTC date, and uses a daily IP hash to prevent abuse. Web analytics are also optional. Details are in the [privacy policy](https://sambungayat.com/en/privasi).

## Interface translations

Interface text is translated through [Hosted Weblate](https://hosted.weblate.org/projects/sambung-ayat/) (a free software project on Libre hosting). Translations come into the repo as pull requests. Guide: [docs/weblate-setup.md](docs/weblate-setup.md).

[![Translation status](https://hosted.weblate.org/widget/sambung-ayat/svg-badge.svg)](https://hosted.weblate.org/engage/sambung-ayat/)

## Roadmap

Surah name meanings, more reciters, native-speaker review of translations, class mode with a local leaderboard. Ideas and starter tasks: [docs/good-first-issues.md](docs/good-first-issues.md).

## Attribution and license

- Code: MIT, see [LICENSE](LICENSE). Credits and terms for data (text, translations, audio, fonts): [NOTICE.md](NOTICE.md). Name and logo: [BRAND.md](BRAND.md). Contributing: [CONTRIBUTING.md](CONTRIBUTING.md).
- Quran text: [Tanzil Project](https://tanzil.net) (Uthmani edition), via the [AlQuran.cloud](https://alquran.cloud) API. Tanzil's terms: the text must not be altered, and attribution with a link to tanzil.net must accompany any redistribution. The derived data only splits the Basmalah and removes the BOM. The full Tanzil copyright notice is in [NOTICE.md](NOTICE.md).
- Translations: AlQuran.cloud/Tanzil editions, downloaded at build time and not stored in this repo; the list of editions and their terms is in [NOTICE.md](NOTICE.md).
- Audio: [EveryAyah](https://everyayah.com), loaded from its source; in the Android app users may save it for offline use.
- Not a replacement for talaqqi with a teacher.
