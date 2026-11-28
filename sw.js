/* Etcho Quiz · service worker
   - Permet d'installer le site comme une application et d'ouvrir le mode solo sans connexion.
   - Pages et fichiers du site : réseau d'abord (toujours la dernière version), copie locale si hors ligne.
   - "__V__" est remplacé à chaque publication (voir .github/workflows/pages.yml) : l'ancien cache est vidé. */
const CACHE = "etcho-quiz-__V__";
const CORE = ["./", "./index.html", "./manifest.webmanifest", "./assets/icons/icon-192.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith("etcho-quiz-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  // seulement nos propres fichiers (pas Firebase, PeerJS, Google Fonts…)
  if (req.method !== "GET" || url.origin !== self.location.origin) return;
  e.respondWith(fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req).then(r => r || (req.mode === "navigate" ? caches.match("./index.html") : Response.error()))));
});
