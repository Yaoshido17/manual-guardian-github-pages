(() => {
  const manualTwoUrl = 'https://yaoshido17.github.io/manual-guardian-2/';
  const accessCode = '301363800';
  const accessKey = 'manual-guardian-i-access-granted';
  try {
    if (sessionStorage.getItem(accessKey) === 'true') return;
  } catch {}

  document.documentElement.classList.add('manual-maintenance-active');

  const blockedContent = [];
  for (const pageContent of Array.from(document.body.children)) {
    if (pageContent.classList.contains('eldritch-cursor')) continue;
    blockedContent.push({
      element: pageContent,
      inert: pageContent.inert,
      ariaHidden: pageContent.getAttribute('aria-hidden')
    });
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
  message.textContent = 'El mantenimiento estará activo por tiempo indefinido, hasta nuevo aviso.';
  const form = document.createElement('form');
  form.className = 'manual-maintenance-card__form';
  form.noValidate = true;
  const label = document.createElement('label');
  label.className = 'manual-maintenance-card__label';
  label.htmlFor = 'manual-maintenance-code';
  label.textContent = 'Código de acceso';
  const input = document.createElement('input');
  input.className = 'manual-maintenance-card__input';
  input.id = 'manual-maintenance-code';
  input.name = 'access-code';
  input.type = 'password';
  input.inputMode = 'numeric';
  input.autocomplete = 'off';
  input.maxLength = accessCode.length;
  input.placeholder = 'Escribe el código';
  input.setAttribute('aria-describedby', 'manual-maintenance-feedback');
  const feedback = document.createElement('p');
  feedback.className = 'manual-maintenance-card__feedback';
  feedback.id = 'manual-maintenance-feedback';
  feedback.setAttribute('aria-live', 'polite');
  form.append(label, input, feedback);
  const link = document.createElement('a');
  link.className = 'manual-maintenance-card__link';
  link.href = manualTwoUrl;
  link.textContent = 'Ir al Manual del Guardián II →';

  copy.append(eyebrow, title, message, form, link);
  card.append(emoji, copy);
  gate.append(card);
  document.body.append(gate);

  function openManual() {
    if (input.value !== accessCode) {
      feedback.textContent = 'Código incorrecto. Inténtalo de nuevo.';
      input.value = '';
      input.focus({ preventScroll: true });
      return;
    }
    try { sessionStorage.setItem(accessKey, 'true'); } catch {}
    for (const state of blockedContent) {
      state.element.inert = state.inert;
      if (state.ariaHidden === null) state.element.removeAttribute('aria-hidden');
      else state.element.setAttribute('aria-hidden', state.ariaHidden);
    }
    document.documentElement.classList.remove('manual-maintenance-active');
    gate.remove();
  }

  input.addEventListener('input', () => {
    feedback.textContent = '';
    if (input.value.length === accessCode.length) openManual();
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    openManual();
  });
  input.focus({ preventScroll: true });
})();
