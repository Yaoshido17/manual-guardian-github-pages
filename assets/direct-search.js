(() => {
  const input = document.querySelector("#search");
  const area = document.querySelector(".search-area");
  const results = document.querySelector("#direct-search-results");
  const manual = document.querySelector(".manual");
  if (!input || !area || !results || !manual) return;

  const normalize = value => String(value || "").toLocaleLowerCase("es").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const searchableText = row => [row.text, row.searchAliases].flat().filter(Boolean).join(" ");
  const categoryNames = {
    personajes: "Personajes",
    ruedas: "Ruedas",
    mecanicas: "Pactos y mecánicas",
    modos: "Modos de juego",
    extra: "Información extra"
  };
  let indexPromise = null;
  let renderTimer = 0;
  let requestNumber = 0;

  function getIndex() {
    if (!indexPromise) {
      indexPromise = window.getManualSearchIndex().catch(error => {
        indexPromise = null;
        throw error;
      });
    }
    return indexPromise;
  }

  function isPersonalGuide(row) {
    return /guía del personaje/i.test(row.title || "");
  }

  function guideName(row) {
    return String(row.title || "").replace(/\s*[·-]\s*guía del personaje\s*$/i, "").trim();
  }

  function truncate(value, limit = 190) {
    const clean = String(value || "").replace(/\s+/g, " ").trim();
    return clean.length > limit ? `${clean.slice(0, limit).trimEnd()}…` : clean;
  }

  function excerptFor(row, query) {
    const text = String(row.text || "").replace(/\s+/g, " ").trim();
    const normalized = normalize(text);
    const terms = normalize(query).split(/\s+/).filter(Boolean);
    const positions = terms.map(term => normalized.indexOf(term)).filter(position => position >= 0);
    if (!positions.length) return truncate(text);
    const position = Math.min(...positions);
    const start = Math.max(0, position - 64);
    return `${start ? "…" : ""}${truncate(text.slice(start, position + 190), 250)}`;
  }

  function guideFacts(row) {
    const text = String(row.text || "").replace(/\s+/g, " ");
    const facts = [];
    const skillHeading = text.search(/Habilidades prioritarias\s*:/i);
    if (skillHeading >= 0) {
      const start = skillHeading + text.slice(skillHeading).match(/^Habilidades prioritarias\s*:/i)[0].length;
      const laterHeadings = [text.indexOf("Armado", start), text.indexOf("Ruedas", start)].filter(position => position >= 0);
      const end = laterHeadings.length ? Math.min(...laterHeadings) : Math.min(text.length, start + 240);
      const skills = truncate(text.slice(start, Math.min(end, start + 240)), 150);
      if (skills) facts.push({ label: "Habilidades prioritarias", value: skills });
    }

    const teamLabels = [...text.matchAll(/\b(?:Equipo\s+(?:Crítico|Amplificación|Veneno|DPS|Soporte|[1-9])|Armado\s+(?:Crítico|Amplificación|SSR doble|Veneno))\b/gi)]
      .map(match => match[0])
      .filter((label, index, all) => all.findIndex(item => normalize(item) === normalize(label)) === index)
      .slice(0, 4);
    if (teamLabels.length) facts.push({ label: "Apartados de equipo", value: teamLabels.join(" · ") });

    const passiveHeading = text.search(/¿Cuál es su pasiva[^?]*\?/i);
    if (passiveHeading >= 0) {
      let answerStart = text.indexOf("?", passiveHeading) + 1;
      while (text.slice(answerStart).trimStart().startsWith("¿")) {
        const nextMark = text.indexOf("?", answerStart);
        if (nextMark < 0) break;
        answerStart = nextMark + 1;
      }
      const nextQuestion = text.indexOf("¿", answerStart);
      const answer = truncate(text.slice(answerStart, nextQuestion >= 0 ? nextQuestion : answerStart + 110), 100);
      if (answer) facts.push({ label: "Pasiva", value: answer });
    }
    return facts;
  }

  function addText(parent, tag, className, value) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    element.textContent = value;
    parent.append(element);
    return element;
  }

  function addAction(parent, row, target, label, query) {
    const button = addText(parent, "button", "direct-search-action", label);
    button.type = "button";
    button.dataset.searchId = String(row.id);
    button.dataset.searchCategory = row.category || "";
    button.dataset.searchTarget = target;
    button.dataset.searchQuery = query;
    return button;
  }

  function rowScore(row, query, terms) {
    const title = normalize(row.title);
    const name = normalize(guideName(row));
    const text = normalize(searchableText(row));
    let score = 0;
    if (title === normalize(query)) score += 160;
    if (terms.every(term => title.includes(term))) score += 105;
    else if (terms.some(term => title.includes(term))) score += 55;
    if (isPersonalGuide(row) && terms.some(term => name.includes(term))) score += 45;
    score += terms.reduce((sum, term) => sum + Math.min(8, (text.split(term).length - 1)), 0);
    return score;
  }

  function makeCard(row, query, queryTerms) {
    const guide = isPersonalGuide(row);
    const name = guideName(row);
    const normalizedName = normalize(name);
    const characterQuery = guide && queryTerms.some(term => normalizedName.includes(term));
    const asksForTeams = queryTerms.some(term => /^(equipo|equipos|team|teams)$/.test(term));
    const asksForSkills = queryTerms.some(term => /^(pasiva|pasivas|habilidad|habilidades|talento|talentos)$/.test(term));
    const actionTerms = /^(equipo|equipos|team|teams|pasiva|pasivas|habilidad|habilidades|talento|talentos)$/;
    const extraTerms = queryTerms.filter(term => !actionTerms.test(term) && !normalizedName.includes(term));
    const target = asksForTeams ? "team" : asksForSkills && !extraTerms.length ? "skills" : characterQuery && !extraTerms.length ? "top" : "match";
    const card = document.createElement("article");
    card.className = "direct-search-card";

    const main = addAction(card, row, target, guide ? `${name} · Guía personal` : row.title, query);
    main.textContent = "";
    main.classList.add("direct-search-main");
    addText(main, "span", "direct-search-kind", guide ? "Guía individual" : (categoryNames[row.category] || "Manual"));
    addText(main, "strong", "direct-search-title", guide ? `${name} · Guía personal` : row.title);
    addText(main, "span", "direct-search-excerpt", excerptFor(row, query));

    if (guide) {
      const actions = document.createElement("div");
      actions.className = "direct-search-actions";
      addAction(actions, row, "top", "Abrir guía", query);
      addAction(actions, row, "team", "Equipos", query);
      addAction(actions, row, "skills", "Habilidades y pasivas", query);
      card.append(actions);

      if (characterQuery) {
        const facts = guideFacts(row);
        if (facts.length) {
          const factList = document.createElement("div");
          factList.className = "direct-search-facts";
          for (const fact of facts) {
            const line = document.createElement("p");
            addText(line, "strong", "", `${fact.label}: `);
            line.append(document.createTextNode(fact.value));
            factList.append(line);
          }
          card.append(factList);
        }
      }
    }
    return card;
  }

  async function showResults(query, currentRequest) {
    const terms = normalize(query).split(/\s+/).filter(term => term.length > 1);
    if (!terms.length) {
      results.replaceChildren();
      results.hidden = true;
      input.setAttribute("aria-expanded", "false");
      return;
    }

    results.replaceChildren();
    addText(results, "p", "direct-search-heading", "Accesos directos · guías, equipos y habilidades");
    addText(results, "p", "direct-search-loading", "Buscando en el manual…");
    results.hidden = false;
    input.setAttribute("aria-expanded", "true");

    try {
      const index = await getIndex();
      if (currentRequest !== requestNumber || !input.value.trim()) return;
      const matches = index
        .filter(row => row.category !== "favoritos" && terms.every(term => normalize(`${row.title} ${searchableText(row)}`).includes(term)))
        .sort((a, b) => rowScore(b, query, terms) - rowScore(a, query, terms))
        .slice(0, 7);
      results.replaceChildren();
      addText(results, "p", "direct-search-heading", "Accesos directos · guías, equipos y habilidades");
      if (!matches.length) {
        addText(results, "p", "direct-search-empty", "No encontré coincidencias. Prueba con un personaje, una habilidad o un efecto.");
      } else {
        for (const row of matches) results.append(makeCard(row, query, terms));
      }
    } catch {
      if (currentRequest !== requestNumber) return;
      results.replaceChildren();
      addText(results, "p", "direct-search-heading", "Accesos directos");
      addText(results, "p", "direct-search-empty", "No se pudo cargar el índice de búsqueda. Inténtalo de nuevo.");
    }
  }

  function closeResults() {
    results.hidden = true;
    input.setAttribute("aria-expanded", "false");
  }

  function findTarget(entry, target, query) {
    const body = entry.querySelector(".entry-body");
    if (!body) return entry;
    const candidates = [...body.querySelectorAll("p,h2,h3,h4,li,td,th,strong,b")];
    if (target === "team") {
      const match = candidates.find(node => /^(equipo|equipos|equipo recomendado|equipos recomendados)$/i.test(node.textContent.trim()));
      return match?.closest("p") || match || entry;
    }
    if (target === "skills") {
      const match = candidates.find(node => /^habilidades prioritarias/i.test(node.textContent.trim()))
        || candidates.find(node => /ver habilidades y pasivas/i.test(node.textContent.trim()))
        || candidates.find(node => /¿cuál es su pasiva/i.test(node.textContent.trim()));
      return match?.closest("p") || match || entry;
    }
    if (target === "match") {
      const terms = normalize(query).split(/\s+/).filter(term => term.length > 1);
      const matching = candidates.filter(node => {
        const text = normalize(node.textContent);
        return text.length < 500 && terms.every(term => text.includes(term));
      }).sort((a, b) => a.textContent.length - b.textContent.length);
      if (matching.length) return matching[0];
    }
    return entry;
  }

  async function navigate(button) {
    const id = button.dataset.searchId;
    const category = button.dataset.searchCategory;
    const target = button.dataset.searchTarget || "top";
    const query = button.dataset.searchQuery || input.value.trim();
    if (!id || !category || !window.loadManualCategory) return;

    input.value = "";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    closeResults();
    const categoryButton = document.querySelector(`.filter[data-filter="${category}"]`);
    categoryButton?.click();
    try {
      await window.loadManualCategory(category);
      const entry = [...manual.querySelectorAll(".entry[data-index]")].find(item => item.dataset.index === id);
      if (!entry) return;
      if (category === "personajes" && /guía del personaje/i.test(entry.querySelector("summary .entry-title")?.textContent || "") && typeof window.openCharacterGuide === "function") {
        await window.openCharacterGuide(entry, target, query);
        return;
      }
      window.activateMechanicsGalleryEntry?.(entry);
      window.clearWaveTierFilter?.(entry);
      window.clearPossessionBranchFilter?.(entry);
      entry.hidden = false;
      entry.open = true;
      const deadline = Date.now() + 12000;
      while (entry.dataset.bodyState !== "loaded" && entry.dataset.bodyState !== "error" && Date.now() < deadline) {
        await new Promise(resolve => setTimeout(resolve, 40));
      }
      const destination = findTarget(entry, target, query);
      requestAnimationFrame(() => {
        destination.scrollIntoView({ behavior: "smooth", block: target === "top" ? "start" : "center" });
        destination.classList.add("direct-search-highlight");
        setTimeout(() => destination.classList.remove("direct-search-highlight"), 1800);
      });
    } catch (error) {
      console.error("No se pudo abrir el resultado de búsqueda", error);
    }
  }

  input.addEventListener("input", () => {
    const query = input.value.trim();
    clearTimeout(renderTimer);
    const currentRequest = ++requestNumber;
    if (query.length < 2) {
      closeResults();
      results.replaceChildren();
      return;
    }
    renderTimer = setTimeout(() => showResults(query, currentRequest), 110);
  });

  input.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      closeResults();
      input.blur();
    } else if (event.key === "ArrowDown" && !results.hidden) {
      const first = results.querySelector("button");
      if (first) { event.preventDefault(); first.focus(); }
    }
  });

  results.addEventListener("click", event => {
    const button = event.target.closest("[data-search-id]");
    if (button) navigate(button);
  });

  results.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      closeResults();
      input.focus();
    }
  });

  document.addEventListener("click", event => {
    if (!area.contains(event.target)) closeResults();
  });
})();
