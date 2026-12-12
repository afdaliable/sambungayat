import { describe, expect, it } from "vitest";
import { finishPlay, startPlayback, type Playback } from "../../src/lib/quran/readerPlayback";

function played(playback: Playback): number[] {
  const ayahs: number[] = [];
  let current: Playback | null = playback;
  while (current && ayahs.length < 20) {
    ayahs.push(current.ayah);
    current = finishPlay(current);
  }
  expect(current).toBeNull();
  return ayahs;
}

describe("reader playback", () => {
  it.each([1, 3, 5, 10] as const)("plays exactly %i times", (count) => {
    expect(played(startPlayback(4, 7, count))).toEqual(Array.from({ length: count }, () => 4));
  });

  it("keeps looping the same ayah", () => {
    const loop = startPlayback(4, 7, "loop");
    expect(finishPlay(loop)).toEqual(loop);
  });

  it("plays from the selected ayah through the end, including a start on the final ayah", () => {
    expect(played(startPlayback(4, 7, "continuous"))).toEqual([4, 5, 6, 7]);
    expect(played(startPlayback(7, 7, "continuous"))).toEqual([7]);
  });
});
