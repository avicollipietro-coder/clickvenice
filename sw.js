// ClickVenice: rende l'app installabile, la apre subito dalla memoria del telefono e tiene salvato ciò che a Venezia cambia di rado
// - app (index.html, immagini, dati fissi): dalla memoria; ogni nuova versione dell'app li riscarica tutti (cambia C)
// - libreria della mappa e mappa di base (OpenFreeMap): dalla memoria, scaricate una volta sola
// - dati lenti (canali, ponti, fondali, pontili, bricole, locali, negozi, civici): subito dalla memoria, aggiornati in sottofondo
// - tutto il resto (tabelloni, marea, voli, posizioni, ordini): sempre dalla rete
const GTV = "cv-gtv-1";   // file pesanti di GTVenice: modelli 3D, animazioni e librerie (una volta sola; la versione è nell'indirizzo)
const VM = /(^|\.)venicemaps\.it$/.test(self.location.hostname);   // qui l'app si chiama VeniceMaps (12.1)
const C = "unclick-v735", LIB = "cv-lib-1", MAP = "cv-map-1", DATA = "cv-data-1";
const SHELL = ["index.html", "v-logo.webp", "servizi.html", "food.html", "barketplace.html", "manutenzione.html", "officina.js", "notte.js", "navvista.js", "nomi.js", "percorso.js", "stazione.js", "barche-nuove.js", "riprendi.js", "facciate.js", "pavimento.js", "portici.js", "sottoportici.js", "statue.js", "mestre.js", "facciate.webp", "ristorazione.js", "dove.js", "giro.js", "lettere.webp", "clickvenice-nome.webp", "mezzi/battello.webp", "mezzi/nave-grande.webp", "mezzi/nave-piccola.webp", "mezzi/stadio.webp", "mezzi/bus.webp", "mezzi/treno.webp", "mezzi/aereo.webp", "mezzi/taxi.webp", "mezzi/auto.webp", "mezzi/barca.webp", "mezzi/camion.webp", "mezzi/taxi-acqueo.webp", "app-maps.webp", "v-192.png", "v-favicon.png", "app-apps.webp", "app-move.webp", "app-fish.webp", "app-business.webp", "exo2.woff2", "app-meteo.webp", "app-market.webp", "app-game.webp", "garage.js", "bug.js", "correzioni.js", "esplora.js", "ponti-grandi.js", "ponti-veri.js", "scatola.js", "memoria.js", "amici.js", "installa.html", "battle.html", "stili-case.js", "acqua-poligoni.js", "acqua-worker.js", "orari.js", "orari-worker.js", "vendor/polygon-clipping.js", "officina.webmanifest", "officina-192.png", "officina-512.png", "officina-apple.png", "app.js", "vendor/three.module.min.js", "app.css", "manifest.webmanifest", "beta.webmanifest", "icon-192.png", "icon-512.png", "logo.webp", "logo-mark.webp", "barketplace.webp", "logo-tab.png", "food-tab.png", "food-smoke.png", "food-logo.webp", "srv-phone.png", "srv-hand.png", "logo-word.webp", "ta-logo.webp", "catalogo-barche.json", "splash.jpg", "apple-touch-icon.png", "icon-maskable.png", "assist.json", "fermate.json", "velox.json", "cantieri.json", "stadio.json", "rotte-lavoro.json", "rive-diporto.json", "civici.json", "dati/velocita-laguna.png"];
// solo per il gioco (16.3): si scaricano aprendolo la prima volta (`precache-gtv`), poi si aggiornano con le altre
const GIOCO = ["gtvenice.html", "gtvenice.js", "strade.js", "tram.js", "animali.js", "mirini.js", "copie.js", "bici.js", "posizione.js", "partita.js", "bottazzo.js", "mezzi-actv.js", "persone.js", "yacht.js", "duello.js", "negozio.js", "mappa.js", "online.js", "cinema.js", "barche3d.js", "gtvenice.webmanifest", "gtvenice-192.png", "gtvenice-512.png", "gtvenice-maskable.png", "gtvenice-apple.png"];
// impronte dei file (strumenti/impronte.py, lanciato da pagine.py): un file uguale a quello già sul telefono si copia, non si riscarica
const IMP_C = "unclick-v735", IMP = {"index.html":"75d47169260f","v-logo.webp":"9a9a7e98a1e5","servizi.html":"0a62210feb97","food.html":"16d203e30474","barketplace.html":"ef3b1c84c755","manutenzione.html":"9c3fa692e604","officina.js":"3b6847707520","notte.js":"17fc009b71ff","navvista.js":"a1e97df5f099","nomi.js":"645b31ea041f","percorso.js":"331715dc2f0d","stazione.js":"a818baa7f343","barche-nuove.js":"8ec86731cfed","riprendi.js":"9ae4f0c4e52c","facciate.js":"cb0dd3a31059","pavimento.js":"72618d174a3e","portici.js":"142460826405","sottoportici.js":"de810819ab8f","statue.js":"3daa242a3bd0","mestre.js":"100932061516","facciate.webp":"21a5110bbee4","ristorazione.js":"8d4567fe2b07","dove.js":"d763b69c2135","giro.js":"cb4887601e01","lettere.webp":"39dc7306ae6c","clickvenice-nome.webp":"06eadf8534a5","mezzi/battello.webp":"87a2bc2faf1b","mezzi/nave-grande.webp":"4adbc3e489bd","mezzi/nave-piccola.webp":"5d321b293921","mezzi/stadio.webp":"f66557c92151","mezzi/bus.webp":"573199d9cdbd","mezzi/treno.webp":"da69fe07f808","mezzi/aereo.webp":"60d1d70e5256","mezzi/taxi.webp":"b7e6aed77dae","mezzi/auto.webp":"ec9aaa3fe22e","mezzi/barca.webp":"2fed818d5fad","mezzi/camion.webp":"3b184d1935cd","mezzi/taxi-acqueo.webp":"deb8f5774a0c","app-maps.webp":"857dbb6989b3","v-192.png":"aba43556047b","v-favicon.png":"5c9094e281da","app-apps.webp":"05d32077c948","app-move.webp":"57bf65ee1480","app-fish.webp":"cf4c7b8f3bb4","app-business.webp":"beea3c8cc5c9","exo2.woff2":"40cf0e7450e4","app-meteo.webp":"944287cc0283","app-market.webp":"14d275efa59c","app-game.webp":"a60eb0f72b19","garage.js":"555bd5f87502","bug.js":"c08f3099e22c","correzioni.js":"7c4c78063c5d","esplora.js":"bab24d45f579","ponti-grandi.js":"c4c9b315336c","ponti-veri.js":"f957626af3b4","scatola.js":"9b9c7b5dd432","memoria.js":"be2d36535824","amici.js":"aea2ad4c9803","installa.html":"92561214cbd6","battle.html":"6f8158aebdfa","stili-case.js":"a73e6c189571","acqua-poligoni.js":"986e4758f25b","acqua-worker.js":"5a7b0d67c62a","orari.js":"0c8ece5b241d","orari-worker.js":"eba9a4cabfab","vendor/polygon-clipping.js":"34dadea0e652","officina.webmanifest":"c4079c5f738d","officina-192.png":"27e2deff11d4","officina-512.png":"f64924d8cdf1","officina-apple.png":"f651a41390c4","app.js":"126e7b698d52","vendor/three.module.min.js":"3e690ac7d180","app.css":"d6ab4523d038","manifest.webmanifest":"29bc793c2bc4","beta.webmanifest":"042b113dae15","icon-192.png":"2275654a55aa","icon-512.png":"b7780c0c2410","logo.webp":"b24b5293a869","logo-mark.webp":"f8409d811727","barketplace.webp":"24201279508c","logo-tab.png":"f45f1ce4d167","food-tab.png":"6bb2b7e196d7","food-smoke.png":"7a4de5f882ee","food-logo.webp":"6870c2e77153","srv-phone.png":"ca3e4b615c1e","srv-hand.png":"4abff266719d","logo-word.webp":"d0da3846a981","ta-logo.webp":"4f0c942c4885","catalogo-barche.json":"cc95e73c2a59","splash.jpg":"a0ac47560cdf","apple-touch-icon.png":"b3af91429c6a","icon-maskable.png":"29b72c07afca","assist.json":"b143c1bd6be7","fermate.json":"e90bc69adbb3","velox.json":"3627568e0de7","cantieri.json":"224567f9f369","stadio.json":"134e239a3e59","rotte-lavoro.json":"858ee934b6f1","rive-diporto.json":"7096f6790b0d","civici.json":"5a0c4b6965e8","dati/velocita-laguna.png":"ce8e499e1ba2","gtvenice.html":"1da2ad2f77c3","gtvenice.js":"e9a2d4d3d833","strade.js":"ec86179ab51d","tram.js":"8146f0f25a1e","animali.js":"746958ba62c0","mirini.js":"ee112e1862ad","copie.js":"b1f08d221eb6","bici.js":"95bd43d8fd28","posizione.js":"f6f4148f51bb","partita.js":"7a77ab34cb68","bottazzo.js":"8ee3db0b0134","mezzi-actv.js":"9938a6f23c90","persone.js":"76b84a5f8c47","yacht.js":"3e9c737f54b2","duello.js":"28db16d1e5be","negozio.js":"c0f53f60fcdf","mappa.js":"2d0aeef95265","online.js":"aab579bf2767","cinema.js":"28a92cbef14b","barche3d.js":"68b5b751bffb","gtvenice.webmanifest":"d58b669aecf6","gtvenice-192.png":"7cedfc0b69ad","gtvenice-512.png":"34da50a46106","gtvenice-maskable.png":"e1d8a27613c9","gtvenice-apple.png":"fdc1d7f1bd09"};
const KEEP = [C, LIB, MAP, DATA, GTV];
// installazione tollerante: ogni file si salva da solo (con addAll bastava un file non scaricato, per esempio con la rete debole del telefono,
// per far fallire tutta la versione nuova e restare bloccati su quella vecchia); quelli mancanti li prende dalla rete la fetch qui sotto
const impronta = async r => [...new Uint8Array(await crypto.subtle.digest("SHA-256", await r.arrayBuffer()))].slice(0, 6).map(b => b.toString(16).padStart(2, "0")).join("");
async function salva(c, u, vecchie){
  const h = IMP_C === C ? IMP[u] : null;   // impronte di un'altra versione: si riscarica tutto come prima
  if (h) for (const k of vecchie) try { const o = await k.match(u); if (o && await impronta(o.clone()) === h) { await c.put(u, o); return "uguale"; } } catch (_) {}
  for (let n = 0; n < 2; n++) try { const r = await fetch(new Request(n && h ? u + "?i=" + h : u, { cache: "reload" }));
    if (r.ok && (n || !h || await impronta(r.clone()) === h)) { await c.put(u, r); return "nuovo"; } } catch (_) {}   // la prima volta il sito può dare ancora il file vecchio
  return "manca";
}
async function salvaTutti(c, L, vecchie){ let i = 0; const E = {}; await Promise.all(Array.from({ length: 6 }, async () => { while (i < L.length) { const r = await salva(c, L[i++], vecchie); E[r] = (E[r] || 0) + 1; } })); return E; }
const SOLO = /(^|\.)venicegame\.com$/.test(self.location.hostname);   // lì c'è solo il gioco
const giocato = async () => SOLO || !!(await (await caches.open(GTV)).keys()).find(r => /\/marinaio\.glb/.test(r.url));
// la versione nuova aspetta: la fa entrare app.js («attiva») appena non si sta usando l'app, o da sola quando l'app è chiusa. Chi viene da prima della 16.3 non sa chiederlo: entra subito
self.addEventListener("install", e => { e.waitUntil((async () => {
  const K = (await caches.keys()).filter(k => /^unclick-/.test(k) && k !== C).sort().reverse(), c = await caches.open(C), vecchie = [c].concat(await Promise.all(K.map(k => caches.open(k))));
  const E = await salvaTutti(c, (await giocato()) ? SHELL.concat(GIOCO) : SHELL, vecchie); let sa = false; for (const k of vecchie) if (k !== c && await k.match("__calma")) sa = true;
  await c.put("__calma", new Response(JSON.stringify(E))); if (!sa) await self.skipWaiting();
})()); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => !KEEP.includes(x) && !x.startsWith("genera-video-")).map(x => caches.delete(x)))).then(() => self.clients.claim())); });

