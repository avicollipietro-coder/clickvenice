// Genera Video: funziona da sola, anche senza rete
const C = "genera-video-e0f47c0e", F = ["./", "index.html", "manifest.webmanifest", "icona-192.png", "icona-512.png", "icona-180.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(C).then(c => c.addAll(F.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith("genera-video-") && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => { if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(C).then(c => c.match(e.request.mode === "navigate" ? "index.html" : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request).then(n => { if (n.ok){ const k = n.clone(); caches.open(C).then(c => c.put(e.request.mode === "navigate" ? "index.html" : e.request, k)); } return n; }))); });
