# Notice and credits

Sambung Ayat (<https://sambungayat.com>) is free, has no ads and no accounts.

## Code

MIT licence, see [LICENSE](LICENSE). The licence covers the source code only.

## Quran text

The Quran text comes from the [Tanzil Project](https://tanzil.net) (Uthmani edition), obtained through [AlQuran.cloud](https://alquran.cloud). Tanzil's licence is Creative Commons Attribution 3.0 and says the text may be copied and distributed verbatim but not changed: <https://tanzil.net/docs/text_license>. The app separates the Basmalah from the first ayah and removes a stray byte-order mark; nothing else is altered.

The notice below is reproduced exactly as published by Tanzil (also served at <https://sambungayat.com/NOTICE-TANZIL.txt>):

```text
Tanzil Quran Text
Copyright (C) 2007-2021 Tanzil Project
License: Creative Commons Attribution 3.0

This copy of the Quran text is carefully produced, highly
verified and continuously monitored by a group of specialists
in Tanzil Project.

TERMS OF USE:

- Permission is granted to copy and distribute verbatim copies
  of this text, but CHANGING IT IS NOT ALLOWED.

- This Quran text can be used in any website or application,
  provided that its source (Tanzil Project) is clearly indicated,
  and a link is made to tanzil.net to enable users to keep
  track of changes.

- This copyright notice shall be included in all verbatim copies
  of the text, and shall be reproduced appropriately in all files
  derived from or containing substantial portion of this text.

Please check updates at: http://tanzil.net/updates/
```

## Translations

Translations are provided through Tanzil and AlQuran.cloud for non-commercial use (<https://tanzil.net/trans/>). Their copyright belongs to the translators and publishers. They are **not stored in this repository**: `npm run data:fetch` downloads them for the build. The published site and the Android app do contain them.

| Language   | Edition                                               |
| ---------- | ----------------------------------------------------- |
| Indonesian | `id.indonesian` (translator not stated by the source) |
| English    | Saheeh International                                  |
| Malay      | Abdullah Muhammad Basmeih                             |
| Turkish    | Diyanet Isleri                                        |
| French     | Muhammad Hamidullah                                   |
| Spanish    | Julio Cortes                                          |
| German     | A. S. F. Bubenheim and N. Elyas                       |
| Russian    | Elmir Kuliev                                          |
| Bengali    | Muhiuddin Khan                                        |
| Hindi      | Suhel Farooq Khan and Saifur Rahman Nadwi             |
| Arabic     | Al-Tafsir al-Muyassar (King Fahd Complex), a tafsir   |
| Urdu       | Fateh Muhammad Jalandhry                              |

If you are a rights holder and want an edition removed or credited differently, write to halo@sambungayat.com.

## Surah name meanings

The English title glosses use the `englishNameTranslation` metadata from [AlQuran.cloud](https://api.alquran.cloud/v1/surah), as supplied with the Uthmani edition. See the [AlQuran.cloud terms](https://alquran.cloud/terms-and-conditions): the API is free to use and provided as-is, and translations and recitations retain their own copyright. The API terms do not state a separate license for the title metadata.

The Indonesian title glosses in `data/surah-meanings-id.json` are draft adaptations informed by that metadata and by the Indonesian surah titles used in this project. These are surah title glosses, not translations of verses.

## Audio

Recitations are streamed from [EveryAyah](https://everyayah.com). They are not part of this repository.

## Fonts

Sofia Sans Semi Condensed and Amiri Quran, SIL Open Font License 1.1 (see `public/fonts`).

## Name and logo

Not covered by the MIT licence, see [BRAND.md](BRAND.md).
