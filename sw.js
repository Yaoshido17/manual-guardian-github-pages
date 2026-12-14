const STATIC_CACHE = "manual-guardian-shell-v51";
const IMAGE_CACHE = "manual-guardian-images-v3";
const CONTENT_CACHE = "manual-guardian-content-v5";
const SHELL = ["./", "./index.html", "./manifest.webmanifest", "./assets/shared/branding/app-icon-192.png?v=3", "./assets/shared/branding/app-icon-512.png?v=3", "./assets/shared/branding/guardian-kg.svg", "./assets/guardian-cursor.css?v=3", "./assets/eldritch-cursor.css?v=3", "./assets/gift-codes.css?v=3", "./assets/manual-loader.js?v=15", "./assets/manual-maintenance.css?v=3", "./assets/manual-maintenance.js?v=6", "./assets/manual-explorer.css?v=5", "./assets/manual-explorer.js?v=5", "./assets/shared/branding/manual-maintenance-emoji.png", "./assets/current-wave-gallery.css?v=1", "./assets/current-wave-gallery.js?v=1", "./assets/extra-section-gallery.css?v=2", "./assets/extra-section-gallery.js?v=2", "./assets/shared/branding/update-emoji.png", "./assets/eldritch-cursor.js?v=6", "./assets/shared/ui/guardian-cursor-arrow.cur", "./assets/shared/ui/guardian-cursor-arrow.png", "./assets/shared/ui/guardian-cursor-hand.cur", "./assets/shared/ui/guardian-cursor-hand.png", "./assets/shared/ui/guardian-cursor-wait.cur", "./assets/shared/ui/guardian-cursor-wait.png"];
self.addEventListener("install", event => { event.waitUntil(caches.open(STATIC_CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", event => { event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith("manual-guardian-") && ![STATIC_CACHE, IMAGE_CACHE, CONTENT_CACHE].includes(key)).map(key => caches.delete(key)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).then(response => { const copy = response.clone(); caches.open(STATIC_CACHE).then(cache => cache.put("./index.html", copy)); return response; }).catch(() => caches.match("./index.html")));
    return;
  }
  const url = new URL(request.url);
  if (url.pathname.includes("/sections/") || url.pathname.endsWith("/assets/community-voting-config.js")) {
    event.respondWith(caches.open(CONTENT_CACHE).then(async cache => {
      const cached = await cache.match(request);
      try {
        const response = await fetch(request);
        if (response.ok) await cache.put(request, response.clone());
        return response;
      } catch {
        return cached || Response.error();
      }
    }));
    return;
  }
  if (url.pathname.includes("/assets/music/")) return;
  if (url.pathname.includes("/assets/")) {
    event.respondWith(caches.open(IMAGE_CACHE).then(async cache => {
      const cached = await caches.match(request);
      const fresh = fetch(request).then(async response => { if (response.ok) { await cache.put(request, response.clone()); const keys = await cache.keys(); for (const old of keys.slice(80)) await cache.delete(old); } return response; }).catch(() => cached);
      return cached || fresh;
    }));
  }
});
