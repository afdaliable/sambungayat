export const PLAY_COUNTS = [1, 3, 5, 10, "loop"] as const;
export const PLAY_GAPS = [0, 1, 2] as const;
export type PlayCount = (typeof PLAY_COUNTS)[number];

export type Playback = {
  ayah: number;
  lastAyah: number;
  remaining: number | "loop";
};

export function startPlayback(ayah: number, lastAyah: number, mode: PlayCount | "continuous"): Playback {
  return mode === "continuous"
    ? { ayah, lastAyah, remaining: 1 }
    : { ayah, lastAyah: ayah, remaining: mode };
}

export function finishPlay(playback: Playback): Playback | null {
  if (playback.remaining === "loop") return playback;
  if (playback.remaining > 1) return { ...playback, remaining: playback.remaining - 1 };
  if (playback.ayah < playback.lastAyah) return { ...playback, ayah: playback.ayah + 1 };
  return null;
}
