(() => {
  const scriptUrl = document.currentScript?.src || new URL("./stat-symbols.js", document.baseURI).href;
  const icons = [
    { test: /llave de plata/, file: "silver-key-regeneration.png" },
    { test: /aliemus base/, file: "aliemus-base.png" },
    { test: /aliemus/, file: "aliemus-regeneration.png" },
    { test: /maestria de reino/, file: "realm-mastery.png" },
    { test: /dano critico/, file: "critical-damage.png" },
    { test: /probabilidad de critico|probabilidad critica/, file: "critical-rate.png" },
    { test: /sigilo negro|sigilos negros|sigilo/, file: "black-sigil.png" },
    { test: /amplificacion de dano/, file: "damage-amplification.png" },
    { test: /resistencia a la muerte/, file: "death-resistance.png" }
  ];

  window.createStatSymbol = value => {
    const normalized = String(value || "").toLocaleLowerCase("es").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const definition = icons.find(icon => icon.test.test(normalized));
    if (!definition) return null;

    const image = document.createElement("img");
    image.className = "stat-symbol";
    image.src = new URL("./stat-icons/" + definition.file, scriptUrl).href;
    image.alt = "";
    image.setAttribute("aria-hidden", "true");
    image.decoding = "async";
    return image;
  };
})();
