import { getReaderSettings, readerMode, saveReaderSettings } from "../storage/reader";

export function initReaderMemorization(reader: HTMLElement, controls: HTMLFieldSetElement): void {
  const modes = controls.querySelectorAll<HTMLInputElement>('input[name="reader-mode"]');
  const translation = controls.querySelector<HTMLInputElement>("[data-reader-translation]");
  if (!translation) return;

  const settings = getReaderSettings();
  const root = document.documentElement;
  function applySettings() {
    root.dataset.readerMode = settings.mode;
    root.toggleAttribute("data-reader-no-translation", !settings.showTranslation);
  }
  for (const mode of modes) mode.checked = mode.value === settings.mode;
  translation.checked = settings.showTranslation;
  applySettings();

  controls.addEventListener("change", ({ target }) => {
    if (target === translation) {
      settings.showTranslation = translation.checked;
    } else if (target instanceof HTMLInputElement && target.name === "reader-mode") {
      settings.mode = readerMode(target.value);
      for (const button of reader.querySelectorAll('[data-reader-reveal][aria-expanded="true"]')) {
        button.setAttribute("aria-expanded", "false");
      }
    } else {
      return;
    }
    applySettings();
    saveReaderSettings(settings);
  });

  reader.addEventListener("click", ({ target }) => {
    if (!(target instanceof Element)) return;
    const button = target.closest("[data-reader-reveal]");
    if (button) {
      button.setAttribute("aria-expanded", String(button.getAttribute("aria-expanded") !== "true"));
    }
  });
}
