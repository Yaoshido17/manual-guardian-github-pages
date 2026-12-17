(() => {
  const manual = document.querySelector(".manual");
  if (!manual) return;
  const loaderUrl = document.currentScript?.src || new URL("./assets/manual-loader.js", document.baseURI).href;
  const appRoot = new URL("../", loaderUrl);
  const appUrl = path => new URL(path, appRoot).href;

  const sectionFiles = {
    personajes: ["sections/cat-personajes.html", "sections/cat-ajustes.html"],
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
    if (path === "sections/cat-personajes.html") {
      const embedded = manual.querySelector("#cat-personajes:not([data-fragment])");
      if (embedded) return embedded;
    }
    const shell = [...manual.querySelectorAll(".manual-category[data-fragment]")].find(node => node.dataset.fragment === path);
    if (!shell) return null;
    const response = await fetch(appUrl(path));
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
        if (path === "sections/cat-personajes.html") {
      const embedded = manual.querySelector("#cat-personajes:not([data-fragment])");
      if (embedded) return embedded;
    }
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
    loaded.filter(section => section.dataset.category === "mecanicas").forEach(section => window.initMechanicsGallery?.(section));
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
          const response = await fetch(appUrl(`sections/${path}`));
          if (!response.ok) throw new Error(`HTTP ${response.status} al cargar ${path}`);
          body.innerHTML = await response.text();
          if (entry.dataset.category === "mecanicas") window.initMechanicsContentGallery?.(entry);
          if (entry.dataset.index === "19") window.initWaveTierGallery?.(entry);
          if (entry.dataset.index === "20" || entry.dataset.index === "21") window.initCurrentWavesGallery?.(entry);
          if (entry.dataset.index === "97") window.initExtraSectionGallery?.(entry);
          body.querySelectorAll("img").forEach(image => {
            image.loading = "lazy";
            image.decoding = "async";
          });
          const wheelGallery = body.querySelector("[data-wheel-gallery]");
          if (wheelGallery) await window.initWheelGallery?.(wheelGallery);
          const pactGallery = body.querySelector('[data-pact-gallery]');
          if (pactGallery) await window.initPactGallery?.(pactGallery);
        }
      } catch (error) {
        entry.dataset.bodyState = "error";
        console.error("No se pudo cargar el fragmento de la guía", path, error);
        body.innerHTML = '<p class="entry-loading-error" role="alert">No se pudo cargar esta guía. Comprueba tu conexión.</p><button type="button" data-retry-entry>Reintentar</button>';
        bodyPromises.delete(entry);
        throw error;
      }
      entry.dataset.bodyState = "loaded";
      try {
        window.hydrateManualEntries?.([entry]);
        window.updateManualView?.();
      } catch (error) {
        console.error("Se cargó la guía, pero falló su formato", path, error);
        body.insertAdjacentHTML("afterbegin", '<p class="entry-loading-error" role="alert">El contenido se cargó, pero no se pudo aplicar el formato. El texto sigue disponible.</p>');
      }
    })();
    bodyPromises.set(entry, request);
    return request;
  }

  window.loadManualEntryBody = loadEntryBody;

  async function loadCommunityRanking() {
    if (!window.__manualCommunityRankingPromise) {
      window.__manualCommunityRankingPromise = (async () => {
        const rosterResponse = await fetch(appUrl("sections/character-roster.json"));
        if (!rosterResponse.ok) throw new Error("No se pudo cargar la lista de personajes");
        window.manualCommunityRoster = await rosterResponse.json();
        await new Promise((resolve, reject) => {
          const script = document.createElement("script");
          script.src = appUrl("assets/community-voting-config.js?v=2");
          script.onload = resolve;
          script.onerror = () => reject(new Error("No se pudo cargar la configuración de votaciones"));
          document.head.append(script);
        });
        await new Promise((resolve, reject) => {
          const script = document.createElement("script");
          script.src = appUrl("assets/community-ranking.js");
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
    const results = await Promise.allSettled(paths.map(loadSection));
    const sections = results.filter(result => result.status === "fulfilled").map(result => result.value);
    for (const result of results) if (result.status === "rejected") console.error(result.reason);
    for (const section of sections) {
      const wheelGallery = section?.querySelector("[data-wheel-gallery]");
      if (wheelGallery) await window.initWheelGallery?.(wheelGallery);
    }
    await registerLoadedSections(sections);
  };

  async function getSearchIndex() {
    if (!searchIndexPromise) {
      searchIndexPromise = fetch(appUrl("sections/search-index.json"))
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

  window.getManualSearchIndex = getSearchIndex;

  window.searchManualContent = async (query, activeCategory = "todos") => {
    const terms = normalize(query).split(/\s+/).filter(Boolean);
    const index = await getSearchIndex();
    const matches = index.filter(row =>
      (activeCategory === "todos" || row.category === activeCategory) &&
      terms.every(term => normalize([row.text, row.searchAliases].flat().join(" ")).includes(term))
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
    if (retryPath) loadSection(retryPath.dataset.retryPath).then(async section => {
      const wheelGallery = section?.querySelector("[data-wheel-gallery]");
      if (wheelGallery) await window.initWheelGallery?.(wheelGallery);
      await registerLoadedSections([section]);
    }).catch(() => {});
  });
})();
