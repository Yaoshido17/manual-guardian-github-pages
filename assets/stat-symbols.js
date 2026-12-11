(() => {
  const definitions = [
    { id: "aliemus", label: "Regeneración de Aliemus", test: /aliemus/, svg: '<circle cx="12" cy="12" r="7.2"/><path d="M12 3.5v3M20.5 12h-3M12 20.5v-3M3.5 12h3M9.2 12.1l1.8 1.8 4.1-4.3"/>' },
    { id: "silver-key", label: "Regeneración de Llave de plata", test: /llave de plata/, svg: '<circle cx="8" cy="9" r="4.2"/><path d="m11.2 12.2 8.1 8.1m-2.3-2.3 2-2m-4.3-.3 2-2"/>' },
    { id: "realm-mastery", label: "Maestría de Reino", test: /maestria de reino/, svg: '<path d="m3 8 5 4 4-7 4 7 5-4-2 11H5L3 8Z"/><path d="M5 16h14"/>' },
    { id: "critical-damage", label: "Daño crítico", test: /dano critico/, svg: '<path d="m12 2.5 2.8 6.7 7.2.9-5.3 5 1.3 7.1-6-3.7-6 3.7 1.3-7.1-5.3-5 7.2-.9L12 2.5Z"/><path d="m9 12.5 2 2 4-4"/>' },
    { id: "critical-rate", label: "Probabilidad crítica", test: /probabilidad de critico|probabilidad critica/, svg: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 1.8v3M12 19.2v3M1.8 12h3M19.2 12h3"/>' },
    { id: "black-sigil", label: "Sigilo Negro", test: /sigilo negro|sigilos negros|sigilo/, svg: '<path d="M2.5 12s3.4-6 9.5-6 9.5 6 9.5 6-3.4 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="2.5"/><path d="M12 1.8v2M12 20.2v2"/>' },
    { id: "damage-amplification", label: "Amplificación de daño", test: /amplificacion de dano/, svg: '<path d="M13.5 2.5c.8 4.1-3.8 5.2-2.7 9.1.5 1.7 1.7 2.4 2.9 2.2 2.1-.4 2.6-3.1 1.5-5.1 3.8 2.6 5.5 5.4 4.8 8.2-.8 3.4-4 5.3-8 5.3-4.2 0-7.2-2.5-7.2-6.2 0-3.1 2.1-5.3 4.5-7.4-.3 2.7.4 3.9 1.5 4.2-1.3-4.2 3.3-5.5 2.7-10.3Z"/>' },
    { id: "death-resistance", label: "Resistencia a la muerte", test: /resistencia a la muerte/, svg: '<path d="M12 2.5 20 6v5.4c0 5.1-3.3 8.5-8 10.2-4.7-1.7-8-5.1-8-10.2V6l8-3.5Z"/><path d="m8.5 12.3 2.3 2.3 4.8-5"/>' }
  ];

  function resolve(value) {
    const normalized = String(value || "").toLocaleLowerCase("es").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    return definitions.find(definition => definition.test.test(normalized)) || null;
  }

  window.createStatSymbol = (value, extraClass = "") => {
    const definition = resolve(value);
    if (!definition) return null;
    const symbol = document.createElement("span");
    symbol.className = `stat-symbol stat-symbol--${definition.id}${extraClass ? ` ${extraClass}` : ""}`;
    symbol.setAttribute("aria-hidden", "true");
    symbol.innerHTML = `<svg viewBox="0 0 24 24" focusable="false">${definition.svg}</svg>`;
    return symbol;
  };
})();
