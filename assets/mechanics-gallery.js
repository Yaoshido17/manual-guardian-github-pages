(() => {
  const sections = [
    { id: "mecanicas-pactos", label: "Pactos" },
    { id: "24", label: "Oraciones" },
    { id: "25", label: "Lista de estados" },
    { id: "26", label: "Atributos base y avanzados" },
    { id: "27", label: "Posses" }
  ];
  const normalize = value => String(value || "").toLocaleLowerCase("es").normalize("NFD").replace(/[\u0300-\u036f]/g, "");

  function expandHeaders(row) {
    if (!row) return [];
    const labels = [];
    [...row.cells].forEach(cell => {
      const label = cell.textContent.trim();
      for (let i = 0; i < Math.max(1, cell.colSpan); i++) labels.push(label);
    });
    return labels;
  }

  function makeCard(row, headers, previousTitle, hideImageLabels = false) {
    const cells = [...row.cells];
    if (!cells.length) return { card: null, title: previousTitle };
    const firstCellText = cells[0].textContent.trim();
    const title = firstCellText || previousTitle || "Información";
    const card = document.createElement("article");
    card.className = "mechanics-gallery__card";
    const heading = document.createElement("h4");
    if (firstCellText) heading.innerHTML = cells[0].innerHTML;
    else heading.textContent = title;
    card.append(heading);

    let columnIndex = Math.max(1, cells[0].colSpan);
    cells.slice(1).forEach(cell => {
      const span = Math.max(1, cell.colSpan);
      const valueHTML = cell.innerHTML.trim();
      const valueText = cell.textContent.trim();
      if (!valueHTML && !valueText) {
        columnIndex += span;
        return;
      }
      const detail = document.createElement("div");
      detail.className = "mechanics-gallery__detail";
      const headerIndex = Math.min(headers.length - 1, columnIndex + span - 1);
      const labelText = headers[headerIndex] || (cell.querySelector("img") ? (hideImageLabels ? "" : "Ilustración") : "Detalle");
      const value = document.createElement("div");
      value.className = "mechanics-gallery__value";
      value.innerHTML = valueHTML || valueText;
      value.querySelectorAll("img").forEach(image => {
        image.loading = "lazy";
        image.decoding = "async";
      });
      if (labelText) {
        const label = document.createElement("span");
        label.className = "mechanics-gallery__label";
        label.textContent = labelText;
        detail.append(label);
      }
      detail.append(value);
      card.append(detail);
      columnIndex += span;
    });
    return { card, title };
  }

  function transformTables(entry) {
    const body = entry.querySelector(".entry-body");
    if (!body || body.dataset.galleryFormatted === "true") return;
    body.dataset.galleryFormatted = "true";
    body.querySelectorAll(".table-scroll").forEach((wrapper, tableIndex) => {
      const table = wrapper.querySelector("table");
      if (!table) return;
      const rows = [...table.querySelectorAll("tr")];
      if (rows.length < 2) return;
      const titleRowIndex = rows.findIndex(row => row.cells.length === 1 && row.cells[0].colSpan > 1);
      const titleText = titleRowIndex >= 0 ? rows[titleRowIndex].cells[0].textContent.trim() : "";
      const isAttributeEntry = entry.dataset.index === "26";
      const headerRowIndex = isAttributeEntry ? -1 : titleRowIndex >= 0 ? titleRowIndex + 1 : 0;
      const headers = isAttributeEntry ? [] : expandHeaders(rows[headerRowIndex]);
      const grid = document.createElement("div");
      grid.className = "mechanics-gallery__grid";
      let previousTitle = "";
      rows.forEach((row, rowIndex) => {
        if (rowIndex === titleRowIndex || rowIndex === headerRowIndex) return;
        const result = makeCard(row, headers, previousTitle, isAttributeEntry);
        previousTitle = result.title;
        if (result.card) grid.append(result.card);
      });
      if (!grid.children.length) return;
      const group = document.createElement("section");
      group.className = "mechanics-gallery__group";
      if (titleText) {
        const title = document.createElement("h3");
        title.className = "mechanics-gallery__group-title";
        title.textContent = titleText;
        group.append(title);
      } else if (tableIndex > 0) {
        const preceding = wrapper.previousElementSibling;
        const headingText = preceding?.textContent.trim();
        if (preceding?.matches("h2,h3,h4,p") && headingText && headingText.length < 100) {
          const title = document.createElement("h3");
          title.className = "mechanics-gallery__group-title";
          title.textContent = headingText;
          group.append(title);
        }
      }
      group.append(grid);
      wrapper.replaceWith(group);
    });
    if (entry.dataset.index === "27") initPossessionBranches(entry);
  }

  function initPossessionBranches(entry) {
    const body = entry.querySelector(".entry-body");
    if (!body || body.dataset.posseBranchesReady === "true") return;
    const definitions = [
      { key: "aequor", label: "Aequor", titles: ["aequor"] },
      { key: "caos", label: "Caos", titles: ["chaos", "caos"] },
      { key: "caro", label: "Caro", titles: ["caro"] },
      { key: "ultra", label: "Ultra", titles: ["ultra"] },
      { key: "legado-desvanecido", label: "Legado desvanecido", titles: ["legado desvanecido"] },
      { key: "otras", label: "Otras", titles: ["otras", "otros"] }
    ];
    const groups = [...body.children].filter(child => child.matches(".mechanics-gallery__group"));
    groups.forEach(group => {
      const heading = group.querySelector(".mechanics-gallery__group-title");
      const title = normalize(heading?.textContent);
      const definition = definitions.find(item => item.titles.includes(title));
      if (!definition) return;
      group.dataset.posseBranch = definition.key;
      if (heading && title === "chaos") heading.textContent = "Caos";
    });
    const available = definitions.filter(definition => groups.some(group => group.dataset.posseBranch === definition.key));
    if (!available.length) return;

    const nav = document.createElement("nav");
    nav.className = "mechanics-posse-nav";
    nav.setAttribute("aria-label", "Filtrar posses por rama");
    nav.setAttribute("role", "group");
    available.forEach(definition => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "mechanics-posse-filter";
      button.dataset.posseFilter = definition.key;
      button.setAttribute("aria-pressed", "false");
      const label = document.createElement("span");
      label.textContent = definition.label;
      const count = document.createElement("span");
      const groupCount = groups.filter(group => group.dataset.posseBranch === definition.key)
        .reduce((sum, group) => sum + group.querySelectorAll(".mechanics-gallery__card").length, 0);
      count.className = "mechanics-posse-count";
      count.textContent = `${groupCount} posses`;
      button.append(label, count);
      nav.append(button);
    });
    groups[0].before(nav);

    function applyFilter(key) {
      const selected = key && available.some(item => item.key === key) ? key : null;
      groups.forEach(group => { group.hidden = Boolean(selected && group.dataset.posseBranch !== selected); });
      nav.querySelectorAll("[data-posse-filter]").forEach(button => {
        button.setAttribute("aria-pressed", String(button.dataset.posseFilter === selected));
      });
      body.dataset.activePosseBranch = selected || "all";
    }
    nav.addEventListener("click", event => {
      const button = event.target.closest("[data-posse-filter]");
      if (!button || !nav.contains(button)) return;
      applyFilter(body.dataset.activePosseBranch === button.dataset.posseFilter ? null : button.dataset.posseFilter);
    });
    body.dataset.posseBranchesReady = "true";
    applyFilter(null);
    body.__applyPossessionBranchFilter = applyFilter;
  }

  function activate(section, id) {
    const entries = [...section.querySelectorAll(".entry[data-index]")];
    const selected = entries.find(entry => entry.dataset.index === String(id));
    if (!selected) return false;
    section.dataset.activeMechanics = String(id);
    entries.forEach(entry => {
      const active = entry === selected;
      entry.classList.toggle("mechanics-gallery-active", active);
      entry.open = active;
    });
    section.querySelectorAll("[data-mechanics-tab]").forEach(tab => {
      const active = tab.dataset.mechanicsTab === String(id);
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
    });
    return true;
  }

  function init(section) {
    if (!section || section.dataset.mechanicsGalleryReady === "true") return;
    const entries = [...section.querySelectorAll(".entry[data-index]")];
    if (!entries.length) return;
    const nav = document.createElement("nav");
    nav.className = "mechanics-gallery-nav";
    nav.setAttribute("aria-label", "Galerías de pactos y mecánicas");
    nav.setAttribute("role", "tablist");
    sections.filter(item => entries.some(entry => entry.dataset.index === item.id)).forEach(item => {
      const tab = document.createElement("button");
      tab.type = "button";
      tab.className = "mechanics-gallery-tab";
      tab.id = `mechanics-tab-${item.id}`;
      tab.dataset.mechanicsTab = item.id;
      tab.setAttribute("role", "tab");
      tab.setAttribute("aria-controls", `mechanics-panel-${item.id}`);
      tab.setAttribute("aria-selected", "false");
      tab.tabIndex = -1;
      tab.textContent = item.label;
      nav.append(tab);
    });
    section.querySelector(".category-heading")?.after(nav);
    section.classList.add("mechanics-gallery-ready");
    entries.forEach(entry => {
      const summary = entry.querySelector("summary");
      const body = entry.querySelector(".entry-body");
      if (body) {
        body.id = `mechanics-panel-${entry.dataset.index}`;
        body.setAttribute("role", "tabpanel");
        body.setAttribute("aria-labelledby", `mechanics-tab-${entry.dataset.index}`);
        body.tabIndex = 0;
      }
      if (summary) summary.hidden = true;
    });
    nav.addEventListener("click", event => {
      const tab = event.target.closest("[data-mechanics-tab]");
      if (tab) activate(section, tab.dataset.mechanicsTab);
    });
    nav.addEventListener("keydown", event => {
      const tabs = [...nav.querySelectorAll("[data-mechanics-tab]")];
      const current = tabs.indexOf(document.activeElement);
      let next = current;
      if (event.key === "ArrowRight") next = (current + 1) % tabs.length;
      else if (event.key === "ArrowLeft") next = (current - 1 + tabs.length) % tabs.length;
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = tabs.length - 1;
      else return;
      event.preventDefault();
      tabs[next]?.focus();
      activate(section, tabs[next]?.dataset.mechanicsTab);
    });
    section.dataset.mechanicsGalleryReady = "true";
    activate(section, entries[0].dataset.index);
  }

  window.initMechanicsGallery = init;
  window.initMechanicsContentGallery = transformTables;
  window.activateMechanicsGalleryEntry = entry => {
    const section = entry?.closest("#cat-mecanicas");
    return section ? activate(section, entry.dataset.index) : false;
  };
  window.clearPossessionBranchFilter = entry => {
    if (entry?.dataset.index === "27") entry.querySelector(".entry-body")?.__applyPossessionBranchFilter?.(null);
  };
})();
