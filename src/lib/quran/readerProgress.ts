import { ayahKey, readerProgress, READER_STORAGE_KEY } from "../storage/reader";

const READING_PAUSE_MS = 500;

export function initReaderProgress(reader: HTMLElement): void {
  const surah = Number(reader.dataset.reader);
  const counts = reader.dataset.ayahCounts?.split(",").map(Number) ?? [];
  const progress = readerProgress(counts);
  const buttons = Array.from(reader.querySelectorAll<HTMLButtonElement>("[data-bookmark-ayah]"));
  const reference = (button: HTMLButtonElement) => ({
    s: surah,
    a: Number(button.dataset.bookmarkAyah),
  });

  function showBookmarks() {
    const saved = new Set(progress.read().bookmarks.map(ayahKey));
    for (const button of buttons) {
      button.setAttribute("aria-pressed", String(saved.has(ayahKey(reference(button)))));
      button.hidden = false;
    }
  }

  showBookmarks();
  reader.addEventListener("click", ({ target }) => {
    const button =
      target instanceof Element ? target.closest<HTMLButtonElement>("[data-bookmark-ayah]") : null;
    if (!button) return;
    progress.setBookmark(reference(button), button.getAttribute("aria-pressed") !== "true");
    showBookmarks();
  });
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) showBookmarks();
  });
  window.addEventListener("storage", (event) => {
    if (event.key === READER_STORAGE_KEY || event.key === null) showBookmarks();
  });

  if (!("IntersectionObserver" in window)) return;
  const visible = new Map<Element, number>();
  const rows = Array.from(reader.querySelectorAll<HTMLElement>("[data-reading-ayah]"));
  let timer: number | undefined;
  let scrolling = rows.some((row) => location.hash === "#" + row.id);

  function schedule() {
    if (!scrolling) return;
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      scrolling = false;
      if (document.hidden) return;

      const readingLine = window.innerHeight / 4;
      let nearest = window.innerHeight / 2;
      let ayah: number | undefined;
      for (const [row, number] of visible) {
        const { top, bottom } = row.getBoundingClientRect();
        if (bottom <= 0 || top >= window.innerHeight) continue;
        const distance = Math.max(top - readingLine, readingLine - bottom, 0);
        if (distance < nearest || (distance === nearest && ayah !== undefined && number < ayah)) {
          nearest = distance;
          ayah = number;
        }
      }
      if (ayah !== undefined) progress.setLast({ s: surah, a: ayah });
    }, READING_PAUSE_MS);
  }

  const observer = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) visible.set(target, Number((target as HTMLElement).dataset.readingAyah));
      else visible.delete(target);
    }
    schedule();
  });
  for (const row of rows) observer.observe(row);

  window.addEventListener(
    "scroll",
    () => {
      scrolling = true;
      schedule();
    },
    { passive: true },
  );
  window.addEventListener("pagehide", () => {
    window.clearTimeout(timer);
    scrolling = false;
  });
}
