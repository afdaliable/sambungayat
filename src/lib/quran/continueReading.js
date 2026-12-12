(() => {
  const { document, addEventListener } = globalThis;
  const card = document.currentScript.closest("[data-continue-reading]");
  const link = card.querySelector("a");
  const label = card.querySelector("[data-last-ayah]");
  const { storageKey, reference, surahs } = card.dataset;
  const index = JSON.parse(surahs);

  // Run while parsing the card so reading progress does not shift the page after first paint.
  function update() {
    let last;
    try {
      last = JSON.parse(globalThis.localStorage.getItem(storageKey))?.last;
    } catch {
      /* invalid or unavailable storage */
    }
    const surah = Number.isInteger(last?.s) && index[last.s - 1];
    const show = !!surah && Number.isInteger(last.a) && last.a > 0 && last.a <= surah.ayahCount;
    if (show) {
      link.href = surah.href + "#ayah-" + last.a;
      label.textContent = reference.replace(/\{(name|n)\}/g, (_, key) =>
        key === "name" ? surah.name : last.a,
      );
    }
    card.hidden = !show;
    card.classList.toggle("hidden", !show);
  }

  update();
  addEventListener("pageshow", (event) => {
    if (event.persisted) update();
  });
  addEventListener("storage", (event) => {
    if (event.key === storageKey || event.key === null) update();
  });
})();
