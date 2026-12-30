async function copyText(text: string): Promise<boolean> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall back for browsers with restricted clipboard access.
    }
  }

  const active = document.activeElement;
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.readOnly = true;
  textarea.tabIndex = -1;
  textarea.className = "fixed start-0 top-0 opacity-0 pointer-events-none";
  document.body.append(textarea);

  try {
    textarea.focus({ preventScroll: true });
    textarea.select();
    textarea.setSelectionRange(0, textarea.value.length);
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    textarea.remove();
    if (active instanceof HTMLElement) active.focus({ preventScroll: true });
  }
}

export function initReaderCopy(reader: HTMLElement): void {
  const announcement = reader
    .closest("[data-reader-section]")
    ?.querySelector<HTMLElement>("[data-copy-announcement]");
  let announcementTimer: number | undefined;
  for (const button of reader.querySelectorAll<HTMLButtonElement>("[data-copy-ayah]")) {
    button.hidden = false;
  }

  reader.addEventListener("click", async ({ target }) => {
    const button =
      target instanceof Element ? target.closest<HTMLButtonElement>("[data-copy-ayah]") : null;
    if (!button) return;

    const row = button.closest("[data-reading-ayah]");
    const arabic = row?.querySelector(".reader-arabic")?.textContent?.trim();
    const translation = row?.querySelector(".reader-translation")?.textContent?.trim();
    const reference = button.dataset.copyReference;
    const status = row?.querySelector<HTMLElement>("[data-copy-status]");
    if (!arabic || !translation || !reference || !status) return;

    const copied = await copyText(`${arabic}\n\n${translation}\n\n${reference}`);
    const message = copied ? (reader.dataset.copySuccess ?? "") : (reader.dataset.copyFailed ?? "");

    status.textContent = message;

    if (announcement) {
      window.clearTimeout(announcementTimer);
      announcement.textContent = "";
      announcementTimer = window.setTimeout(() => {
        announcement.textContent = message;
      }, 100);
    }
  });
}
