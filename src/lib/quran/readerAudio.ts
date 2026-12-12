import { audioUrl, DEFAULT_RECITER, RECITERS, type ReciterId } from "@sambungayat/quiz-engine/reciters";
import { isNative } from "../native/platform";
import { readJson } from "../storage";
import { finishPlay, PLAY_COUNTS, PLAY_GAPS, startPlayback, type Playback } from "./readerPlayback";

type Session = {
  playback: Playback;
  gap: number;
  reciter: ReciterId;
  phase: "loading" | "ready" | "gap";
};

export function initReaderAudio(section: HTMLElement): void {
  const reader = section.querySelector<HTMLElement>("[data-reader]");
  const audio = section.querySelector<HTMLAudioElement>("[data-reader-audio]");
  const stopButton = section.querySelector<HTMLButtonElement>("[data-audio-stop]");
  const status = section.querySelector<HTMLElement>("[data-audio-status]");
  if (!reader || !audio || !stopButton || !status) return;
  const surah = Number(reader.dataset.reader);
  const buttons = Array.from(reader.querySelectorAll<HTMLButtonElement>("button[data-audio-ayah]"));
  const byAyah = new Map(buttons.map((button) => [Number(button.dataset.audioAyah), button]));
  const lastAyah = Number(buttons.at(-1)?.dataset.audioAyah);
  let active: Session | undefined;
  let attempt = 0;
  let timer: number | undefined;

  function mark(ayah: number, playing: boolean) {
    const button = byAyah.get(ayah);
    button?.setAttribute("aria-pressed", String(playing));
    button?.closest("li")?.toggleAttribute("data-audio-current", playing);
  }

  const stop = () => {
    status.textContent = "";
    if (!active) return;
    if (document.activeElement === stopButton) byAyah.get(active.playback.ayah)?.focus();
    mark(active.playback.ayah, false);
    active = undefined;
    window.clearTimeout(timer);
    stopButton.hidden = true;
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
  };

  const fail = (session: Session) => {
    if (active !== session) return;
    stop();
    status.textContent = status.dataset.audioStatus ?? "";
  };

  const play = (session: Session) => {
    if (document.hidden || session.phase !== "ready") return;
    const request = ++attempt;
    void audio.play().catch(() => {
      if (request === attempt) fail(session);
    });
  };

  const load = async (session: Session) => {
    session.phase = "loading";
    const { reciter, playback: { ayah } } = session;
    const remote = audioUrl(reciter, surah, ayah);
    const local = isNative()
      ? await import("../audioCache")
        .then(({ getAudioStore }) => getAudioStore())
        .then((store) => store.resolve(reciter, surah, ayah))
        .catch(() => null)
      : null;
    if (active !== session) return;
    audio.src = local ?? remote;
    session.phase = "ready";
    play(session);
  };

  audio.addEventListener("ended", () => {
    const session = active;
    if (!session || session.phase !== "ready" || !audio.ended) return;
    const previous = session.playback.ayah;
    const next = finishPlay(session.playback);
    if (!next) {
      stop();
      return;
    }
    session.phase = "gap";
    const advance = () => {
      if (active !== session) return;
      session.playback = next;
      if (next.ayah === previous) {
        audio.currentTime = 0;
        session.phase = "ready";
        play(session);
      } else {
        mark(previous, false);
        mark(next.ayah, true);
        byAyah.get(next.ayah)?.closest("li")?.scrollIntoView({ block: "start" });
        void load(session);
      }
    };
    if (session.gap) timer = window.setTimeout(advance, session.gap * 1000);
    else advance();
  });

  audio.addEventListener("error", () => {
    if (active?.phase === "ready" && audio.error) fail(active);
  });

  reader.addEventListener("click", (event) => {
    const button = event.target instanceof Element
      ? event.target.closest<HTMLButtonElement>("button[data-audio-ayah]")
      : null;
    const row = button?.closest("li");
    if (!button || !row) return;

    const ayah = Number(button.dataset.audioAyah);
    const wasActive = active?.playback.ayah === ayah;
    stop();
    if (wasActive) return;

    const mode = row.querySelector<HTMLSelectElement>("[data-audio-mode]")?.value;
    const count = PLAY_COUNTS.find((value) => String(value) === mode) ?? 1;
    const gap = row.querySelector<HTMLSelectElement>("[data-audio-gap]")?.value;
    const selected = readJson<{ reciter?: string } | null>("settings", null)?.reciter;
    active = {
      playback: startPlayback(ayah, lastAyah, mode === "continuous" ? mode : count),
      gap: PLAY_GAPS.find((seconds) => String(seconds) === gap) ?? 0,
      reciter: RECITERS.find(({ id }) => id === selected)?.id ?? DEFAULT_RECITER,
      phase: "loading",
    };
    mark(ayah, true);
    stopButton.hidden = false;
    void load(active);
  });

  stopButton.addEventListener("click", stop);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      attempt++;
      audio.pause();
    } else if (active) play(active);
  });
  window.addEventListener("pagehide", stop);
  reader.querySelectorAll<HTMLElement>("[data-audio-controls], [data-audio-ayah]").forEach((control) => {
    control.hidden = false;
  });
}