const SLOW_DATI = /[?&]tipo=(canali|ponti|pontili|fondali|fondogrid|bricole|locali)\b/;
async function cacheFirst(cache, req){
  const c = await caches.open(cache), hit = await c.match(req); if (hit) return hit;
  const r = await fetch(req); if (r.ok || r.type === "opaque") c.put(req, r.clone()).catch(() => {}); return r;
}
async function staleWhileRevalidate(cache, req, ev){
  const c = await caches.open(cache), hit = await c.match(req);
  const net = fetch(req).then(r => { if (r.ok) c.put(req, r.clone()).catch(() => {}); return r; });
  if (hit){ ev.waitUntil(net.catch(() => {})); return hit; }
  return net;
}
self.addEventListener("fetch", e => {
  const req = e.request; if (req.method !== "GET") return;
  const u = new URL(req.url);
  if (u.origin === location.origin){
    if (/\/generavideo(\/|$)/.test(u.pathname)) return;   // Genera Video: app a sé, col suo service worker
    // l'app stessa: dalla memoria (nuova versione = nuovo service worker che riscarica tutto)
    // ogni app ha la sua pagina: clickvenice.com/servizi → servizi.html; tutto il resto → index.html (Naviga)
    if (req.mode === "navigate") { const pg = (u.pathname.split("/").pop() || "").replace(/\.html$/, ""), file = ["servizi", "food", "barketplace", "manutenzione", "installa", "gtvenice", "battle"].includes(pg) ? pg + ".html" : "index.html";
      e.respondWith(caches.match(file, { cacheName: C }).then(r => r || fetch(req))); return; }
    const name = u.pathname.split("/").pop();
    if (SHELL.includes(name) || GIOCO.includes(name)) { e.respondWith(caches.open(C).then(c => c.match(name)).then(r => r || fetch(req).then(n => { if (n.ok) caches.open(C).then(c => c.put(name, n.clone())); return n; }))); return; }
    // GTVenice: modelli e animazioni dal telefono (cambiano solo col ?v= nell'indirizzo); librerie dal telefono, aggiornate in sottofondo
    if (/\/gtvenice\/[^/]+$/.test(u.pathname)) { e.respondWith(cacheFirst(GTV, req)); return; }
    if (/\/vendor\/[^/]+$/.test(u.pathname)) { e.respondWith(staleWhileRevalidate(GTV, req, e)); return; }
    // altre pagine (es. strumenti): sempre la versione nuova se c'è rete
    if (/\.html$/.test(name)) { e.respondWith(fetch(req).then(r => { const cp = r.clone(); caches.open(DATA).then(c => c.put(req, cp)); return r; }).catch(() => caches.match(req))); return; }
    e.respondWith(staleWhileRevalidate(DATA, req, e)); return;
  }
  // libreria della mappa (MapLibre) da unpkg / cdnjs: la versione è nell'indirizzo, non cambia mai
  if (/^(unpkg\.com|cdnjs\.cloudflare\.com)$/.test(u.hostname) && /maplibre/.test(u.pathname)) { e.respondWith(cacheFirst(LIB, req)); return; }
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) { e.respondWith(cacheFirst(LIB, req)); return; }   // il font dopo la prima volta arriva dal telefono
  // mappa di base: stile e indice si aggiornano in sottofondo, tessere caratteri e icone restano salvate
  if (u.hostname === "tiles.openfreemap.org") {
    if (/\/styles\/|\/planet$|\.json$/.test(u.pathname)) e.respondWith(staleWhileRevalidate(MAP, req, e));
    else e.respondWith(cacheFirst(MAP, req));
    return;
  }
  // dati che cambiano di rado dal nostro server
  // canali, ponti, pontili, fondali, bricole, locali e negozi non cambiano: sempre dal telefono; si riscaricano una volta al mese insieme alla mappa (precache-data con force)
  if (/supabase\.co$/.test(u.hostname) && ((/\/functions\/v1\/dati$/.test(u.pathname) && SLOW_DATI.test(u.search)) || /\/functions\/v1\/negozi$/.test(u.pathname))) { e.respondWith(cacheFirst(DATA, req)); return; }
});

