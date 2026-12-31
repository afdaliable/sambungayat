import { describe, expect, it } from "vitest";
import { parseRecap, recapCsv, recapTag } from "../../src/lib/recap";

describe("recap", () => {
  it("round-trips tags inside chat noise and keeps the best attempt", () => {
    const chat = [
      `[10:01, 1/11/2026] Budi: Hasilku ${recapTag("Budi", 6, 10, "ab12")}`,
      `[10:02] Siti: ${recapTag("Siti", 9, 10, "ab12")} alhamdulillah`,
      `[10:05] Budi: ${recapTag("Budi", 8, 10, "ab12")}`,
      "[10:06] Guru: bagus semua",
    ].join("\n");
    expect(parseRecap(chat)).toEqual([
      { name: "Siti", score: 9, total: 10, code: "ab12" },
      { name: "Budi", score: 8, total: 10, code: "ab12" },
    ]);
  });
  it("rejects impossible scores and sanitises names", () => {
    expect(parseRecap(recapTag("x", 11, 10, "c"))).toEqual([]);
    expect(recapTag("  ", 1, 2, "c")).toContain("Anonim");
  });

  const HEADERS: Parameters<typeof recapCsv>[1] = ["Nama", "Skor", "Jumlah soal", "Kode kuis"];
  const csvOf = (...names: string[]) =>
    recapCsv(
      names.map((name) => ({ name, score: 7, total: 10, code: "ab12" })),
      HEADERS,
    ).split("\r\n");

  it("exports one CSV line per student, from pasted messages", () => {
    const chat = [recapTag("Budi", 8, 10, "ab12"), recapTag("Siti", 9, 10, "ab12")].join("\n");
    expect(recapCsv(parseRecap(chat), HEADERS)).toBe(
      "\uFEFFNama,Skor,Jumlah soal,Kode kuis\r\nSiti,9,10,ab12\r\nBudi,8,10,ab12\r\n",
    );
  });
  it("quotes commas, quotes and line breaks in the CSV", () => {
    expect(csvOf("Aisyah, 7B", 'Ali "Al" Hasan', "a\rb", "فاطمة").slice(1, 5)).toEqual([
      '"Aisyah, 7B",7,10,ab12',
      '"Ali ""Al"" Hasan",7,10,ab12',
      '"a\rb",7,10,ab12',
      "فاطمة,7,10,ab12",
    ]);
    expect(recapCsv([], ["a,b", "c", "d", "e"])).toBe('\uFEFF"a,b",c,d,e\r\n');
  });
  it("does not let a pasted name or code run as a spreadsheet formula", () => {
    expect(csvOf('=HYPERLINK("http://x")', "+1", "-1", "@SUM(1)", "A=1").slice(1, 6)).toEqual([
      `"'=HYPERLINK(""http://x"")",7,10,ab12`,
      "'+1,7,10,ab12",
      "'-1,7,10,ab12",
      "'@SUM(1),7,10,ab12",
      "A=1,7,10,ab12",
    ]);
    expect(recapCsv(parseRecap(recapTag("Budi", 1, 2, "-1")), HEADERS)).toContain("Budi,1,2,'-1");
  });
});
