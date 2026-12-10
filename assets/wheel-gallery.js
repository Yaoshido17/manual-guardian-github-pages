(() => {
  const scriptUrl = document.currentScript?.src || new URL("./wheel-gallery.js", document.baseURI).href;
  const dataUrl = new URL("./data/manual-wheels.json?v=12", scriptUrl);
  const normalize = value => String(value || "").toLocaleLowerCase("es").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const tierOrder = { SSR: 0, SR: 1, R: 2, Especial: 3 };

  window.initWheelGallery = async root => {
    if (!root || root.dataset.galleryReady === "true" || root.dataset.galleryLoading === "true") return;
    root.dataset.galleryLoading = "true";
    try {
      const response = await fetch(dataUrl);
      if (!response.ok) throw new Error("HTTP " + response.status);
      const data = await response.json();
      const wheels = data.wheels || [];
      root.innerHTML = '<p class="wheel-gallery__intro">Explora las ruedas disponibles en el Constructor de equipos del Manual del Guardián II. Selecciona una para consultar su clasificación, efecto y, cuando esté disponible, su atributo principal.</p>' +
        '<div class="wheel-gallery__toolbar"><label class="wheel-gallery__control">Buscar rueda<input type="search" data-wheel-search placeholder="Escribe un nombre…" autocomplete="off"></label>' +
        '<label class="wheel-gallery__control">Clasificación<select data-wheel-tier><option value="">Todas</option></select></label></div>' +
        '<p class="wheel-gallery__count" data-wheel-count role="status"></p><div class="wheel-gallery__grid" data-wheel-grid></div>' +
        '<p class="wheel-gallery__no-results" data-wheel-empty hidden>No hay ruedas con esos filtros.</p>' +
        '<dialog class="wheel-gallery__dialog" aria-labelledby="wheel-dialog-title" aria-describedby="wheel-dialog-description"><div class="wheel-gallery__dialog-head"><button class="wheel-gallery__close" type="button" data-wheel-close aria-label="Cerrar ventana">×</button></div>' +
        '<div class="wheel-gallery__dialog-content"><div class="wheel-gallery__dialog-art"><img data-wheel-dialog-image alt=""><span class="wheel-gallery__placeholder" data-wheel-dialog-placeholder hidden>Imagen no disponible en la guía</span></div>' +
        '<div class="wheel-gallery__dialog-copy"><span class="wheel-gallery__tier" data-wheel-dialog-tier></span><h2 id="wheel-dialog-title" data-wheel-dialog-title></h2><p class="wheel-gallery__dialog-type" data-wheel-dialog-type></p><p class="wheel-gallery__dialog-description" id="wheel-dialog-description" data-wheel-dialog-description></p><section class="wheel-gallery__related" data-wheel-related hidden><h3>Despertados asociados</h3><div class="wheel-gallery__related-grid" data-wheel-cards></div></section></div></div></dialog>';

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
      const related = root.querySelector("[data-wheel-related]");
      const relatedGrid = root.querySelector("[data-wheel-cards]");
      const cards = wheels.map((wheel, index) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "wheel-gallery__card";
        button.dataset.wheelIndex = String(index);
        button.setAttribute("aria-haspopup", "dialog");
        button.setAttribute("aria-label", "Ver " + wheel.name + ", clasificación " + wheel.tier);
        button.dataset.search = normalize([wheel.name, wheel.originalName, wheel.type, wheel.tier, wheel.stat, wheel.range, wheel.description].join(" "));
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
        const type = document.createElement("span");
        type.textContent = wheel.stat ? wheel.stat + (wheel.range ? " · " + wheel.range : "") : (wheel.originalName || "Rueda del Constructor");
        const badge = document.createElement("span");
        badge.className = "wheel-gallery__tier";
        badge.textContent = wheel.tier;
        meta.append(type, badge);
        button.append(art, name, meta);
        return button;
      });
      grid.replaceChildren(...cards);

      function update() {
        const query = normalize(search.value.trim());
        const visible = cards.filter(card => (!query || card.dataset.search.includes(query)) && (!tierFilter.value || card.dataset.tier === tierFilter.value));
        visible.sort((a, b) => (tierOrder[a.dataset.tier] ?? 99) - (tierOrder[b.dataset.tier] ?? 99) || a.querySelector(".wheel-gallery__name").textContent.localeCompare(b.querySelector(".wheel-gallery__name").textContent, "es"));
        grid.replaceChildren(...visible);
        count.textContent = "Mostrando " + visible.length + " de " + wheels.length + " ruedas";
        empty.hidden = visible.length > 0;
      }
      function openWheel(wheel) {
        root.querySelector("[data-wheel-dialog-title]").textContent = wheel.name;
        root.querySelector("[data-wheel-dialog-tier]").textContent = wheel.tier;
        root.querySelector("[data-wheel-dialog-type]").textContent = wheel.stat ? wheel.stat + (wheel.range ? " · " + wheel.range : "") : (wheel.originalName || "Rueda del Constructor");
        root.querySelector("[data-wheel-dialog-description]").textContent = wheel.description;
        const cardImages = Array.isArray(wheel.cardImages) ? wheel.cardImages : [];
        relatedGrid.replaceChildren(...cardImages.map((src, index) => {
          const frame = document.createElement("figure");
          frame.className = "wheel-gallery__related-card";
          const image = document.createElement("img");
          image.src = src;
          image.alt = "Imagen de carta " + (index + 1) + " de " + wheel.name;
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
        if (event.target === dialog) dialog.close();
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