// mappa di Venezia e della laguna salvata in anticipo (chiesta dall'app, di solito solo col Wi-Fi)
const lon2x = (lon, z) => Math.floor((lon + 180) / 360 * 2 ** z);
const lat2y = (lat, z) => { const r = lat * Math.PI / 180; return Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * 2 ** z); };
const AREE = [
  { z: [8, 13], b: [11.95, 45.12, 12.80, 45.68] },   // tutta la laguna e dintorni
  { z: [14, 14], b: [12.15, 45.18, 12.62, 45.56] },
  { z: [15, 16], b: [12.28, 45.395, 12.45, 45.50] }  // centro storico, Giudecca, Lido nord, Murano, San Michele
];
// pacchetto iniziale: solo il centro storico (dove ci sono i 3D), pochi MB
const STARTER = [
  { z: [10, 13], b: [12.29, 45.42, 12.37, 45.45] },
  { z: [14, 14], b: [12.30, 45.425, 12.36, 45.448] }
];
let PRE = null;
async function tell(msg){ (await self.clients.matchAll({ includeUncontrolled: true })).forEach(c => c.postMessage(msg)); }
async function precacheMap(style, starter){
  if (PRE) return; PRE = { fatte: 0, tot: 0 }; const tell2 = m => tell(starter ? Object.assign(m, { starter: true }) : m);
  try{
    const c = await caches.open(MAP), urls = new Set([style]);
    const st = await (await cacheFirst(MAP, new Request(style))).clone().json();
    if (st.sprite) [".json", ".png", "@2x.json", "@2x.png"].forEach(x => urls.add(st.sprite + x));
    if (st.glyphs) { const fonts = new Set(); (st.layers || []).forEach(l => ((l.layout || {})["text-font"] || []).forEach(f => typeof f === "string" && fonts.add(f)));
      fonts.forEach(f => ["0-255", "256-511", "8192-8447"].forEach(r => urls.add(st.glyphs.replace("{fontstack}", encodeURIComponent(f)).replace("{range}", r)))); }
    for (const s of Object.values(st.sources || {})) {
      let tiles = s.tiles; if (!tiles && s.url) { const tj = await (await cacheFirst(MAP, new Request(s.url))).clone().json(); tiles = tj.tiles; urls.add(s.url); }
      if (!tiles || !tiles[0]) continue; const t = tiles[0], maxz = s.maxzoom || 14;
      (starter ? STARTER : AREE).forEach(a => { for (let z = a.z[0]; z <= Math.min(a.z[1], maxz); z++) {
        for (let x = lon2x(a.b[0], z); x <= lon2x(a.b[2], z); x++) for (let y = lat2y(a.b[3], z); y <= lat2y(a.b[1], z); y++) urls.add(t.replace("{z}", z).replace("{x}", x).replace("{y}", y)); } });
    }
    const L = [...urls]; PRE.tot = L.length; let i = 0, ultimo = 0;
    const lavora = async () => { while (i < L.length) { const u = L[i++];
      try { if (!(await c.match(u))) { const r = await fetch(u); if (r.ok) await c.put(u, r); } } catch (_) {}
      PRE.fatte++; if (Date.now() - ultimo > 1500) { ultimo = Date.now(); tell2({ t: "precache", fatte: PRE.fatte, tot: PRE.tot }); } } };
    await Promise.all(Array.from({ length: 6 }, lavora));
    tell2({ t: "precache", fatte: PRE.tot, tot: PRE.tot, fine: true });
  } catch (err) { tell2({ t: "precache", errore: String(err) }); }
  PRE = null;
}
self.addEventListener("message", e => {
  const d = e.data || {};
  if (d.t === "precache" && d.style) e.waitUntil(precacheMap(d.style, !!d.starter));
  if (d.t === "precache-data" && Array.isArray(d.urls)) e.waitUntil(caches.open(DATA).then(c => Promise.all(d.urls.map(u => (d.force ? Promise.resolve(null) : c.match(u)).then(h => h || fetch(u, { cache: "no-store" }).then(r => r.ok && c.put(u, r))).catch(() => {})))));   // force: riscarica (aggiornamento del mese); se la rete manca resta il vecchio
  if (d.t === "attiva") e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(L => { if (!L.some(c => c.visibilityState === "visible" && !(e.source && c.id === e.source.id))) return self.skipWaiting(); }));   // mai sotto le mani di un'altra scheda aperta
  if (d.t === "precache-gtv") e.waitUntil(caches.open(C).then(async c => { const M = []; for (const u of GIOCO) if (!(await c.match(u))) M.push(u); return salvaTutti(c, M, []); }));
  if (d.t === "precache-gtv" && Array.isArray(d.urls)) e.waitUntil(caches.open(GTV).then(c => Promise.all(d.urls.map(u => c.match(u).then(h => h || fetch(u).then(r => r.ok && c.put(u, r))).catch(() => {})))));
  if (d.t === "svuota") e.waitUntil(Promise.all([LIB, MAP, DATA, GTV].map(n => caches.delete(n))).then(() => tell({ t: "svuotato" })));
});

self.addEventListener("push", e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.title || (VM ? "VeniceMaps" : "clickVenice"), {
    body: d.body || "", tag: d.tag || "unclick", renotify: true,
    icon: VM ? "v-192.png?v=2" : "icon-192.png", badge: VM ? "v-192.png?v=2" : "icon-192.png",
    data: { url: d.url || "./index.html" }
  }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const u = (e.notification.data && e.notification.data.url) || "./index.html";
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(cs => {
    for (const c of cs) { if ("focus" in c) { c.navigate && c.navigate(u); return c.focus(); } }
    if (clients.openWindow) return clients.openWindow(u);
  }));
});
