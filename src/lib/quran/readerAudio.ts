import { audioUrl, DEFAULT_RECITER, RECITERS } from "@sambungayat/quiz-engine/reciters";
import { readJson } from "../storage";

export function initReaderAudio(reader: HTMLElement): void {
  const surah = Number(reader.dataset.reader);
  let active: { button: HTMLButtonElement; audio: HTMLAudioElement } | undefined;

  function stop() {
    if (!active) return;
    const { button, audio } = active;
    active = undefined;
    button.setAttribute("aria-pressed", "false");
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
  }

  reader.addEventListener("click", (event) => {
    const button = event.target instanceof Element
      ? event.target.closest<HTMLButtonElement>("button[data-audio-ayah]")
      : null;
    if (!button) return;

    const wasActive = active?.button === button;
    stop();
    if (wasActive) return;

    const selected = readJson<{ reciter?: string } | null>("settings", null)?.reciter;
    const reciter = RECITERS.find(({ id }) => id === selected)?.id ?? DEFAULT_RECITER;
    const audio = new Audio();
    active = { button, audio };
    const reset = () => {
      if (active?.audio === audio) stop();
    };
    audio.addEventListener("ended", reset);
    audio.addEventListener("error", reset);
    audio.src = audioUrl(reciter, surah, Number(button.dataset.audioAyah));
    button.setAttribute("aria-pressed", "true");
    void audio.play().catch(reset);
  });

  window.addEventListener("pagehide", stop);
  reader.querySelectorAll<HTMLButtonElement>("button[data-audio-ayah]").forEach((button) => {
    button.hidden = false;
  });
}
