(() => {
  const main = document.querySelector('main.wrap');
  const contents = main?.querySelector('.contents');
  const manual = main?.querySelector('.manual');
  const noResults = main?.querySelector('.no-results');
  const filters = contents?.querySelector('.filters');
  const searchArea = contents?.querySelector('.search-area');
  if (!main || !contents || !manual || !filters || !searchArea) return;

  document.body.classList.add('wiki-home');

  const panel = (eyebrow, heading, className = '') => {
    const section = document.createElement('section');
    section.className = `wiki-panel ${className}`.trim();
    section.setAttribute('aria-label', heading);
    const label = document.createElement('div');
    label.className = 'eyebrow';
    label.textContent = eyebrow;
    const title = document.createElement('h3');
    title.textContent = heading;
    section.append(label, title);
    return section;
  };

  const layout = document.createElement('div');
  layout.className = 'manual-wiki-layout';
  const sidebar = document.createElement('aside');
  sidebar.className = 'manual-wiki-sidebar';
  sidebar.setAttribute('aria-label', 'Navegación del manual');

  const identity = document.createElement('section');
  identity.className = 'wiki-panel';
  identity.innerHTML = '<div class="wiki-side-brand"><span class="wiki-side-emblem" aria-hidden="true">✦</span><div><div class="eyebrow">Biblioteca Morimens</div><h2 class="wiki-side-title">Manual del Guardián</h2></div></div><p>Guías, sistemas y recursos reunidos en un solo lugar.</p>';

  const searchPanel = document.createElement('section');
  searchPanel.className = 'wiki-panel wiki-search-panel';
  searchPanel.setAttribute('aria-label', 'Buscar en el manual');
  const searchHeading = document.createElement('div');
  searchHeading.className = 'eyebrow';
  searchHeading.textContent = 'Búsqueda global';
  searchPanel.append(searchHeading, searchArea);

  const navPanel = document.createElement('nav');
  navPanel.className = 'wiki-panel wiki-nav-panel';
  navPanel.setAttribute('aria-label', 'Áreas del manual');
  const navLabel = document.createElement('div');
  navLabel.className = 'eyebrow';
  navLabel.textContent = 'Explorar por tema';
  navPanel.append(navLabel, filters);

  const hint = document.createElement('section');
  hint.className = 'wiki-panel wiki-nav-hint';
  hint.innerHTML = '<p>Abre una categoría y usa el buscador para ir directo a una guía, rueda o mecánica.</p>';
  sidebar.append(identity, searchPanel, navPanel, hint);

  const mainColumn = document.createElement('div');
  mainColumn.className = 'wiki-main-column';
  mainColumn.append(contents, manual);
  if (noResults) mainColumn.append(noResults);

  const rail = document.createElement('aside');
  rail.className = 'manual-wiki-right';
  rail.setAttribute('aria-label', 'Accesos y ayuda de consulta');

  const shortcuts = panel('Índice rápido', 'Consultas frecuentes');
  const shortcutList = document.createElement('div');
  shortcutList.className = 'wiki-quick-links';
  const shortcutItems = [
    ['Personajes', 'personajes'],
    ['Ruedas del destino', 'ruedas'],
    ['Pactos y mecánicas', 'mecanicas'],
    ['Códigos de regalo', 'codigos']
  ];
  for (const [label, key] of shortcutItems) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'wiki-quick-link';
    button.dataset.wikiFilter = key;
    const name = document.createElement('span');
    name.textContent = label;
    const arrow = document.createElement('span');
    arrow.setAttribute('aria-hidden', 'true');
    arrow.textContent = '›';
    button.append(name, arrow);
    shortcutList.append(button);
  }
  shortcuts.append(shortcutList);

  const bannerPanel = panel('Eventos vigentes', 'Banners actuales', 'wiki-banner-panel');
  const banners = [
    { title: 'La larga vigilia', image: 'assets/current-banners/tulu-godking.png', alt: 'Banner de personaje de Tulu: Godking' },
    { title: 'Diadema celestial', image: 'assets/current-banners/celestial-diadem.png', alt: 'Banner de rueda Un deseo insomne' },
    { title: 'Legado desvanecido: Ultra', image: 'assets/current-banners/faded-legacy-ultra.png', alt: 'Banner triple de Horla, Daffodil y Wanda' },
    { title: 'Reinado astral: Caro', image: 'assets/current-banners/astral-reign-caro.png', alt: 'Banner triple de Doresain, Saya y Caraboo' }
  ];
  const bannerTitle = document.createElement('h4');
  bannerTitle.className = 'wiki-banner-title';
  const bannerImage = document.createElement('img');
  bannerImage.className = 'wiki-banner-image';
  bannerImage.loading = 'lazy';
  bannerImage.decoding = 'async';
  const bannerDate = document.createElement('p');
  bannerDate.className = 'wiki-banner-date';
  bannerDate.textContent = 'Finaliza: 3 de enero de 2027';
  const bannerControls = document.createElement('div');
  bannerControls.className = 'wiki-banner-controls';
  const bannerPrevious = document.createElement('button');
  bannerPrevious.type = 'button';
  bannerPrevious.className = 'wiki-banner-arrow';
  bannerPrevious.setAttribute('aria-label', 'Banner anterior');
  bannerPrevious.textContent = '‹';
  const bannerPosition = document.createElement('span');
  bannerPosition.className = 'wiki-banner-position';
  bannerPosition.setAttribute('aria-live', 'polite');
  const bannerNext = document.createElement('button');
  bannerNext.type = 'button';
  bannerNext.className = 'wiki-banner-arrow';
  bannerNext.setAttribute('aria-label', 'Banner siguiente');
  bannerNext.textContent = '›';
  bannerControls.append(bannerPrevious, bannerPosition, bannerNext);
  bannerPanel.append(bannerTitle, bannerImage, bannerDate, bannerControls);
  let bannerIndex = 0;
  const showBanner = index => {
    bannerIndex = (index + banners.length) % banners.length;
    const banner = banners[bannerIndex];
    bannerTitle.textContent = banner.title;
    bannerImage.src = banner.image;
    bannerImage.alt = banner.alt;
    bannerPosition.textContent = `${bannerIndex + 1} / ${banners.length}`;
  };
  bannerPrevious.addEventListener('click', () => showBanner(bannerIndex - 1));
  bannerNext.addEventListener('click', () => showBanner(bannerIndex + 1));
  showBanner(0);
  let bannerTimer = 0;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const stopBannerRotation = () => window.clearInterval(bannerTimer);
  const startBannerRotation = () => {
    stopBannerRotation();
    if (!prefersReducedMotion.matches && document.visibilityState === 'visible') {
      bannerTimer = window.setInterval(() => showBanner(bannerIndex + 1), 9000);
    }
  };
  bannerPanel.addEventListener('mouseenter', stopBannerRotation);
  bannerPanel.addEventListener('mouseleave', startBannerRotation);
  bannerPanel.addEventListener('focusin', stopBannerRotation);
  bannerPanel.addEventListener('focusout', event => {
    if (!bannerPanel.contains(event.relatedTarget)) startBannerRotation();
  });
  document.addEventListener('visibilitychange', startBannerRotation);
  prefersReducedMotion.addEventListener?.('change', startBannerRotation);
  startBannerRotation();

  const guide = document.createElement('section');
  guide.className = 'wiki-panel ip-notice wiki-property-notice';
  guide.setAttribute('aria-label', 'Aviso de propiedad intelectual');
  guide.innerHTML = '<p class="source-kicker">Aviso de propiedad intelectual</p><h2>Manual del Guardián es un proyecto comunitario no oficial</h2><p>Este sitio es independiente y no está afiliado, patrocinado ni respaldado por Morimens o Qookka Games.</p><p><strong>Los elementos propios de Morimens —como sus personajes, nombres, logotipos, diseños, ilustraciones, cartas, capturas y demás recursos del juego— pertenecen a Qookka Games y/o a sus respectivos licenciantes.</strong> Los materiales visuales de terceros o de fuentes comunitarias conservan los derechos de sus autores.</p><p>Las guías, traducciones, análisis, recomendaciones y clasificaciones creadas para este manual son aportes de la comunidad; no son contenido oficial del juego.</p>';

  const favorites = panel('Tu biblioteca', 'Guías guardadas');
  const favoritesCopy = document.createElement('p');
  favoritesCopy.textContent = 'Marca el corazón de una ficha para encontrarla después en Favoritos.';
  const favoritesLink = document.createElement('button');
  favoritesLink.type = 'button';
  favoritesLink.className = 'wiki-action';
  favoritesLink.dataset.wikiFilter = 'favoritos';
  favoritesLink.textContent = 'Ver favoritos  ›';
  favorites.append(favoritesCopy, favoritesLink);
  rail.append(shortcuts, bannerPanel, guide, favorites);

  const characterNotice = document.createElement('dialog');
  characterNotice.className = 'wiki-character-notice';
  characterNotice.setAttribute('aria-labelledby', 'wiki-character-notice-title');
  const noticeInner = document.createElement('div');
  noticeInner.className = 'wiki-character-notice__inner';
  const noticeHeader = document.createElement('div');
  noticeHeader.className = 'wiki-character-notice__header';
  const noticeHeading = document.createElement('div');
  const noticeEyebrow = document.createElement('p');
  noticeEyebrow.className = 'wiki-character-notice__eyebrow';
  noticeEyebrow.textContent = 'Aviso diario · Guías de personajes';
  const noticeTitle = document.createElement('h2');
  noticeTitle.id = 'wiki-character-notice-title';
  noticeTitle.textContent = 'Actualización de las guías';
  noticeHeading.append(noticeEyebrow, noticeTitle);
  const noticeClose = document.createElement('button');
  noticeClose.type = 'button';
  noticeClose.className = 'wiki-character-notice__close-icon';
  noticeClose.setAttribute('aria-label', 'Cerrar aviso y ver personajes');
  noticeClose.textContent = '×';
  noticeHeader.append(noticeHeading, noticeClose);
  const noticeCopy = document.createElement('p');
  noticeCopy.className = 'wiki-character-notice__copy';
  noticeCopy.textContent = document.querySelector('.character-intro-note')?.textContent.trim()
    || 'Aquí encontrarás todas las guías de los personajes. Siempre se mantendrán actualizadas de acuerdo con el nuevo contenido y las mejoras o debilitamientos que reciban los personajes. Ten en cuenta que, cuando se lance un nuevo personaje, tardaremos al menos 1 o 2 semanas en actualizar las guías y determinar dónde encaja dentro del contenido con su respectiva información.';
  const noticeContinue = document.createElement('button');
  noticeContinue.type = 'button';
  noticeContinue.className = 'wiki-character-notice__continue';
  noticeContinue.textContent = 'Ver personajes';
  noticeInner.append(noticeHeader, noticeCopy, noticeContinue);
  characterNotice.append(noticeInner);
  document.body.append(characterNotice);

  const noticeStorageKey = 'manual-character-guides-notice-date';
  let noticeOpenedOn = '';
  const todayInBogota = () => {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Bogota', year: 'numeric', month: '2-digit', day: '2-digit'
    }).formatToParts(new Date());
    const part = type => parts.find(item => item.type === type)?.value || '';
    return `${part('year')}-${part('month')}-${part('day')}`;
  };
  window.showCharacterGuidesNotice = () => {
    if (characterNotice.open) return;
    const today = todayInBogota();
    try { if (localStorage.getItem(noticeStorageKey) === today) return; } catch {}
    noticeOpenedOn = today;
    characterNotice.showModal();
    noticeClose.focus();
  };
  const closeCharacterNotice = () => characterNotice.close();
  noticeClose.addEventListener('click', closeCharacterNotice);
  noticeContinue.addEventListener('click', closeCharacterNotice);
  characterNotice.addEventListener('click', event => {
    if (event.target === characterNotice) closeCharacterNotice();
  });
  characterNotice.addEventListener('close', () => {
    try { localStorage.setItem(noticeStorageKey, noticeOpenedOn || todayInBogota()); } catch {}
  });

  layout.append(sidebar, mainColumn, rail);
  main.replaceChildren(layout);

  const homeButton = filters.querySelector('[data-filter="todos"]');
  if (homeButton) homeButton.textContent = 'Portada';

  for (const button of rail.querySelectorAll('[data-wiki-filter]')) {
    button.addEventListener('click', () => {
      if (button.dataset.wikiFilter === 'favoritos') {
        window.showManualFavorites?.();
        return;
      }
      const target = filters.querySelector(`[data-filter="${button.dataset.wikiFilter}"]`);
      target?.click();
    });
  }

  const syncCurrent = () => {
    for (const button of filters.querySelectorAll('[data-filter]')) {
      button.dataset.current = button.getAttribute('aria-pressed') === 'true' ? 'true' : 'false';
    }
  };
  new MutationObserver(syncCurrent).observe(filters, { subtree: true, attributes: true, attributeFilter: ['aria-pressed', 'data-active'] });
  filters.addEventListener('click', () => requestAnimationFrame(syncCurrent));
  syncCurrent();

  const credit = document.createElement('p');
  credit.className = 'explorer-code-credit';
  credit.append('Interfaz basada en el código del ');
  const source = document.createElement('a');
  source.href = 'https://github.com/Yaoshido17/manual-guardian-github-pages';
  source.target = '_blank';
  source.rel = 'noopener noreferrer';
  source.textContent = 'Manual del Guardián original';
  credit.append(source, '.');
  document.querySelector('.foot-note')?.append(credit);

  const backTop = document.createElement('button');
  backTop.className = 'explorer-back-top';
  backTop.type = 'button';
  backTop.setAttribute('aria-label', 'Volver al inicio de la página');
  backTop.title = 'Volver arriba';
  backTop.textContent = '↑';
  document.body.append(backTop);
  const updateBackTop = () => backTop.classList.toggle('is-visible', window.scrollY > 450);
  window.addEventListener('scroll', updateBackTop, { passive: true });
  backTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  updateBackTop();
})();
