(() => {
  const manual = document.querySelector(".manual");
  if (!manual) return;

  const sectionFiles = {
    "tier-general": ["sections/cat-inicio.html"],
    personajes: ["sections/cat-tier.html", "sections/cat-personajes.html", "sections/cat-ajustes.html"],
    ruedas: ["sections/cat-ruedas.html"],
    mecanicas: ["sections/cat-mecanicas.html"],
    modos: ["sections/cat-olas.html"],
    extra: ["sections/cat-extra.html", "sections/cat-anexos.html"],
    favoritos: []
  };
  const allSectionFiles = [...new Set(Object.values(sectionFiles).flat())];
  const sectionPromises = new Map();
  const bodyPromises = new WeakMap();
  let searchIndexPromise = null;

  const normalize = value => String(value || "").toLocaleLowerCase("es").normalize("NFD").replace(/[\u0300-\u036f]/g, "");

  async function fetchSection(path) {
    const shell = [...manual.querySelectorAll(".manual-category[data-fragment]")].find(node => node.dataset.fragment === path);
    if (!shell) return null;
    const response = await fetch(`./${path}`);
    if (!response.ok) throw new Error(`No se pudo cargar ${path}`);
    const template = document.createElement("template");
    template.innerHTML = await response.text();
    const section = template.content.querySelector(".manual-category");
    if (!section) throw new Error("El fragmento no contiene una categoría válida");
    section.dataset.fragmentLoaded = "true";
    shell.replaceWith(section);
    return section;
  }

  async function loadSection(path) {
    if (!sectionPromises.has(path)) {
      const request = fetchSection(path).catch(error => {
        sectionPromises.delete(path);
        const shell = [...manual.querySelectorAll(".manual-category[data-fragment]")].find(node => node.dataset.fragment === path);
        if (shell) shell.innerHTML = `<p class="section-loading-error" role="alert">No se pudo cargar esta sección. Comprueba tu conexión.</p><button type="button" data-retry-path="${path}">Reintentar</button>`;
        throw error;
      });
      sectionPromises.set(path, request);
    }
    return sectionPromises.get(path);
  }

  async function registerLoadedSections(sections) {
    const loaded = sections.filter(Boolean);
    if (!loaded.length) return;
    window.manualRegisterSections?.(loaded);
  }

  async function loadEntryBody(entry) {
    if (entry.dataset.bodyState === "loaded") return;
    if (bodyPromises.has(entry)) return bodyPromises.get(entry);
    const body = entry.querySelector(".entry-body");
    if (!body) return;
    const path = entry.dataset.entryFragment;
    entry.dataset.bodyState = "loading";
    body.innerHTML = '<p class="entry-loading" role="status">Cargando guía…</p>';
    const request = (async () => {
      try {
        if (path) {
          const response = await fetch(`./sections/${path}`);
          if (!response.ok) throw new Error("No se pudo cargar el contenido de esta guía");
          body.innerHTML = await response.text();
          body.querySelectorAll("img").forEach(image => {
            image.loading = "lazy";
            image.decoding = "async";
          });
        }
        entry.dataset.bodyState = "loaded";
        window.hydrateManualEntries?.([entry]);
        window.updateManualView?.();
      } catch (error) {
        entry.dataset.bodyState = "error";
        body.innerHTML = '<p class="entry-loading-error" role="alert">No se pudo cargar esta guía. Comprueba tu conexión.</p><button type="button" data-retry-entry>Reintentar</button>';
        bodyPromises.delete(entry);
        throw error;
      }
    })();
    bodyPromises.set(entry, request);
    return request;
  }

  async function loadCommunityRanking() {
    if (!window.__manualCommunityRankingPromise) {
      window.__manualCommunityRankingPromise = (async () => {
        const rosterResponse = await fetch("./sections/character-roster.json");
        if (!rosterResponse.ok) throw new Error("No se pudo cargar la lista de personajes");
        window.manualCommunityRoster = await rosterResponse.json();
        await new Promise((resolve, reject) => {
          const script = document.createElement("script");
          script.src = "./assets/community-voting-config.js?v=2";
          script.onload = resolve;
          script.onerror = () => reject(new Error("No se pudo cargar la configuración de votaciones"));
          document.head.append(script);
        });
        await new Promise((resolve, reject) => {
          const script = document.createElement("script");
          script.src = "./assets/community-ranking.js";
          script.onload = resolve;
          script.onerror = () => reject(new Error("No se pudo cargar el ranking de la comunidad"));
          document.head.append(script);
        });
      })().catch(error => {
        window.__manualCommunityRankingPromise = null;
        throw error;
      });
    }
    return window.__manualCommunityRankingPromise;
  }

  window.loadManualCategory = async category => {
    if (category === "favoritos") await loadCommunityRanking();
    const paths = category === "todos" ? allSectionFiles : (sectionFiles[category] || []);
    const sections = await Promise.all(paths.map(loadSection));
    await registerLoadedSections(sections);
  };

  async function getSearchIndex() {
    if (!searchIndexPromise) {
      searchIndexPromise = fetch("./sections/search-index.json")
        .then(response => {
          if (!response.ok) throw new Error("No se pudo cargar el índice de búsqueda");
          return response.json();
        })
        .catch(error => {
          searchIndexPromise = null;
          throw error;
        });
    }
    return searchIndexPromise;
  }

  window.searchManualContent = async (query, activeCategory = "todos") => {
    const terms = normalize(query).split(/\s+/).filter(Boolean);
    const index = await getSearchIndex();
    const matches = index.filter(row =>
      (activeCategory === "todos" || row.category === activeCategory) &&
      terms.every(term => normalize(row.text).includes(term))
    );
    const categories = [...new Set(matches.map(row => row.category).filter(category => category && category !== "favoritos"))];
    await Promise.all(categories.map(category => window.loadManualCategory(category)));
    return new Set(matches.map(row => String(row.id)));
  };

  window.loadFavoriteCategories = async () => {
    let favorites = new Set();
    try { favorites = new Set(JSON.parse(localStorage.getItem("manual-guardian-favorites") || "[]").map(String)); } catch {}
    const index = await getSearchIndex();
    const categories = [...new Set(index.filter(row => favorites.has(String(row.id))).map(row => row.category).filter(Boolean))];
    await Promise.all(categories.map(category => window.loadManualCategory(category)));
  };

  document.addEventListener("toggle", event => {
    const entry = event.target;
    if (entry instanceof HTMLDetailsElement && entry.matches("details.entry") && entry.open) loadEntryBody(entry).catch(() => {});
  }, true);

  manual.addEventListener("click", event => {
    const retryEntry = event.target.closest("[data-retry-entry]");
    if (retryEntry) {
      const entry = retryEntry.closest("details.entry");
      if (entry) { entry.dataset.bodyState = ""; loadEntryBody(entry).catch(() => {}); }
      return;
    }
    const retryCategory = event.target.closest("[data-retry-category]");
    if (retryCategory) window.loadManualCategory(retryCategory.dataset.retryCategory).catch(() => {});
    const retryPath = event.target.closest("[data-retry-path]");
    if (retryPath) loadSection(retryPath.dataset.retryPath).then(section => registerLoadedSections([section])).catch(() => {});
  });
})();
