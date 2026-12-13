(() => {
  const scriptUrl = document.currentScript?.src || new URL("./pact-gallery.js", document.baseURI).href;
  const dataUrl = new URL("./data/manual-pacts.json?v=2", scriptUrl);
  const normalize = value => String(value || "").toLocaleLowerCase("es").normalize("NFD").replace(/[\u0300-\u036f]/g, "");

  window.initPactGallery = async root => {
    if (!root || root.dataset.galleryReady === "true" || root.dataset.galleryLoading === "true") return;
    root.dataset.galleryLoading = "true";
    try {
      const response = await fetch(dataUrl);
      if (!response.ok) throw new Error("HTTP " + response.status);
      const data = await response.json();
      const pacts = data.pacts || [];
      root.innerHTML = '<p class="pact-gallery__intro">Los pactos combinan estadísticas y efectos de 3 y 6 piezas para complementar a cada Despertador. Selecciona uno para consultar sus bonificaciones y dónde se obtiene.</p>' +
        '<label class="pact-gallery__search">Buscar pacto<input type="search" data-pact-search placeholder="Escribe el nombre o una bonificación…" autocomplete="off"></label>' +
        '<p class="pact-gallery__count" data-pact-count role="status"></p><div class="pact-gallery__grid" data-pact-grid></div>' +
        '<p class="pact-gallery__empty" data-pact-empty hidden>No hay pactos que coincidan con la búsqueda.</p>' +
        '<dialog class="pact-gallery__dialog" aria-labelledby="pact-dialog-title"><div class="pact-gallery__dialog-head"><button class="pact-gallery__close" type="button" data-pact-close aria-label="Cerrar ventana">×</button></div>' +
        '<div class="pact-gallery__dialog-content"><div class="pact-gallery__dialog-art"><img data-pact-dialog-image alt=""></div>' +
        '<div class="pact-gallery__dialog-copy"><h2 id="pact-dialog-title" data-pact-dialog-title></h2>' +
        '<section class="pact-gallery__bonus"><h3><span data-pact-three-icon></span>Conjunto de 3 piezas</h3><p data-pact-three></p></section>' +
        '<section class="pact-gallery__bonus"><h3>Conjunto de 6 piezas</h3><p data-pact-six></p></section>' +
        '<p class="pact-gallery__note" data-pact-note hidden></p>' +
        '<p class="pact-gallery__source"><strong>Lugar de obtención</strong><span data-pact-source></span></p></div></div></dialog>';

      const grid = root.querySelector("[data-pact-grid]");
      const search = root.querySelector("[data-pact-search]");
      const count = root.querySelector("[data-pact-count]");
      const empty = root.querySelector("[data-pact-empty]");
      const dialog = root.querySelector("dialog");
      const cards = pacts.map((pact, index) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "pact-gallery__card";
        button.dataset.pactIndex = String(index);
        button.dataset.search = normalize([pact.name, pact.threePiece, pact.sixPiece, pact.note, pact.source].join(" "));
        button.setAttribute("aria-haspopup", "dialog");
        button.setAttribute("aria-label", "Ver pacto: " + pact.name);
        const art = document.createElement("span");
        art.className = "pact-gallery__art";
        const image = document.createElement("img");
        image.src = pact.image;
        image.alt = "Ilustración de " + pact.name;
        image.loading = "lazy";
        image.decoding = "async";
        art.append(image);
        const name = document.createElement("span");
        name.className = "pact-gallery__name";
        name.textContent = pact.name;
        const bonus = document.createElement("span");
        bonus.className = "pact-gallery__teaser";
        const statSymbol = window.createStatSymbol?.(pact.threePiece);
        const bonusText = document.createElement("span");
        bonusText.className = "pact-gallery__teaser-text";
        bonusText.textContent = pact.threePiece;
        if (statSymbol) bonus.append(statSymbol);
        bonus.append(bonusText);
        button.append(art, name, bonus);
        return button;
      });

      function openPact(pact) {
        root.querySelector("[data-pact-dialog-title]").textContent = pact.name;
        const image = root.querySelector("[data-pact-dialog-image]");
        image.src = pact.image;
        image.alt = "Ilustración de " + pact.name;
        const threePieceIcon = root.querySelector("[data-pact-three-icon]");
        threePieceIcon.replaceChildren();
        const statSymbol = window.createStatSymbol?.(pact.threePiece);
        if (statSymbol) threePieceIcon.append(statSymbol);
        root.querySelector("[data-pact-three]").textContent = pact.threePiece;
        root.querySelector("[data-pact-six]").textContent = pact.sixPiece;
        const note = root.querySelector("[data-pact-note]");
        note.textContent = pact.note || "";
        note.hidden = !pact.note;
        root.querySelector("[data-pact-source]").textContent = pact.source;
        if (typeof dialog.showModal === "function") dialog.showModal();
        else dialog.setAttribute("open", "");
      }

      function update() {
        const query = normalize(search.value.trim());
        const visible = cards.filter(card => !query || card.dataset.search.includes(query));
        grid.replaceChildren(...visible);
        count.textContent = `Mostrando ${visible.length} de ${pacts.length} pactos`;
        empty.hidden = visible.length > 0;
      }

      grid.replaceChildren(...cards);
      grid.addEventListener("click", event => {
        const card = event.target.closest("[data-pact-index]");
        if (card) openPact(pacts[Number(card.dataset.pactIndex)]);
      });
      root.addEventListener("click", event => {
        if (event.target.closest("[data-pact-close]")) dialog.close();
      });
      dialog.addEventListener("click", event => {
        if (event.target === dialog) dialog.close();
      });
      search.addEventListener("input", update);
      update();
      root.dataset.galleryReady = "true";
    } catch (error) {
      console.error("No se pudo cargar la galería de pactos", error);
      root.innerHTML = '<p class="pact-gallery__error" role="alert">No se pudo cargar la galería de pactos. Comprueba la conexión e inténtalo de nuevo.</p><button type="button" data-pact-retry>Reintentar</button>';
      root.querySelector("[data-pact-retry]")?.addEventListener("click", () => {
        delete root.dataset.galleryLoading;
        window.initPactGallery(root);
      }, { once: true });
    } finally {
      delete root.dataset.galleryLoading;
    }
  };
})();
