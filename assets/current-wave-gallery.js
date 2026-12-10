(() => {
  function initialize(entry) {
    if (!entry || entry.dataset.currentWavesGalleryReady === "true") return;
    const body = entry.querySelector(":scope > .entry-body");
    if (!body) return;

    const children = [...body.children].filter(node => !node.matches(".entry-close"));
    const waves = children.map((node, index) => {
      const match = node.matches("p") && node.textContent.trim().match(/^ola\s+(\d+)$/i);
      return match ? { node, index, number: Number(match[1]) } : null;
    }).filter(Boolean);
    if (waves.length < 2) return;

    const firstWaveIndex = children.findIndex((node, index) =>
      index < waves[0].index && node.matches(".table-scroll")
    );
    const introEnd = firstWaveIndex >= 0 ? firstWaveIndex : waves[0].index;
    const nextWaveBoundaries = waves.map(wave => {
      const index = children.findIndex((node, childIndex) => childIndex > wave.index && node.matches(".table-scroll"));
      return index >= 0 ? index : children.length;
    });

    const gallery = document.createElement("div");
    gallery.className = "current-waves-gallery";
    if (introEnd > 0) {
      const intro = document.createElement("div");
      intro.className = "current-waves-intro";
      children.slice(0, introEnd).forEach(node => intro.append(node));
      gallery.append(intro);
    }

    const controls = document.createElement("div");
    controls.className = "current-waves-toolbar";
    controls.innerHTML = `<div class="current-waves-toolbar__label"><span>Contenido por ola</span><small>${waves.length} encuentros</small></div>`;
    const nav = document.createElement("nav");
    nav.className = "current-waves-nav";
    nav.setAttribute("aria-label", `Elegir ola de la parte ${entry.dataset.index === "20" ? "1" : "2"}`);
    const panels = [];

    waves.forEach((wave, index) => {
      const start = index === 0 ? introEnd : nextWaveBoundaries[index - 1];
      const end = nextWaveBoundaries[index];
      const safeStart = start < end ? start : wave.index;
      const panelId = `current-wave-${entry.dataset.index}-${wave.number}`;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "current-wave-filter";
      button.dataset.currentWave = String(wave.number);
      button.setAttribute("aria-controls", panelId);
      button.setAttribute("aria-pressed", "false");
      button.innerHTML = `<span class="current-wave-filter__index">${String(index + 1).padStart(2, "0")}</span><span>Ola ${wave.number}</span>`;
      nav.append(button);

      const panel = document.createElement("section");
      panel.className = "current-wave-panel";
      panel.id = panelId;
      panel.setAttribute("aria-label", `Información de la ola ${wave.number}`);
      panel.hidden = true;
      const heading = document.createElement("div");
      heading.className = "current-wave-panel__heading";
      heading.innerHTML = `<span>Desafío</span><h3>Ola ${wave.number}</h3>`;
      panel.append(heading);

      for (const node of children.slice(safeStart, end)) {
        if (node === wave.node) continue;
        panel.append(node);
      }
      panels.push({ button, panel, number: wave.number });
    });

    controls.append(nav);
    gallery.append(controls, ...panels.map(item => item.panel));
    const closeButton = body.querySelector(":scope > .entry-close");
    body.replaceChildren(gallery);
    if (closeButton) body.append(closeButton);

    function selectWave(number) {
      entry.dataset.activeCurrentWave = String(number);
      panels.forEach(item => {
        const active = item.number === Number(number);
        item.button.setAttribute("aria-pressed", String(active));
        item.panel.hidden = !active;
      });
    }

    nav.addEventListener("click", event => {
      const button = event.target.closest("[data-current-wave]");
      if (button && nav.contains(button)) selectWave(button.dataset.currentWave);
    });
    entry.dataset.currentWavesGalleryReady = "true";
    selectWave(waves[0].number);
    entry.__selectCurrentWave = selectWave;
  }

  window.initCurrentWavesGallery = initialize;
})();
