(() => {
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const forcedColors = window.matchMedia("(forced-colors: active)");
  if (!finePointer.matches || reducedMotion.matches || forcedColors.matches || !document.body) return;

  const cursor = document.createElement("div");
  cursor.className = "eldritch-cursor";
  cursor.dataset.state = "arrow";
  cursor.setAttribute("aria-hidden", "true");
  cursor.innerHTML = '<svg class="eldritch-cursor__svg" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="eldritch-obsidian" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#3a3326"/><stop offset=".42" stop-color="#1c1e26"/><stop offset="1" stop-color="#11131a"/></linearGradient><linearGradient id="eldritch-edge" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f1dfab"/><stop offset=".36" stop-color="#806b43"/><stop offset=".72" stop-color="#5d4b2b"/><stop offset="1" stop-color="#efda9f"/></linearGradient><radialGradient id="eldritch-iris"><stop stop-color="#fff3ca"/><stop offset=".36" stop-color="#d9b866"/><stop offset="1" stop-color="#806b43"/></radialGradient><filter id="eldritch-glow" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="2.2" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g class="eldritch-cursor__state eldritch-cursor__arrow"><path d="M8 4 8 50 18 40 25 56 34 52 27 37 48 37Z" fill="#101116" stroke="#08090d" stroke-width="5" stroke-linejoin="round"/><path d="M8 4 8 50 18 40 25 56 34 52 27 37 48 37Z" fill="url(#eldritch-obsidian)" stroke="url(#eldritch-edge)" stroke-width="1.7" stroke-linejoin="round"/><path d="m12 13 .2 27 6-6 7 15 3-1.4-7.2-15.2 13.2.1Z" fill="none" stroke="#d9b866" stroke-opacity=".75" stroke-width=".8"/><path class="cursor-tendril cursor-tendril-a" d="M30 43c8-4 14 0 11 5-2 3-6 2-5-1 1-2 4-2 5 0m-12 5c-2 5 2 8 5 6" fill="none" stroke="url(#eldritch-edge)" stroke-width="1.8" stroke-linecap="round"/><g transform="translate(18 22)"><path d="M-6 0Q0-7 6 0Q0 7-6 0Z" fill="#171820" stroke="#efda9f" stroke-width="1.2"/><ellipse class="cursor-eye-glow" cx="0" cy="0" rx="2.3" ry="3.2" fill="url(#eldritch-iris)" filter="url(#eldritch-glow)"/><circle cx="0" cy="0" r=".8" fill="#a5bee8"/></g><circle class="cursor-mote" cx="42" cy="26" r="1.2" fill="#f1d58c" filter="url(#eldritch-glow)"/></g><g class="eldritch-cursor__state eldritch-cursor__hand"><path d="M29 7c0-4 2.7-6 5.5-5.4 2.4.5 3.8 2.5 3.8 5.3v19c2.5-5.2 8.8-5.8 10.3-.7 4.2-3.8 9.2-.9 8.1 4.2 4.2-.2 6.4 3 5 7.4l-4.5 13.1c-2.1 6.1-6.3 9.2-12.7 9.2H28c-4.3 0-7.1-1.9-9.4-5.6L8 39c-2.5-3.9 1.7-8.3 5.5-6.1l9.1 7.3V9.5c0-3 1.9-5 4.4-5.1 1.1 0 2 .3 3 .9Z" fill="#101116" stroke="#08090d" stroke-width="5" stroke-linejoin="round"/><path d="M29 7c0-4 2.7-6 5.5-5.4 2.4.5 3.8 2.5 3.8 5.3v19c2.5-5.2 8.8-5.8 10.3-.7 4.2-3.8 9.2-.9 8.1 4.2 4.2-.2 6.4 3 5 7.4l-4.5 13.1c-2.1 6.1-6.3 9.2-12.7 9.2H28c-4.3 0-7.1-1.9-9.4-5.6L8 39c-2.5-3.9 1.7-8.3 5.5-6.1l9.1 7.3V9.5c0-3 1.9-5 4.4-5.1 1.1 0 2 .3 3 .9Z" fill="url(#eldritch-obsidian)" stroke="url(#eldritch-edge)" stroke-width="1.8" stroke-linejoin="round"/><path d="M34 7v22m-5-1v8m13-8v8m10-4v7" fill="none" stroke="#a98543" stroke-opacity=".85" stroke-width="1.1" stroke-linecap="round"/><path class="cursor-tendril cursor-tendril-a" d="M20 48c-6 2-10 0-9-4 1-2 4-2 4 0 0 1-2 2-3 1m36 9c4 4 8 2 8-1" fill="none" stroke="url(#eldritch-edge)" stroke-width="1.7" stroke-linecap="round"/><g transform="translate(37 43)"><path d="M-7 0Q0-7 7 0Q0 7-7 0Z" fill="#171820" stroke="#f1d58c" stroke-width="1.2"/><ellipse class="cursor-eye-glow" cx="0" cy="0" rx="2.5" ry="3.4" fill="url(#eldritch-iris)" filter="url(#eldritch-glow)"/><circle cx="0" cy="0" r=".9" fill="#a5bee8"/></g><circle class="cursor-mote" cx="15" cy="20" r="1.3" fill="#f1d58c" filter="url(#eldritch-glow)"/></g><g class="eldritch-cursor__state eldritch-cursor__wait"><path d="M13 6c0-2 1.7-3.5 3.7-3.5h30.6C49.3 2.5 51 4 51 6v5c0 3.5-5 5.5-9 10.2-2 2.4-3.1 4.3-3.1 6.8s1.1 4.4 3.1 6.8c4 4.7 9 6.7 9 10.2v5c0 2-1.7 3.5-3.7 3.5H16.7c-2 0-3.7-1.5-3.7-3.5v-5c0-3.5 5-5.5 9-10.2 2-2.4 3.1-4.3 3.1-6.8s-1.1-4.4-3.1-6.8c-4-4.7-9-6.7-9-10.2Z" fill="#101116" stroke="#08090d" stroke-width="5" stroke-linejoin="round"/><path d="M13 6c0-2 1.7-3.5 3.7-3.5h30.6C49.3 2.5 51 4 51 6v5c0 3.5-5 5.5-9 10.2-2 2.4-3.1 4.3-3.1 6.8s1.1 4.4 3.1 6.8c4 4.7 9 6.7 9 10.2v5c0 2-1.7 3.5-3.7 3.5H16.7c-2 0-3.7-1.5-3.7-3.5v-5c0-3.5 5-5.5 9-10.2 2-2.4 3.1-4.3 3.1-6.8s-1.1-4.4-3.1-6.8c-4-4.7-9-6.7-9-10.2Z" fill="url(#eldritch-obsidian)" stroke="url(#eldritch-edge)" stroke-width="1.8" stroke-linejoin="round"/><path d="M18 8h24m-24 40h24" fill="none" stroke="#f1d58c" stroke-width="2.2" stroke-linecap="round"/><path d="M20 12h20L32 24Zm0 32h20L32 32Z" fill="#d9b866" fill-opacity=".82" filter="url(#eldritch-glow)"/><path class="cursor-sand" d="M32 24v16" fill="none" stroke="#f2dfa8" stroke-width="1.5" stroke-linecap="round"/><g transform="translate(32 30)"><ellipse class="cursor-eye-glow" cx="0" cy="0" rx="3" ry="4" fill="url(#eldritch-iris)" filter="url(#eldritch-glow)"/><circle cx="0" cy="0" r="1" fill="#a5bee8"/></g><path class="cursor-tendril cursor-tendril-b" d="M16 18c-5 1-7 5-4 7m40-7c5 1 7 5 4 7m-43 13c-5 1-6 5-2 7m41-7c5 1 6 5 2 7" fill="none" stroke="url(#eldritch-edge)" stroke-width="1.8" stroke-linecap="round"/></g></svg>';

  const hotspots = { arrow: [5, 2], hand: [19, 4], wait: [18, 18] };
  const interactive = 'a[href],button:not(:disabled),summary,[role="button"],[role="tab"],select,label[for],input[type="checkbox"],input[type="radio"],.filter,.jump';
  const loading = '[aria-busy="true"],.is-loading,.loading';
  const editable = 'input:is([type="text"],[type="search"],[type="email"],[type="password"],[type="number"],[type="url"],[type="tel"],[type="date"],[type="time"]),textarea,[contenteditable="true"],[role="textbox"]';
  let pointerX = 0;
  let pointerY = 0;
  let frame = 0;
  let currentState = "arrow";

  function place() {
    const hotspot = hotspots[currentState];
    cursor.style.transform = "translate3d(" + Math.round(pointerX - hotspot[0]) + "px," + Math.round(pointerY - hotspot[1]) + "px,0)";
  }
  function syncLayer(target) {
    const dialog = target instanceof Element ? target.closest("dialog[open]") : null;
    const destination = dialog || document.body;
    if (cursor.parentElement !== destination) destination.appendChild(cursor);
  }
  function setState(target) {
    syncLayer(target);
    if (target.closest(editable)) {
      cursor.classList.add("is-hidden");
      return;
    }
    cursor.classList.remove("is-hidden");
    const next = target.closest(loading) ? "wait" : target.closest(interactive) ? "hand" : "arrow";
    if (next !== currentState) {
      currentState = next;
      cursor.dataset.state = next;
      place();
    }
  }
  document.body.appendChild(cursor);
  document.documentElement.classList.add("has-eldritch-cursor");

  const dialogObserver = new MutationObserver(() => {
    const openDialogs = document.querySelectorAll("dialog[open]");
    const destination = openDialogs[openDialogs.length - 1] || document.body;
    if (cursor.parentElement !== destination) destination.appendChild(cursor);
  });
  dialogObserver.observe(document.body, { attributes: true, attributeFilter: ["open"], subtree: true });
  document.addEventListener("pointermove", event => {
    if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
    pointerX = event.clientX;
    pointerY = event.clientY;
    if (!frame) frame = requestAnimationFrame(() => { frame = 0; place(); cursor.classList.add("is-visible"); });
    setState(event.target instanceof Element ? event.target : document.body);
  }, { passive: true });
  document.addEventListener("pointerover", event => {
    if (event.pointerType === "mouse" || event.pointerType === "pen") setState(event.target instanceof Element ? event.target : document.body);
  }, { passive: true });
  document.addEventListener("pointerdown", () => cursor.classList.add("is-pressed"), { passive: true });
  window.addEventListener("pointerup", () => cursor.classList.remove("is-pressed"), { passive: true });
  document.documentElement.addEventListener("mouseleave", () => cursor.classList.remove("is-visible"), { passive: true });
  document.documentElement.addEventListener("mouseenter", () => cursor.classList.add("is-visible"), { passive: true });
  window.addEventListener("blur", () => cursor.classList.remove("is-visible"), { passive: true });
})();