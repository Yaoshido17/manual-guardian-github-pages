(() => {
  const normalize = value => String(value || "").toLocaleLowerCase("es").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const key = value => normalize(value).replace(/[^a-z0-9]/g, "");
  const realms = { chaos: "Caos", aequor: "Aequor", caro: "Caro", ultra: "Ultra" };
  const arco2Characters = new Set([
    "Doll: Inferno", "Kathigu-Ra", "Mouchette", "Lotan: Cetarchon", "Ogier: Oathbound",
    "Tulu GodKing", "Tulu: Theophany", "Vivian", "Corposant", "Murphy: Fauxborn", "Vortice", "Pontos", "Doresain", "Pickman",
    "Xu", "Saya", "Caraboo", "Clementine", "Castor", "Pollux", "Arachne"
  ].map(key));
  let galleryRoot = null;
  let galleryGrid = null;
  let galleryEmpty = null;
  let galleryError = null;
  let guideEntries = [];
  let currentGuide = null;
  let currentBody = null;
  let dialog = null;
  let dialogBody = null;
  let dialogTitle = null;
  let dialogArc = null;
  let cards = [];

  function guideName(entry) {
    return (entry.querySelector("summary .entry-title")?.textContent || "")
      .replace(/\s*[·-]\s*(?:guía del personaje|continuación).*$/i, "")
      .trim();
  }

  function characterArc(name) {
    const normalizedName = key(name) === "dollinfierno" ? "dollinferno" : key(name);
    return arco2Characters.has(normalizedName) ? "Arco 2" : "Arco 1";
  }

  function portraitName(name) {
    const aliases = {
      ramonabucle: "Ramona: Timeworn",
      dollinfierno: "Doll: Inferno",
      "goliat": "Goliath"
    };
    return aliases[normalize(name).replace(/[^a-z0-9]/g, "")] || name;
  }

  function buildDialog() {
    if (dialog) return;
    dialog = document.createElement("dialog");
    dialog.className = "character-gallery__dialog character-entry";
    dialog.setAttribute("aria-labelledby", "character-gallery-dialog-title");
    const header = document.createElement("header");
    header.className = "character-gallery__dialog-head";
    const heading = document.createElement("div");
    const eyebrow = document.createElement("span");
    eyebrow.className = "character-gallery__dialog-eyebrow";
    eyebrow.textContent = "Guía individual";
    dialogTitle = document.createElement("h2");
    dialogTitle.id = "character-gallery-dialog-title";
    dialogArc = document.createElement("span");
    dialogArc.className = "character-gallery__dialog-arc";
    heading.append(eyebrow, dialogTitle, dialogArc);
    const close = document.createElement("button");
    close.type = "button";
    close.className = "character-gallery__close";
    close.setAttribute("aria-label", "Cerrar guía");
    close.textContent = "×";
    close.addEventListener("click", () => dialog.close());
    header.append(heading, close);
    dialogBody = document.createElement("div");
    dialogBody.className = "character-gallery__dialog-body";
    dialog.append(header, dialogBody);
    document.body.append(dialog);
    dialog.addEventListener("click", event => {
      if (event.target === dialog) dialog.close();
      if (event.target.closest("[data-retry-entry]") && currentGuide) {
        const entry = currentGuide;
        restoreCurrentGuide();
        entry.dataset.bodyState = "";
        window.openCharacterGuide(entry, "top");
      }
    });
    dialog.addEventListener("close", restoreCurrentGuide);
  }

  function restoreCurrentGuide() {
    if (currentGuide && currentBody) {
      currentGuide.append(currentBody);
      currentGuide.open = false;
    }
    dialogBody?.replaceChildren();
    currentGuide = null;
    currentBody = null;
  }

  function activateGuideTab(target, query = "") {
    if (!currentBody) return;
    const normalizedQuery = normalize(query);
    const tabByQuery = [
      [/equipo|equipos|team|builder/, "adicional"],
      [/habilidad|pasiva/, "habilidades"],
      [/prioridad/, "prioridad"],
      [/nota|combo|uso/, "notas"],
      [/armado|build/, "armado"],
      [/rueda/, "ruedas"],
      [/pose/, "posse"],
      [/reliquia/, "reliquias"],
      [/e\+|eplus|duplicado|dupe/, "eplus"]
    ];
    const queryTab = target === "match" ? tabByQuery.find(([pattern]) => pattern.test(normalizedQuery))?.[1] : null;
    const tabName = queryTab || ({ team: "adicional", skills: "habilidades" })[target] || "resumen";
    const suffix = `-${tabName}`;
    const tab = [...currentBody.querySelectorAll('.character-tabs [role="tab"]')].find(button => button.id.endsWith(suffix));
    if (tab) tab.click();
    requestAnimationFrame(() => dialog.scrollTo({ top: 0, behavior: "smooth" }));
  }

  async function openGuide(entry, target = "top", query = "") {
    buildDialog();
    if (!entry) return;
    if (currentGuide === entry && currentBody) {
      activateGuideTab(target, query);
      if (!dialog.open) dialog.showModal();
      return;
    }
    if (currentGuide) restoreCurrentGuide();
    entry.open = true;
    if (entry.dataset.bodyState !== "loaded" && typeof window.loadManualEntryBody === "function") {
      try {
        await window.loadManualEntryBody(entry);
      } catch (error) {
        console.warn("No se pudo cargar la guía del personaje", error);
      }
    }
    const body = entry.querySelector(":scope > .entry-body");
    if (!body) return;
    currentGuide = entry;
    currentBody = body;
    dialogTitle.textContent = guideName(entry);
    dialogArc.textContent = characterArc(guideName(entry));
    dialog.className = `character-gallery__dialog character-entry realm-${entry.dataset.realm || ""}`;
    dialogBody.replaceChildren(body);
    if (!dialog.open) {
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
    }
    activateGuideTab(target, query);
  }

  window.openCharacterGuide = openGuide;

  function makeCard(entry, record) {
    const name = guideName(entry);
    const memberList = (record?.teams || []).flatMap(team => team.members || []);
    const wantedName = portraitName(name);
    const portrait = memberList.find(member => key(member.name) === key(wantedName));
    const portraitImage = entry.dataset.portrait || portrait?.image || window.builderCharacterPortrait?.(name)?.src;
    const article = document.createElement("article");
    article.className = "character-gallery__item";
    article.setAttribute("role", "listitem");
    article.dataset.galleryIndex = entry.dataset.index;
    article.dataset.realm = entry.dataset.realm || "";
    article.dataset.search = normalize([name, entry.dataset.search, entry.textContent].join(" "));

    const open = document.createElement("button");
    open.type = "button";
    open.className = "character-gallery__open";
    open.setAttribute("aria-haspopup", "dialog");
    open.setAttribute("aria-label", `Abrir la guía de ${name}`);
    const art = document.createElement("span");
    art.className = "character-gallery__art";
    if (portraitImage) {
      const image = document.createElement("img");
      image.src = portraitImage;
      image.alt = `Retrato de ${name}`;
      image.loading = "lazy";
      image.decoding = "async";
      art.append(image);
    } else {
      const placeholder = document.createElement("span");
      placeholder.className = "character-gallery__placeholder";
      placeholder.textContent = name.slice(0, 1).toLocaleUpperCase("es");
      art.append(placeholder);
    }
    const label = document.createElement("span");
    label.className = "character-gallery__name";
    label.textContent = name;
    const realm = document.createElement("span");
    realm.className = `character-gallery__realm realm-${entry.dataset.realm || ""}`;
    realm.textContent = realms[entry.dataset.realm] || "Personaje";
    const arc = document.createElement("span");
    arc.className = "character-gallery__arc";
    arc.textContent = characterArc(name);
    const metadata = document.createElement("span");
    metadata.className = "character-gallery__metadata";
    metadata.append(realm, arc);
    open.append(art, label, metadata);

    const favorite = document.createElement("button");
    favorite.type = "button";
    favorite.className = "entry-favorite character-gallery__favorite";
    favorite.dataset.favoriteIndex = entry.dataset.favoriteIndex || entry.dataset.index;
    favorite.setAttribute("aria-label", "Guardar guía en favoritos");
    favorite.textContent = "♡";
    article.append(open, favorite);
    open.addEventListener("click", () => openGuide(entry));
    return article;
  }

  window.initCharacterGallery = section => {
    if (!section || section.dataset.characterGalleryReady === "true") return;
    const sectionGuides = [...section.querySelectorAll('details.entry[data-entry-fragment]')]
      .filter(entry => /guía del personaje/i.test(entry.querySelector("summary .entry-title")?.textContent || ""));
    if (!sectionGuides.length) return;
    section.dataset.characterGalleryReady = "true";
    // Keep each realm together in the full gallery, preserving guide order within it.
    const realmOrder = ["chaos", "aequor", "caro", "ultra"];
    const realmRank = realm => {
      const index = realmOrder.indexOf(realm);
      return index < 0 ? realmOrder.length : index;
    };
    guideEntries = [...sectionGuides].sort((a, b) =>
      realmRank(a.dataset.realm) - realmRank(b.dataset.realm)
    );
    guideEntries.forEach(entry => {
      entry.dataset.characterGallerySource = "true";
      entry.hidden = true;
    });

    galleryRoot = document.createElement("section");
    galleryRoot.className = "character-gallery";
    galleryRoot.hidden = true;
    galleryRoot.setAttribute("aria-label", "Galería de personajes");
    galleryGrid = document.createElement("div");
    galleryGrid.className = "character-gallery__grid";
    galleryGrid.setAttribute("role", "list");
    galleryEmpty = document.createElement("p");
    galleryEmpty.className = "character-gallery__empty";
    galleryEmpty.textContent = "No hay personajes para mostrar con estos filtros.";
    galleryEmpty.hidden = true;
    galleryError = document.createElement("p");
    galleryError.className = "character-gallery__error";
    galleryError.hidden = true;
    const heading = section.querySelector(".category-heading");
    if (heading) heading.after(galleryRoot);
    else section.prepend(galleryRoot);
    galleryRoot.append(galleryGrid, galleryEmpty, galleryError);

    const loadData = typeof window.getBuilderCharacterTeams === "function"
      ? window.getBuilderCharacterTeams()
      : fetch("./sections/data/builder-character-teams.json").then(response => {
        if (!response.ok) throw new Error("No se pudo cargar la galería de personajes");
        return response.json();
      });
    // Render the guide list immediately. Builder data only enriches the portraits.
    cards = guideEntries.map(entry => makeCard(entry));
    galleryGrid.replaceChildren(...cards);
    window.updateManualView?.();
    loadData.then(records => {
      cards = guideEntries.map(entry => makeCard(entry, records[entry.dataset.index]));
      galleryGrid.replaceChildren(...cards);
      window.updateManualView?.();
    }).catch(error => {
      console.warn("No se pudieron cargar los retratos del Builder", error);
    });
  };

  window.updateCharacterGallery = state => {
    if (!galleryRoot) return 0;
    const realm = state.realm || "todos";
    const query = normalize(state.query || "").trim();
    const matchingIds = state.matchingIds instanceof Set ? state.matchingIds : null;
    const favorites = state.favoriteIds instanceof Set ? state.favoriteIds : new Set();
    const searching = Boolean(query || matchingIds);
    const showGallery = state.activeCategory === "personajes"
      ? true
      : state.activeCategory === "todos" && (searching || state.favoritesOnly);
    galleryRoot.hidden = !showGallery;
    if (!showGallery) return 0;

    let visible = 0;
    for (const card of cards) {
      const id = card.dataset.galleryIndex;
      const matchesRealm = realm === "todos" || card.dataset.realm === realm;
      const matchesSearch = matchingIds ? matchingIds.has(id) : !query || card.dataset.search.includes(query);
      const matchesFavorite = !state.favoritesOnly || favorites.has(card.querySelector(".entry-favorite")?.dataset.favoriteIndex || id);
      card.hidden = !(matchesRealm && matchesSearch && matchesFavorite);
      if (!card.hidden) visible++;
    }
    galleryEmpty.hidden = visible > 0;
    galleryError.hidden = true;
    return visible;
  };
})();
