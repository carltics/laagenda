const CACHE = "laagenda-v2.2.1", CDN = "laagenda-cdn", ASSETS = ["./", "./assets/data/provinces.json", "./assets/data/sources.json", "./assets/icons/apple-touch-icon.png", "./assets/icons/favicon.png", "./assets/icons/icon-192.png", "./assets/icons/icon-512.png", "./assets/icons/icon-maskable-512.png", "./css/styles.css", "./index.html", "./js/app.js", "./js/core/config.js", "./js/core/util.js", "./js/data/favorites.js", "./js/data/filters.js", "./js/data/normalize.js", "./js/data/storage.js", "./js/data/sync.js", "./js/sources/connectors.js", "./js/sources/index.js", "./js/ui/detail.js", "./js/ui/gate.js", "./js/ui/list.js", "./js/ui/map.js", "./js/ui/settings.js", "./manifest.webmanifest"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE && x !== CDN).map(x => caches.delete(x)))).then(() => clients.claim())));
self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (u.hostname === "cdnjs.cloudflare.com") { e.respondWith(caches.open(CDN).then(async c => (await c.match(r)) || fetch(r).then(x => { if (x.ok) c.put(r, x.clone()); return x; }))); return; }
  if (u.origin !== location.origin) return;
  if (u.pathname.includes("/data/") && !u.pathname.includes("/assets/data/")) return; // copias de fuentes: siempre a red // APIs de eventos y teselas: siempre a red
  if (r.mode === "navigate") { e.respondWith(fetch(r).catch(() => caches.match("./index.html"))); return; }
  e.respondWith(caches.open(CACHE).then(async c => { const hit = await c.match(r); const net = fetch(r).then(x => { if (x.ok) c.put(r, x.clone()); return x; }).catch(() => hit); return hit || net; }));
});
