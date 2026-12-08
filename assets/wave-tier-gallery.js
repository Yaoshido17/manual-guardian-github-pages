(() => {
  function initialize(entry) {
    if (!entry || entry.dataset.waveTierGalleryReady === "true") return;
    const nav = entry.querySelector(".wave-tier-nav");
    const ranks = [...entry.querySelectorAll(".wave-tier-rank[id]")];
    if (!nav || !ranks.length) return;

    const buttons = [...nav.querySelectorAll('a[href^="#"]')].map(link => {
      const id = decodeURIComponent(link.getAttribute("href").slice(1));
      if (!ranks.some(rank => rank.id === id)) return null;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "wave-tier-filter";
      button.dataset.waveTierFilter = id;
      button.setAttribute("aria-controls", id);
      button.setAttribute("aria-pressed", "false");
      button.innerHTML = link.innerHTML;
      link.replaceWith(button);
      return button;
    }).filter(Boolean);

    nav.setAttribute("aria-label", "Filtrar personajes por tier de olas");
    nav.setAttribute("role", "group");

    function applyFilter(id, scrollToSelection = false) {
      const selectedId = id && ranks.some(rank => rank.id === id) ? id : null;
      ranks.forEach(rank => { rank.hidden = Boolean(selectedId && rank.id !== selectedId); });
      buttons.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.waveTierFilter === selectedId)));
      entry.dataset.activeWaveTier = selectedId || "all";
      if (scrollToSelection && selectedId) {
        const selectedRank = ranks.find(rank => rank.id === selectedId);
        requestAnimationFrame(() => selectedRank?.scrollIntoView({ behavior: "smooth", block: "start" }));
      }
    }

    nav.addEventListener("click", event => {
      const button = event.target.closest("[data-wave-tier-filter]");
      if (!button || !nav.contains(button)) return;
      const current = entry.dataset.activeWaveTier;
      applyFilter(current === button.dataset.waveTierFilter ? null : button.dataset.waveTierFilter, current !== button.dataset.waveTierFilter);
    });

    entry.dataset.waveTierGalleryReady = "true";
    applyFilter(null);
    entry.__applyWaveTierFilter = applyFilter;
  }

  window.initWaveTierGallery = initialize;
  window.clearWaveTierFilter = entry => {
    if (entry?.dataset.index === "19") entry.__applyWaveTierFilter?.(null);
  };
})();
