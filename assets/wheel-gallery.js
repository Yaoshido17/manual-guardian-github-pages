(() => {
  const scriptUrl = document.currentScript?.src || new URL("./wheel-gallery.js", document.baseURI).href;
  const dataUrl = new URL("./data/manual-wheels.json?v=15", scriptUrl);
  const normalize = value => String(value || "").toLocaleLowerCase("es").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const tierOrder = { SSR: 0, SR: 1, R: 2, N: 3, Especial: 3 };
  const realmOrder = { Caos: 0, Aequor: 1, Caro: 2, Ultra: 3, "": 4 };
  const realmFilters = [
    { value: "", label: "Todas" },
    { value: "Caos", label: "Caos" },
    { value: "Aequor", label: "Aequor" },
    { value: "Caro", label: "Caro" },
    { value: "Ultra", label: "Ultra" }
  ];
  const statLabels = {
    "aliemus": "Regeneración de Aliemus",
    "amplificacion de dano": "Amplificación de daño",
    "dano critico": "Daño crítico",
    "llave de plata": "Regeneración de Llave de plata",
    "maestria de reino": "Maestría de Reino",
    "probabilidad critica": "Probabilidad crítica",
    "resistencia a la muerte": "Resistencia a la muerte",
    "sigilo negro": "Sigilo Negro"
  };
  const statOrder = ["aliemus", "maestria de reino", "dano critico", "probabilidad critica", "sigilo negro", "amplificacion de dano", "llave de plata", "resistencia a la muerte"];
  const statText = wheel => [wheel.stat || "Atributo principal", wheel.range || wheel.value].filter(Boolean).join(" · ");

  function splitWheelDescription(description) {
    const text = String(description || "").trim().replace(/^Efecto único de equipo:\s*/i, "");
    const nonStacking = /no\s+se\s+(?:acumula(?:n)?|puede(?:n)?\s+acumular)|no\s+pueden\s+acumularse/i.exec(text);
    if (!nonStacking) return { effect: "", information: text };

    const afterMarker = nonStacking.index + nonStacking[0].length;
    const sentenceEnd = /[.!?]["'’”\)\]]*(?=\s|$)/.exec(text.slice(afterMarker));
    const paragraphEnd = text.indexOf("\n", afterMarker);
    const effectEnd = sentenceEnd
      ? afterMarker + sentenceEnd.index + sentenceEnd[0].length
      : paragraphEnd >= 0 ? paragraphEnd : text.length;
    return {
      effect: text.slice(0, effectEnd).trim(),
      information: text.slice(effectEnd).replace(/^[\s.;:]+/, "").trim()
    };
  }

  window.initWheelGallery = async root => {
    if (!root || root.dataset.galleryReady === "true" || root.dataset.galleryLoading === "true") return;
    root.dataset.galleryLoading = "true";
    try {
      const response = await fetch(dataUrl);
      if (!response.ok) throw new Error("HTTP " + response.status);
      const data = await response.json();
      const wheels = data.wheels || [];
      root.innerHTML = '<p class="wheel-gallery__intro">Consulta las ruedas del Constructor de equipos del Manual del Guardián II. Filtra por reino o atributo y abre una tarjeta para ver la información y, cuando exista, el efecto único.</p>' +
        '<div class="wheel-gallery__realms" role="group" aria-label="Filtrar ruedas por reino" data-wheel-realms></div>' +
        '<div class="wheel-gallery__stats"><span class="wheel-gallery__stats-label">Filtrar por estadística</span><div class="wheel-gallery__stat-filters" role="group" aria-label="Filtrar ruedas por estadística principal" data-wheel-stats></div></div>' +
        '<div class="wheel-gallery__toolbar"><label class="wheel-gallery__control">Buscar rueda<input type="search" data-wheel-search placeholder="Escribe un nombre o atributo…" autocomplete="off"></label>' +
        '<label class="wheel-gallery__control">Rareza<select data-wheel-tier><option value="">Todas</option></select></label></div>' +
        '<p class="wheel-gallery__count" data-wheel-count role="status" aria-live="polite"></p><div class="wheel-gallery__grid" data-wheel-grid></div>' +
        '<p class="wheel-gallery__no-results" data-wheel-empty hidden>No hay ruedas con esos filtros.</p>' +
        '<dialog class="wheel-gallery__dialog" aria-labelledby="wheel-dialog-title"><div class="wheel-gallery__dialog-head"><button class="wheel-gallery__close" type="button" data-wheel-close aria-label="Cerrar ventana">×</button></div>' +
        '<div class="wheel-gallery__dialog-content"><div class="wheel-gallery__dialog-art"><img data-wheel-dialog-image alt=""><span class="wheel-gallery__placeholder" data-wheel-dialog-placeholder hidden>Imagen no disponible en la guía</span></div>' +
        '<div class="wheel-gallery__dialog-copy"><span class="wheel-gallery__tier" data-wheel-dialog-tier></span><h2 id="wheel-dialog-title" data-wheel-dialog-title></h2><p class="wheel-gallery__dialog-type" data-wheel-dialog-type></p>' +
        '<section class="wheel-gallery__detail-block wheel-gallery__detail-block--unique" data-wheel-unique hidden><h3>Efecto único</h3><p data-wheel-unique-text></p></section>' +
        '<section class="wheel-gallery__detail-block" data-wheel-info hidden><h3>Información</h3><p data-wheel-info-text></p></section>' +
        '<section class="wheel-gallery__related" data-wheel-related hidden><h3>Despertados asociados</h3><div class="wheel-gallery__related-grid" data-wheel-cards></div></section></div></div></dialog>';

      const tierFilter = root.querySelector("[data-wheel-tier]");
      [...new Set(wheels.map(wheel => wheel.tier))].sort((a, b) => (tierOrder[a] ?? 99) - (tierOrder[b] ?? 99)).forEach(tier => {
        const option = document.createElement("option");
        option.value = tier;
        option.textContent = tier;
        tierFilter.append(option);
      });
      const grid = root.querySelector("[data-wheel-grid]");
      const search = root.querySelector("[data-wheel-search]");
      const count = root.querySelector("[data-wheel-count]");
      const empty = root.querySelector("[data-wheel-empty]");
      const dialog = root.querySelector("dialog");
      const modalImage = root.querySelector("[data-wheel-dialog-image]");
      const modalPlaceholder = root.querySelector("[data-wheel-dialog-placeholder]");
      const uniqueSection = root.querySelector("[data-wheel-unique]");
      const uniqueText = root.querySelector("[data-wheel-unique-text]");
      const infoSection = root.querySelector("[data-wheel-info]");
      const infoText = root.querySelector("[data-wheel-info-text]");
      const related = root.querySelector("[data-wheel-related]");
      const relatedGrid = root.querySelector("[data-wheel-cards]");
      const realmButtons = new Map();
      const statButtons = new Map();
      let activeStat = "";

      const realmCounts = wheels.reduce((totals, wheel) => {
        const realm = wheel.realm || "";
        totals[realm] = (totals[realm] || 0) + 1;
        return totals;
      }, {});
      const realmContainer = root.querySelector("[data-wheel-realms]");
      realmFilters.forEach(filter => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "wheel-gallery__realm";
        button.dataset.wheelRealm = filter.value;
        button.setAttribute("aria-pressed", filter.value === "" ? "true" : "false");
        button.innerHTML = '<span></span><span class="wheel-gallery__realm-count"></span>';
        button.querySelector("span").textContent = filter.label;
        button.querySelector(".wheel-gallery__realm-count").textContent = String(filter.value ? realmCounts[filter.value] || 0 : wheels.length);
        realmButtons.set(filter.value, button);
        realmContainer.append(button);
      });

      const statCounts = wheels.reduce((totals, wheel) => {
        const stat = normalize(wheel.stat);
        if (stat) totals[stat] = (totals[stat] || 0) + 1;
        return totals;
      }, {});
      const statContainer = root.querySelector("[data-wheel-stats]");
      const availableStats = [...new Set(wheels.map(wheel => normalize(wheel.stat)).filter(Boolean))]
        .sort((a, b) => (statOrder.indexOf(a) < 0 ? 99 : statOrder.indexOf(a)) - (statOrder.indexOf(b) < 0 ? 99 : statOrder.indexOf(b)) || a.localeCompare(b, "es"));
      [{ value: "", label: "Todas" }, ...availableStats.map(value => ({ value, label: statLabels[value] || value }))].forEach(filter => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "wheel-gallery__stat-filter";
        button.dataset.wheelStatFilter = filter.value;
        button.setAttribute("aria-pressed", filter.value === "" ? "true" : "false");
        if (filter.value) {
          const symbol = window.createStatSymbol?.(filter.value);
          if (symbol) button.append(symbol);
        }
        const label = document.createElement("span");
        label.textContent = filter.label;
        const countLabel = document.createElement("span");
        countLabel.className = "wheel-gallery__stat-count";
        countLabel.textContent = String(filter.value ? statCounts[filter.value] || 0 : wheels.length);
        button.append(label, countLabel);
        statButtons.set(filter.value, button);
        statContainer.append(button);
      });

      const cards = wheels.map((wheel, index) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "wheel-gallery__card";
        button.dataset.wheelIndex = String(index);
        button.dataset.wheelId = String(wheel.id);
        button.dataset.realm = wheel.realm || "";
        button.dataset.stat = normalize(wheel.stat);
        button.setAttribute("aria-haspopup", "dialog");
        button.setAttribute("aria-label", "Ver " + wheel.name + ", atributo " + statText(wheel) + ", rareza " + wheel.tier);
        button.dataset.search = normalize([wheel.name, wheel.originalName, wheel.realm, wheel.type, wheel.tier, wheel.stat, wheel.range, wheel.value, wheel.description].join(" "));
        button.dataset.tier = wheel.tier;
        const art = document.createElement("span");
        art.className = "wheel-gallery__art";
        if (wheel.image) {
          const image = document.createElement("img");
          image.src = wheel.image;
          image.alt = "Imagen de " + wheel.name;
          image.loading = "lazy";
          image.decoding = "async";
          art.append(image);
        } else {
          const placeholder = document.createElement("span");
          placeholder.className = "wheel-gallery__placeholder";
          placeholder.textContent = "Imagen no disponible en la guía";
          art.append(placeholder);
        }
        const name = document.createElement("span");
        name.className = "wheel-gallery__name";
        name.textContent = wheel.name;
        const meta = document.createElement("span");
        meta.className = "wheel-gallery__meta";
        const statBlock = document.createElement("span");
        statBlock.className = "wheel-gallery__stat-block";
        const statLine = document.createElement("span");
        statLine.className = "wheel-gallery__stat-line";
        const statSymbol = window.createStatSymbol?.(wheel.stat);
        if (statSymbol) statLine.append(statSymbol);
        const stat = document.createElement("span");
        stat.className = "wheel-gallery__stat";
        stat.textContent = wheel.stat || "Atributo no disponible";
        statLine.append(stat);
        statBlock.append(statLine);
        if (wheel.range || wheel.value) {
          const range = document.createElement("span");
          range.className = "wheel-gallery__range";
          range.textContent = wheel.range || wheel.value;
          statBlock.append(range);
        }
        const badge = document.createElement("span");
        badge.className = "wheel-gallery__tier";
        badge.textContent = wheel.tier;
        meta.append(statBlock, badge);
        button.append(art, name, meta);
        return button;
      });

      function update() {
        const query = normalize(search.value.trim());
        const activeRealm = realmContainer.querySelector('[aria-pressed="true"]')?.dataset.wheelRealm || "";
        const visible = cards.filter(card => (!query || card.dataset.search.includes(query)) && (!tierFilter.value || card.dataset.tier === tierFilter.value) && (!activeRealm || card.dataset.realm === activeRealm) && (!activeStat || card.dataset.stat === activeStat));
        visible.sort((a, b) => {
          const wheelA = wheels[Number(a.dataset.wheelIndex)];
          const wheelB = wheels[Number(b.dataset.wheelIndex)];
          return (realmOrder[wheelA.realm || ""] ?? 4) - (realmOrder[wheelB.realm || ""] ?? 4) || wheelA.id - wheelB.id;
        });
        grid.replaceChildren(...visible);
        count.textContent = "Mostrando " + visible.length + " de " + wheels.length + " ruedas";
        empty.hidden = visible.length > 0;
      }

      function openWheel(wheel) {
        root.querySelector("[data-wheel-dialog-title]").textContent = wheel.name;
        root.querySelector("[data-wheel-dialog-tier]").textContent = wheel.tier;
        const dialogType = root.querySelector("[data-wheel-dialog-type]");
        dialogType.replaceChildren();
        const statSymbol = window.createStatSymbol?.(wheel.stat);
        const statLabel = document.createElement("span");
        statLabel.textContent = statText(wheel);
        if (statSymbol) dialogType.append(statSymbol);
        dialogType.append(statLabel);

        const { effect, information } = splitWheelDescription(wheel.description);
        uniqueText.textContent = effect;
        uniqueSection.hidden = !effect;
        infoText.textContent = information;
        infoSection.hidden = !information;

        const cardImages = Array.isArray(wheel.cardImages) ? wheel.cardImages : [];
        relatedGrid.replaceChildren(...cardImages.map((src, index) => {
          const frame = document.createElement("figure");
          frame.className = "wheel-gallery__related-card";
          const image = document.createElement("img");
          image.src = src;
          image.alt = "Imagen de carta " + (index + 1) + " de " + wheel.name;
          image.loading = "lazy";
          image.decoding = "async";
          frame.append(image);
          return frame;
        }));
        related.hidden = cardImages.length === 0;
        modalImage.hidden = !wheel.image;
        modalPlaceholder.hidden = Boolean(wheel.image);
        if (wheel.image) {
          modalImage.src = wheel.image;
          modalImage.alt = "Imagen de " + wheel.name;
        } else {
          modalImage.removeAttribute("src");
          modalImage.alt = "";
        }
        if (typeof dialog.showModal === "function") dialog.showModal();
        else dialog.setAttribute("open", "");
      }

      root.addEventListener("click", event => {
        const card = event.target.closest("[data-wheel-index]");
        if (card) openWheel(wheels[Number(card.dataset.wheelIndex)]);
        if (event.target.closest("[data-wheel-close]")) dialog.close();
        const realmButton = event.target.closest("[data-wheel-realm]");
        if (realmButton) {
          realmButtons.forEach(button => button.setAttribute("aria-pressed", button === realmButton ? "true" : "false"));
          update();
        }
        const statButton = event.target.closest("[data-wheel-stat-filter]");
        if (statButton) {
          activeStat = statButton.dataset.wheelStatFilter;
          statButtons.forEach((button, stat) => button.setAttribute("aria-pressed", stat === activeStat ? "true" : "false"));
          update();
        }
      });
      dialog.addEventListener("click", event => {
        if (event.target === dialog) dialog.close();
      });
      search.addEventListener("input", update);
      tierFilter.addEventListener("change", update);
      update();
      root.dataset.galleryReady = "true";
    } catch (error) {
      console.error("No se pudo cargar la galería de ruedas", error);
      root.innerHTML = '<p class="wheel-gallery__error" role="alert">No se pudo cargar la galería de ruedas. Comprueba la conexión e inténtalo de nuevo.</p><button type="button" data-wheel-retry>Reintentar</button>';
      root.querySelector("[data-wheel-retry]")?.addEventListener("click", () => {
        delete root.dataset.galleryLoading;
        window.initWheelGallery(root);
      }, { once: true });
    } finally {
      delete root.dataset.galleryLoading;
    }
  };
})();
