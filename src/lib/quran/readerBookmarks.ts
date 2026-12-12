import { t } from "../i18n/core";
import { ayahKey, readerProgress, READER_STORAGE_KEY } from "../storage/reader";

export function initReaderBookmarks(panel: HTMLElement): void {
  const list = panel.querySelector<HTMLUListElement>("[data-bookmark-list]")!;
  const empty = panel.querySelector<HTMLElement>("[data-bookmarks-empty]")!;
  const template = panel.querySelector<HTMLTemplateElement>("template")!;
  const index = JSON.parse(panel.dataset.surahs!) as {
    href: string;
    name: string;
    ayahCount: number;
  }[];
  const progress = readerProgress(index.map(({ ayahCount }) => ayahCount));
  const dict = { reference: panel.dataset.reference!, remove: panel.dataset.remove! };

  function render() {
    const { bookmarks } = progress.read();
    list.replaceChildren();
    for (const bookmark of bookmarks) {
      const surah = index[bookmark.s - 1]!;
      const row = template.content.firstElementChild!.cloneNode(true) as HTMLLIElement;
      const link = row.querySelector("a")!;
      const button = row.querySelector("button")!;
      const label = t(dict, "reference", { name: surah.name, n: bookmark.a });
      link.href = surah.href + "#ayah-" + bookmark.a;
      link.textContent = label;
      button.value = ayahKey(bookmark);
      button.setAttribute("aria-label", t(dict, "remove", { ayah: label }));
      button.addEventListener("click", () => {
        const next = (
          row.nextElementSibling ?? row.previousElementSibling
        )?.querySelector<HTMLButtonElement>("button")?.value;
        progress.setBookmark(bookmark, false);
        render();
        const adjacent = Array.from(list.querySelectorAll("button")).find(
          (item) => item.value === next,
        );
        (adjacent ?? panel.querySelector("h2"))?.focus();
      });
      list.append(row);
    }
    list.hidden = bookmarks.length === 0;
    empty.hidden = !list.hidden;
  }

  render();
  panel.hidden = false;
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) render();
  });
  window.addEventListener("storage", (event) => {
    if (event.key === READER_STORAGE_KEY || event.key === null) render();
  });
}
