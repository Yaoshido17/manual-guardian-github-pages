(() => {
  const normalize = value => String(value || "").toLocaleLowerCase("es").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[.:]/g, "").replace(/\s+/g, " ").trim();

  function initializeBeginnerTeams(entry, body, children) {
    const firstImage = children.findIndex(node => node.querySelector("img.manual-image"));
    if (firstImage < 0) return false;

    const gallery = document.createElement("div");
    gallery.className = "beginner-teams-gallery";
    const introNodes = children.slice(0, firstImage);
    if (introNodes.length) {
      const intro = document.createElement("div");
      intro.className = "beginner-teams-intro";
      introNodes.forEach(node => intro.append(node));
      gallery.append(intro);
    }

    const heading = document.createElement("div");
    heading.className = "beginner-teams-heading";
    heading.innerHTML = `<div><span>Formaciones</span><h3>Equipos para comenzar</h3></div><small>Galería visual</small>`;
    const cards = document.createElement("div");
    cards.className = "beginner-teams-grid";
    let teamNumber = 0;
    for (const node of children.slice(firstImage)) {
      const images = [...node.querySelectorAll("img.manual-image")];
      if (!images.length) {
        cards.append(node);
        continue;
      }
      teamNumber += 1;
      const card = document.createElement("article");
      card.className = `beginner-team-card${images.length > 1 ? " beginner-team-card--group" : " beginner-team-card--single"}`;
      const cardHeading = document.createElement("div");
      cardHeading.className = "beginner-team-card__heading";
      cardHeading.innerHTML = `<span>${String(teamNumber).padStart(2, "0")}</span><strong>Equipo inicial</strong>`;
      const media = document.createElement("div");
      media.className = "beginner-team-card__media";
      images.forEach(image => media.append(image));
      card.append(cardHeading, media);
      cards.append(card);
    }
    gallery.append(heading, cards);
    body.replaceChildren(gallery);
    return true;
  }

  function initializeSilverPrime(body, children) {
    const labels = new Set([
      "metodo de recarga",
      "pase de batalla",
      "deseos mensuales",
      "deseos para principiantes",
      "ruedas de evento",
      "paquete de capitulo",
      "paquete temporal"
    ]);
    const sections = children.map((node, index) => {
      if (!node.matches("p")) return null;
      const title = normalize(node.textContent);
      return labels.has(title) ? { node, index, title: node.textContent.trim() } : null;
    }).filter(Boolean);
    if (sections.length < 2) return false;

    const gallery = document.createElement("div");
    gallery.className = "silver-prime-gallery";
    const firstSection = sections[0].index;
    const introNodes = children.slice(0, firstSection);
    if (introNodes.length) {
      const intro = document.createElement("div");
      intro.className = "silver-prime-intro";
      introNodes.forEach(node => intro.append(node));
      gallery.append(intro);
    }

    const controls = document.createElement("div");
    controls.className = "silver-prime-toolbar";
    controls.innerHTML = `<div class="silver-prime-toolbar__heading"><span>Guía de compra</span><small>${sections.length} apartados</small></div>`;
    const nav = document.createElement("nav");
    nav.className = "silver-prime-nav";
    nav.setAttribute("aria-label", "Apartados de la guía de Silver Prime");
    const panels = [];

    sections.forEach((section, index) => {
      const end = sections[index + 1]?.index ?? children.length;
      const panelId = `silver-prime-section-${index + 1}`;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "silver-prime-filter";
      button.dataset.silverPrimeFilter = String(index + 1);
      button.setAttribute("aria-controls", panelId);
      button.setAttribute("aria-pressed", "false");
      button.textContent = section.title;
      nav.append(button);

      const panel = document.createElement("section");
      panel.className = "silver-prime-panel";
      panel.id = panelId;
      panel.setAttribute("aria-label", section.title);
      panel.hidden = true;
      const panelHeading = document.createElement("div");
      panelHeading.className = "silver-prime-panel__heading";
      panelHeading.innerHTML = `<span>Silver Prime</span><h3>${section.title}</h3>`;
      panel.append(panelHeading);

      const titleImages = [...section.node.querySelectorAll("img.manual-image")];
      if (titleImages.length) {
        const media = document.createElement("div");
        media.className = "silver-prime-panel__title-media";
        titleImages.forEach(image => media.append(image));
        panel.append(media);
      }
      children.slice(section.index + 1, end).forEach(node => panel.append(node));
      panels.push({ button, panel, index: index + 1 });
    });

    controls.append(nav);
    gallery.append(controls, ...panels.map(item => item.panel));
    body.replaceChildren(gallery);

    function selectSection(index) {
      panels.forEach(item => {
        const active = item.index === Number(index);
        item.button.setAttribute("aria-pressed", String(active));
        item.panel.hidden = !active;
      });
    }
    nav.addEventListener("click", event => {
      const button = event.target.closest("[data-silver-prime-filter]");
      if (button && nav.contains(button)) selectSection(button.dataset.silverPrimeFilter);
    });
    selectSection(1);
    return true;
  }

  window.initExtraSectionGallery = entry => {
    if (!entry || entry.dataset.extraGalleryReady === "true") return;
    const body = entry.querySelector(":scope > .entry-body");
    if (!body) return;
    const children = [...body.children].filter(node => !node.matches(".entry-close"));
    const initialized = entry.dataset.index === "23"
      ? initializeBeginnerTeams(entry, body, children)
      : entry.dataset.index === "97"
        ? initializeSilverPrime(body, children)
        : false;
    if (initialized) entry.dataset.extraGalleryReady = "true";
  };
})();
