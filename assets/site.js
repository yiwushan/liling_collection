(() => {
  const search = document.querySelector("[data-search]");
  const cards = Array.from(document.querySelectorAll("[data-card]"));
  const filters = Array.from(document.querySelectorAll("[data-filter]"));
  const output = document.querySelector("[data-result-count]");
  let activeFilter = "all";

  function applyFilters() {
    const query = (search?.value || "").trim().toLowerCase();
    let visible = 0;
    for (const card of cards) {
      const matchesText = !query || card.dataset.searchText.includes(query);
      const matchesKind = activeFilter === "all" || card.dataset.kind === activeFilter;
      const show = matchesText && matchesKind;
      card.hidden = !show;
      if (show) visible += 1;
    }
    if (output) output.value = visible + (visible === 1 ? " record" : " records");
  }

  search?.addEventListener("input", applyFilters);
  for (const button of filters) {
    button.addEventListener("click", () => {
      activeFilter = button.dataset.filter;
      for (const other of filters) {
        other.setAttribute("aria-pressed", String(other === button));
      }
      applyFilters();
    });
  }
})();
