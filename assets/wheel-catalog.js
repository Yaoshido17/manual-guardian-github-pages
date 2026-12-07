(() => {
  const scriptUrl = document.currentScript?.src || new URL("./wheel-catalog.js", document.baseURI).href;
  const dataUrl = new URL("./data/skeydb-wheels.json", scriptUrl);
  const normalize = value => String(value || "").toLocaleLowerCase("es").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const rarityOrder = { SSR: 0, SR: 1, R: 2, N: 3 };

  function addOptions(select, options) {
    options.forEach(([value, label]) => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = label;
      select.append(option);
    });
  }

  function makeCard(wheel) {
    const card = document.createElement("article");
    card.className = "wheel-catalog__card";
    card.dataset.realm = wheel.realmKey;
    card.dataset.rarity = wheel.rarity;
    card.dataset.stat = wheel.mainstatKey;
    card.dataset.availability = wheel.availabilityKey;
    card.dataset.search = normalize([wheel.name, wheel.owner, wheel.realm, wheel.rarity, wheel.mainstat, wheel.availability, ...(wheel.tags || [])].join(" "));

    const art = document.createElement("div");
    art.className = "wheel-catalog__art";
    const image = document.createElement("img");
    image.src = wheel.imageUrl;
    image.alt = "Rueda " + wheel.name;
    image.loading = "lazy";
    image.decoding = "async";
    image.referrerPolicy = "no-referrer";
    const fallback = document.createElement("span");
    fallback.className = "wheel-catalog__art-fallback";
    fallback.textContent = wheel.name;
    image.addEventListener("error", () => {
      image.hidden = true;
      fallback.style.display = "block";
    }, { once: true });
    art.append(image, fallback);

    const details = document.createElement("div");
    details.className = "wheel-catalog__details";
    const title = document.createElement("h3");
    title.className = "wheel-catalog__title";
    title.textContent = wheel.name;
    const badges = document.createElement("div");
    badges.className = "wheel-catalog__badges";
    [[wheel.rarity, "wheel-catalog__badge--rarity"], [wheel.realm, ""]].forEach(([label, modifier]) => {
      const badge = document.createElement("span");
      badge.className = ("wheel-catalog__badge " + modifier).trim();
      badge.textContent = label;
      badges.append(badge);
    });
    const owner = document.createElement("p");
    owner.className = "wheel-catalog__fact";
    owner.innerHTML = "<strong>Portador:</strong> ";
    owner.append(document.createTextNode(wheel.owner));
    const stat = document.createElement("p");
    stat.className = "wheel-catalog__fact";
    stat.innerHTML = "<strong>Estadística:</strong> ";
    stat.append(document.createTextNode(wheel.mainstat));
    const availability = document.createElement("p");
    availability.className = "wheel-catalog__fact";
    availability.innerHTML = "<strong>Obtención:</strong> ";
    availability.append(document.createTextNode(wheel.availability));
    const source = document.createElement("a");
    source.className = "wheel-catalog__source";
    source.href = wheel.sourceUrl;
    source.target = "_blank";
    source.rel = "noopener noreferrer";
    source.textContent = "Ver ficha y efecto ↗";
    details.append(title, badges, owner, stat, availability, source);
    card.append(art, details);
    return card;
  }

  window.initSkeydbWheelCatalog = async root => {
    if (!root || root.dataset.catalogReady === "true" || root.dataset.catalogLoading === "true") return;
    root.dataset.catalogLoading = "true";
    try {
      const response = await fetch(dataUrl);
      if (!response.ok) throw new Error("HTTP " + response.status);
      const catalog = await response.json();
      const wheels = catalog.wheels || [];
      root.innerHTML = '<p class="wheel-catalog__intro">Explora las ' + wheels.length + ' ruedas del catálogo. Filtra por reino, rareza, estadística u obtención; abre la ficha para consultar su efecto completo.</p>' +
        '<div class="wheel-catalog__toolbar" role="group" aria-label="Filtros del catálogo de ruedas">' +
        '<label class="wheel-catalog__control">Buscar rueda o portador<input type="search" data-wheel-search placeholder="Ej.: Thais, crítico…" autocomplete="off"></label>' +
        '<label class="wheel-catalog__control">Reino<select data-wheel-filter="realm"></select></label>' +
        '<label class="wheel-catalog__control">Rareza<select data-wheel-filter="rarity"></select></label>' +
        '<label class="wheel-catalog__control">Estadística<select data-wheel-filter="stat"></select></label>' +
        '<label class="wheel-catalog__control">Obtención<select data-wheel-filter="availability"></select></label></div>' +
        '<div class="wheel-catalog__summary"><span data-wheel-count role="status"></span><label class="wheel-catalog__control">Ordenar<select data-wheel-sort><option value="rarity">Rareza</option><option value="name">Nombre A–Z</option></select></label></div>' +
        '<div class="wheel-catalog__grid" data-wheel-grid></div><p class="wheel-catalog__empty" data-wheel-empty hidden>No hay ruedas que coincidan con esos filtros.</p>' +
        '<p class="wheel-catalog__credit">Catálogo y datos: <a href="https://skeydb.com/database/wheels" target="_blank" rel="noopener noreferrer">SKeyDB</a> · <a href="https://github.com/dansa/SKeyDB/blob/main/DATA-LICENSE.md" target="_blank" rel="noopener noreferrer">CC BY-NC-SA 4.0</a>. Las imágenes se cargan desde su repositorio; consulta su <a href="https://github.com/dansa/SKeyDB/blob/main/ASSET-NOTICE.md" target="_blank" rel="noopener noreferrer">aviso sobre arte del juego</a>.</p>';

      const realm = root.querySelector('[data-wheel-filter="realm"]');
      const rarity = root.querySelector('[data-wheel-filter="rarity"]');
      const stat = root.querySelector('[data-wheel-filter="stat"]');
      const availability = root.querySelector('[data-wheel-filter="availability"]');
      addOptions(realm, [["", "Todos los reinos"], ["AEQUOR", "Aequor"], ["CARO", "Caro"], ["CHAOS", "Caos"], ["ULTRA", "Ultra"], ["NEUTRAL", "Neutral"]]);
      addOptions(rarity, [["", "Todas las rarezas"], ["SSR", "SSR"], ["SR", "SR"], ["R", "R"], ["N", "N"]]);
      addOptions(stat, [["", "Todas las estadísticas"], ...[...new Map(wheels.map(item => [item.mainstatKey, item.mainstat])).entries()].sort((a, b) => a[1].localeCompare(b[1], "es"))]);
      addOptions(availability, [["", "Todas las obtenciones"], ...[...new Map(wheels.map(item => [item.availabilityKey, item.availability])).entries()].sort((a, b) => a[1].localeCompare(b[1], "es"))]);

      const grid = root.querySelector("[data-wheel-grid]");
      const cards = wheels.map(makeCard);
      const search = root.querySelector("[data-wheel-search]");
      const sort = root.querySelector("[data-wheel-sort]");
      const count = root.querySelector("[data-wheel-count]");
      const empty = root.querySelector("[data-wheel-empty]");
      function update() {
        const query = normalize(search.value.trim());
        const visible = cards.filter(card => (!query || card.dataset.search.includes(query)) && (!realm.value || card.dataset.realm === realm.value) && (!rarity.value || card.dataset.rarity === rarity.value) && (!stat.value || card.dataset.stat === stat.value) && (!availability.value || card.dataset.availability === availability.value));
        visible.sort((a, b) => sort.value === "name"
          ? a.querySelector(".wheel-catalog__title").textContent.localeCompare(b.querySelector(".wheel-catalog__title").textContent, "es")
          : (rarityOrder[a.dataset.rarity] ?? 9) - (rarityOrder[b.dataset.rarity] ?? 9) || a.querySelector(".wheel-catalog__title").textContent.localeCompare(b.querySelector(".wheel-catalog__title").textContent, "es"));
        grid.replaceChildren(...visible);
        count.textContent = "Mostrando " + visible.length + " de " + wheels.length + " ruedas";
        empty.hidden = visible.length > 0;
      }
      [search, realm, rarity, stat, availability, sort].forEach(control => control.addEventListener("input", update));
      update();
      root.dataset.catalogReady = "true";
    } catch (error) {
      console.error("No se pudo cargar el catálogo de ruedas de SKeyDB", error);
      root.innerHTML = '<p class="wheel-catalog__error" role="alert">No se pudo cargar el catálogo de ruedas. Comprueba tu conexión e inténtalo de nuevo.</p><button type="button" data-wheel-retry>Reintentar</button>';
      root.querySelector("[data-wheel-retry]")?.addEventListener("click", () => {
        delete root.dataset.catalogLoading;
        window.initSkeydbWheelCatalog(root);
      }, { once: true });
    } finally {
      delete root.dataset.catalogLoading;
    }
  };
})();
