(() => {
  const manualTwoUrl = 'https://yaoshido17.github.io/manual-guardian-2/';
  document.documentElement.classList.add('manual-maintenance-active');

  for (const pageContent of Array.from(document.body.children)) {
    if (pageContent.classList.contains('eldritch-cursor')) continue;
    pageContent.inert = true;
    pageContent.setAttribute('aria-hidden', 'true');
  }

  const gate = document.createElement('main');
  gate.className = 'manual-maintenance-gate';
  gate.setAttribute('role', 'dialog');
  gate.setAttribute('aria-modal', 'true');
  gate.setAttribute('aria-labelledby', 'manual-maintenance-title');

  const card = document.createElement('section');
  card.className = 'manual-maintenance-card';

  const emoji = document.createElement('img');
  emoji.className = 'manual-maintenance-card__emoji';
  emoji.src = './assets/shared/branding/manual-maintenance-emoji.png';
  emoji.alt = 'Personaje con un aviso';

  const copy = document.createElement('div');
  const eyebrow = document.createElement('p');
  eyebrow.className = 'manual-maintenance-card__eyebrow';
  eyebrow.textContent = 'Aviso';
  const title = document.createElement('h1');
  title.className = 'manual-maintenance-card__title';
  title.id = 'manual-maintenance-title';
  title.textContent = 'Manual del Guardián I en mantenimiento';
  const message = document.createElement('p');
  message.className = 'manual-maintenance-card__message';
  message.textContent = 'Para continuar consultando el manual, visita el Manual del Guardián II.';
  const link = document.createElement('a');
  link.className = 'manual-maintenance-card__link';
  link.href = manualTwoUrl;
  link.textContent = 'Ir al Manual del Guardián II →';

  copy.append(eyebrow, title, message, link);
  card.append(emoji, copy);
  gate.append(card);
  document.body.append(gate);
  link.focus({ preventScroll: true });
})();
