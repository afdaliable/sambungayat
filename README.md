# Sambung Ayat

[![npm](https://img.shields.io/npm/v/@sambungayat/quiz-engine?label=%40sambungayat%2Fquiz-engine)](https://www.npmjs.com/package/@sambungayat/quiz-engine) [![Lisensi: MIT](https://img.shields.io/badge/lisensi-MIT-green.svg)](LICENSE) [![PR welcome](https://img.shields.io/badge/PR-welcome-brightgreen.svg)](CONTRIBUTING.md)

Kuis hafalan Al-Qur'an gratis tanpa login: Sambung Ayat, Ayat Sebelumnya, Lengkapi Ayat, Tebak Surah, Tebak Juz, dan Tebak Ayat dari Audio. Situs: <https://sambungayat.com>

Dokumentasi teknis: [Bahasa Indonesia](docs/developer-guide.id.md) · [English](docs/developer-guide.md).

<!-- TODO: tambahkan 3-4 screenshot (beranda, soal, hasil, mode guru) di docs/screenshots -->

## Fitur

- 6 mode kuis, cakupan per juz / surah / rentang surah / rentang ayat, 2 tingkat kesulitan, 12 bahasa antarmuka (termasuk Arab dan Urdu).
- Tantangan Harian: 10 soal yang sama untuk semua orang (hari Jakarta), skor resmi = percobaan pertama.
- Mode Guru: tautan + QR yang menghasilkan soal identik di semua perangkat.
- Riwayat dan penguasaan per surah, disimpan di perangkat (localStorage).
- 114 halaman surah statis untuk SEO, PWA offline (Juz 30), APK Android (Capacitor).

## Arsitektur

```mermaid
flowchart LR
  A[data/raw<br/>api.alquran.cloud] --> B[scripts/build-data.ts]
  B --> C[Build Astro dan JSON per surah]
  C --> D[Cloudflare Pages / PWA]
  C --> G[Aplikasi Android / Capacitor]
  D --> E[Engine kuis deterministik]
  G --> E
  E --> F[(localStorage)]
```

Data Al-Qur'an disajikan sebagai JSON statis, dan logika serta riwayat kuis tetap di perangkat. API Cloudflare hanya dipakai untuk penghitung penyelesaian kuis yang opsional di web, bukan untuk menjalankan kuis.

## Keputusan utama

- **Kuis deterministik berbasis seed.** Kunci RNG = `mode|cakupan|kesulitan|seed`; jumlah soal tidak ikut, jadi kuis 5 soal adalah awalan kuis 10 soal. Ini yang membuat tautan harian dan tautan guru identik di semua perangkat. Mengubah generator, urutan tier, `neededSurahs`, format kunci, atau `dailySeed` memutus tautan lama (lihat `CLAUDE.md`).
- **Ayat berulang.** Soal Sambung dibuang jika teks ayat diikuti ayat berbeda dalam data yang dipakai generator; Tebak Surah/Audio mengecualikan ayat berulang yang tercantum di `ambiguous.json`.
- **Basmalah** dipisahkan dari ayat 1 dengan mencocokkan 4 kata pertama yang dinormalisasi.
- **Normalisasi hanya untuk perbandingan.** Teks yang ditampilkan tidak pernah diubah.
- **Jalur data berversi** (`/data/v1/`, immutable 1 tahun). Perubahan keluaran data wajib naik ke `v2` (daftar tempat di `CLAUDE.md`).
- CSP ketat; hash skrip inline diisi otomatis oleh `scripts/postbuild.ts`, yang juga menjaga budget JS `/kuis` (120 KB gzip).

## Pakai engine kuisnya di proyekmu

Mesin soal (deterministik, berbasis seed, 6 mode) dirilis sebagai paket npm [`@sambungayat/quiz-engine`](https://www.npmjs.com/package/@sambungayat/quiz-engine). Seed yang sama menghasilkan soal yang sama di semua perangkat. Paket ini tidak membawa data Al-Qur'an; kamu menyediakannya lewat `createLoader`. Contoh Node: [packages/quiz-engine/examples/node.mjs](packages/quiz-engine/examples/node.mjs), dokumentasi: [packages/quiz-engine/README.md](packages/quiz-engine/README.md).

```bash
npm install @sambungayat/quiz-engine
```

## Ikut berkontribusi

Pemula sangat diterima. Cara termudah: [review terjemahan antarmuka](https://github.com/afdaliable/sambungayat/issues?q=is%3Aopen+label%3A%22good+first+issue%22) dalam bahasa ibumu (sekitar 30 menit, tanpa Git juga bisa, cukup komentar di issue). Panduan lengkap di [CONTRIBUTING.md](CONTRIBUTING.md).

## Menjalankan di lokal

Butuh Node 26.13.0 (`.nvmrc`; dengan nvm cukup `nvm use`).

```bash
npm ci
npm run data:fetch -- --missing-only   # unduh terjemahan Al-Qur'an (tidak disimpan di repo)
npm run data:build                     # bangun data ke public/data/v1
npm run dev                            # http://localhost:4321
```

Data hasil build ada di `public/data/v1` (tidak di-commit). Kalau halaman kuis kosong, biasanya dua langkah data di atas belum dijalankan.

Build produksi dan pratinjau lokal:

```bash
npm run build      # data:build + astro build + postbuild (CSP, budget JS)
npm run preview    # http://localhost:4321
```

| Perintah                     | Fungsi                                      |
| ---------------------------- | ------------------------------------------- |
| `npm run lint` / `typecheck` | ESLint / `astro check`                      |
| `npm test`                   | data:build, data:verify, Vitest             |
| `npm run test:e2e`           | Playwright (Chromium, Pixel 5 + desktop)    |
| `npm run data:fetch`         | Unduh ulang semua data mentah ke `data/raw` |
| `npm run data:verify-audio`  | Cek URL audio tiap qari                     |
| `npm run android:apk`        | APK debug (butuh JDK 21 dan Android SDK)    |

Untuk Playwright, pasang browser sekali: `npx playwright install chromium`.

## Pengujian dan CI

Unit test (Vitest) memakai data hasil build sungguhan, termasuk uji properti generator dengan banyak seed. E2E (Playwright) mencakup alur beranda ke hasil, tautan guru dan harian di dua konteks, offline, dan halaman surah. GitHub Actions (`.github/workflows/ci.yml`) menjalankan semuanya pada PR dan push ke `main`.

## Statistik

Tidak ada akun. Penghitung opsional menerima ID mode, menyimpan total per tanggal UTC, dan memakai hash IP harian untuk mencegah penyalahgunaan. Analitik web juga opsional. Rinciannya ada di [kebijakan privasi](https://sambungayat.com/privasi).

## Terjemahan antarmuka

Teks antarmuka diterjemahkan lewat [Hosted Weblate](https://hosted.weblate.org/projects/sambung-ayat/) (proyek perangkat lunak bebas, hosting Libre). Terjemahan masuk ke repo sebagai pull request. Panduan: [docs/weblate-setup.md](docs/weblate-setup.md).

[![Status terjemahan](https://hosted.weblate.org/widget/sambung-ayat/svg-badge.svg)](https://hosted.weblate.org/engage/sambung-ayat/)

## Terjemahan antarmuka

Teks antarmuka diterjemahkan lewat [Hosted Weblate](https://hosted.weblate.org/projects/sambung-ayat/) (proyek perangkat lunak bebas, hosting Libre). Terjemahan masuk ke repo sebagai pull request. Panduan: [docs/weblate-setup.md](docs/weblate-setup.md).

[![Status terjemahan](https://hosted.weblate.org/widget/sambung-ayat/svg-badge.svg)](https://hosted.weblate.org/engage/sambung-ayat/)

## Roadmap

Arti nama surah, qari tambahan, tinjauan terjemahan oleh penutur asli, mode kelas dengan papan skor lokal. Ide dan tugas awal: [docs/good-first-issues.md](docs/good-first-issues.md).

## Atribusi dan lisensi

- Kode: MIT, lihat [LICENSE](LICENSE). Kredit dan syarat data (teks, terjemahan, audio, font): [NOTICE.md](NOTICE.md). Nama dan logo: [BRAND.md](BRAND.md). Berkontribusi: [CONTRIBUTING.md](CONTRIBUTING.md).
- Teks Al-Qur'an: [Tanzil Project](https://tanzil.net) (edisi Uthmani), lewat [AlQuran.cloud](https://alquran.cloud) API. Syarat Tanzil: teks tidak boleh diubah dan atribusi serta tautan ke tanzil.net harus menyertai redistribusi. Data turunan hanya memisahkan Basmalah dan menghapus BOM. Teks lengkap pemberitahuan hak cipta Tanzil ada di [NOTICE.md](NOTICE.md).
- Terjemahan: edisi AlQuran.cloud/Tanzil, diunduh saat build dan tidak disimpan di repo ini; daftar edisi dan syaratnya di [NOTICE.md](NOTICE.md).
- Audio: [EveryAyah](https://everyayah.com), dimuat dari sumbernya; di aplikasi Android pengguna boleh menyimpannya untuk dipakai offline.
- Bukan pengganti talaqqi dengan guru.
