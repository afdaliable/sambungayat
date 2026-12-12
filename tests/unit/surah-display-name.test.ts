import { expect, it } from "vitest";
import { LANG_CODES } from "../../src/lib/i18n/core";
import { surahDisplayName } from "../../src/lib/quran/surahDisplayName";
import { diskLoader } from "./helpers";

it.each(LANG_CODES)("selects the correct surah name for %s", async (lang) => {
  const { index } = await diskLoader.loadMeta();
  const surah = index[87]!;
  const expected = lang === "ar" || lang === "ur" ? surah.nameAr.split(" ").slice(1).join(" ") : surah.nameLatin;
  expect(surahDisplayName(surah, lang)).toBe(expected);
});

it("keeps Arabic names that have no surah prefix", async () => {
  const { index } = await diskLoader.loadMeta();
  const surah = index[87]!;
  const nameAr = surah.nameAr.split(" ").slice(1).join(" ");
  expect(surahDisplayName({ ...surah, nameAr }, "ar")).toBe(nameAr);
});
