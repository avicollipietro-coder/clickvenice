/* percorso.js = PERC: come si disegna il percorso sulla mappa (15.4, richiesta di Pietro del 01/01/2027).
   ACQUA (`route-water-*`) = scia: alone turchese morbido + anima bianca tratteggiata che scorre verso la destinazione.
   TERRA (`route-walk-*`)  = orme: coppie di impronte (sinistra e destra sfalsate) lungo calli e fondamente + una linea guida quasi invisibile.
   PONTI: dove c'è un ponte in 3D le orme a terra si interrompono e proseguono SOPRA i gradini (mesh three.js nel livello `sal3d`), mai sotto.
   Script normale, prima di app.js. Tutto quello che si può regolare sta in PERC.cfg. */
window.PERC = (() => {
const cfg = {
  // ---- a piedi
  orme: {
    misura: 1.35,            // GRANDEZZA delle orme (1 = coppia di 30 × 19 px; 1.7 = più grandi)
    passo: 42,               // DISTANZA tra una coppia e la successiva, in px (`symbol-spacing`)
    colore: "#1E293B", bordo: "rgba(255,255,255,.8)",              // COLORE di giorno e bordo chiaro (marrone cuoio: "#6b4226")
    notte: "#eef3fa", bordoNotte: "rgba(8,20,32,.75)",             // di notte la terra è scura: orme chiare col bordo scuro
    guida: "#df5a45", guidaOp: .15, guidaW: 5,                     // linea sottile sotto le orme
  },
  // ---- in barca
  scia: {
    alone: "#00d2ff", aloneOp: .8, aloneW: 10, blur: 4,
    anima: "#ffffff", animaW: 4, tratto: [.5, 2],                  // tratto e vuoto, in larghezze della linea
    velox: true,             // nei tratti col velox l'alone resta giallo
    limiti: false,           // true = alone coi colori dei limiti di velocità, come prima
    giro: 1100,              // ms per avanzare di un tratto (più basso = scorre più in fretta)
  },
};
const FC = f => ({ type: "FeatureCollection", features: f || [] }), LINEA = (c, p) => ({ type: "Feature", properties: p || {}, geometry: { type: "LineString", coordinates: c } });
const ACQUA = ["route-water-glow", "route-water-velox", "route-water-core"], TERRA = ["route-walk-line", "route-walk-steps"], IMG = "route-walk-orme", LW = 30, LH = 19;
let m = null, notte = null, vis = true, acqua = [], terra = [], chiave = "", giro = 0;

/* ---------- creazione, aggiornamento, rimozione: si possono richiamare quante volte si vuole ---------- */
const sorgente = (id, opt) => { if (!m.getSource(id)) m.addSource(id, Object.assign({ type: "geojson", data: FC() }, opt)); };
const strato = (L, prima) => { if (!m.getLayer(L.id)) m.addLayer(L, prima && m.getLayer(prima) ? prima : undefined); };
const dati = (id, f) => { const s = m && m.getSource(id); if (s) s.setData(FC(f)); };
function togli(strati, sorg){ if (!m) return; strati.forEach(id => { if (m.getLayer(id)) m.removeLayer(id); }); sorg.forEach(id => { if (m.getSource(id)) m.removeSource(id); }); }

// più piccole da lontano, più grandi nel navigatore (da 21 in su), dove si guardano di sbieco
const ZM = [[13, .7], [16, .8], [18, .95], [20, 1], [21, 1.7]];
const spazio = z => cfg.orme.passo * (z >= 21 ? 1.7 : 1), spazioExp = () => ["step", ["zoom"], spazio(0), 21, spazio(21)];
const misura = z => { let k = ZM[0][1]; for (let i = 1; i < ZM.length; i++){ const [a, p] = ZM[i - 1], [b, q] = ZM[i]; if (z >= a) k = p + (q - p) * Math.min(1, (z - a) / (b - a)); } return k * cfg.orme.misura; };
const misuraExp = () => ["interpolate", ["linear"], ["zoom"], ...ZM.flatMap(([z, k]) => [z, k * cfg.orme.misura])];

// una coppia di orme viste dall'alto, rivolta verso destra (= direzione della linea): piede sinistro dietro, destro avanti
function disegnaOrme(scala){
  const c = document.createElement("canvas"), g = c.getContext("2d"), N = !!notte, O = cfg.orme; c.width = LW * scala; c.height = LH * scala; g.scale(scala, scala); g.lineJoin = "round";
  const piede = (x, y, s) => { const p = new Path2D();   // s = -1 sinistro, 1 destro: l'arco del piede guarda l'altro
    p.moveTo(x + 5.2, y - 2.5 * 1); p.bezierCurveTo(x + 7.6, y - 3, x + 11.6, y - 3.1 + s * .5, x + 12.3, y + s * -.5); p.bezierCurveTo(x + 12.6, y + 2.2, x + 9, y + 3 - s * .2, x + 5.2, y + 1.9); p.bezierCurveTo(x + 4.7, y + .9, x + 4.7, y - 1.6, x + 5.2, y - 2.5); p.closePath();
    p.moveTo(x + 3.7, y - 1.9); p.bezierCurveTo(x - .3, y - 2.7, x - .3, y + 2.4, x + 3.7, y + 1.7); p.bezierCurveTo(x + 4, y + .6, x + 4, y - .8, x + 3.7, y - 1.9); p.closePath(); return p; };
  const P = [piede(1.6, 5, -1), piede(16, 14, 1)];
  g.strokeStyle = N ? O.bordoNotte : O.bordo; g.lineWidth = 2.6; P.forEach(p => g.stroke(p)); g.fillStyle = N ? O.notte : O.colore; P.forEach(p => g.fill(p)); return c;
}
function immagine(){ const S = 4, c = disegnaOrme(S), d = c.getContext("2d").getImageData(0, 0, c.width, c.height); m.hasImage(IMG) ? m.updateImage(IMG, d) : m.addImage(IMG, d, { pixelRatio: S }); if (D3.mat) tex3d(); }

function creaAcqua(){ const S = cfg.scia, L = { "line-cap": "round", "line-join": "round" };
  sorgente("route-water", { tolerance: .1 }); sorgente("route-water-vx", { tolerance: .1 });
  const alone = (id, source, col, op) => strato({ id, type: "line", source, filter: ["==", ["get", "k"], "a"], layout: { ...L }, paint: { "line-color": col, "line-width": S.aloneW, "line-blur": S.blur, "line-opacity": op } });
  alone(ACQUA[0], "route-water", ["coalesce", ["get", "c"], S.alone], S.limiti ? .8 : S.aloneOp); alone(ACQUA[1], "route-water-vx", ["coalesce", ["get", "c"], "#ffd400"], .95);
  strato({ id: ACQUA[2], type: "line", source: "route-water", filter: ["==", ["get", "k"], "l"], layout: { ...L }, paint: { "line-color": S.anima, "line-width": S.animaW, "line-dasharray": S.tratto } }); }
function creaTerra(){ const O = cfg.orme, prima = sotto();
  sorgente("route-walk", { tolerance: 0 }); immagine();
  strato({ id: TERRA[0], type: "line", source: "route-walk", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": O.guida, "line-width": O.guidaW, "line-opacity": O.guidaOp } }, prima);
  strato({ id: TERRA[1], type: "symbol", source: "route-walk", layout: { "symbol-placement": "line", "symbol-spacing": spazioExp(), "icon-image": IMG, "icon-size": misuraExp(),
    "icon-rotate": 180,   // la linea è data dalla destinazione verso di te (così camminando le orme già disegnate non slittano)
    "icon-rotation-alignment": "map", "icon-pitch-alignment": "map", "icon-keep-upright": false, "icon-allow-overlap": true, "icon-ignore-placement": true, "icon-padding": 0 }, paint: {} }, prima); }
// i simboli non tengono conto della profondità: vanno sotto il primo strato delle case in 3D, ma sopra la foto satellitare quando è accesa
function sotto(){ const O = m.getLayersOrder(); if (typeof mapMode !== "undefined" && mapMode === "sat") return m.getLayer("route-case") ? "route-case" : undefined; return O.find(id => m.getLayer(id).type === "fill-extrusion" || /^(facase|sal3d|nvcase)$/.test(id)); }
function ordina(){ if (!m || !m.getLayer(TERRA[1])) return; const b = sotto(); if (!b) return; const O = m.getLayersOrder(), i = O.indexOf(b), w = TERRA.map(id => O.indexOf(id)), sat = O.indexOf("sat"), suSat = typeof mapMode !== "undefined" && mapMode === "sat"; if (w.some(k => k > i || (suSat && k < sat))) TERRA.forEach(id => m.moveLayer(id, b)); }

function installa(mappa){ m = mappa; notte = typeof NIGHT !== "undefined" && NIGHT; chiave = ""; creaAcqua(); creaTerra(); mostra(vis); if (acqua.length) dati("route-water", acqua); terraFai(true); }
function rimuovi(che){ if (che !== "terra"){ ferma(); togli(ACQUA, ["route-water", "route-water-vx"]); acqua = []; } if (che !== "acqua"){ togli(TERRA, ["route-walk"]); if (m && m.hasImage(IMG)) m.removeImage(IMG); via3d(); terra = []; chiave = ""; } }
function mostra(v, che){ vis = v; if (!m) return; [...(che === "terra" ? [] : ACQUA), ...(che === "acqua" ? [] : TERRA)].forEach(id => { if (m.getLayer(id)) m.setLayoutProperty(id, "visibility", v ? "visible" : "none"); }); if (D3.mesh && che !== "acqua") D3.mesh.visible = v; if (v) parti(); }
// dopo aver cambiato PERC.cfg: ridisegna con i valori nuovi
function aggiorna(){ const M = m, a = acqua, t = terra, vx = M && M.getSource("route-water-vx") && ultimoVx; rimuovi(); m = M; acqua = a; terra = t; installa(M); if (vx) dati("route-water-vx", vx); parti(); }

/* ---------- acqua ---------- */
let ultimoVx = [];
const rovescia = c => c.slice().reverse();
// coords = [[lng, lat]…] da te alla destinazione; pezzi = tratti coi colori dei limiti (si usano solo con `limiti`); vx = tratti col velox
function setAcqua(coords, pezzi, vx){ if (!m) return; acqua = coords && coords.length > 1 ? [LINEA(rovescia(coords), { k: "l" }), ...(cfg.scia.limiti && pezzi ? pezzi.map(q => LINEA(q.geometry.coordinates, { k: "a", c: q.properties.c })) : [LINEA(coords, { k: "a" })])] : [];
  ultimoVx = acqua.length && cfg.scia.velox ? (vx || []).map(v => LINEA(v.c, { k: "a", c: v.col })) : []; dati("route-water", acqua); dati("route-water-vx", ultimoVx); acqua.length ? parti() : ferma(); }
/* Scorrimento: `line-dasharray` passa tra FR valori quasi uguali ([.5, 2], [.5, 2.0001]…). MapLibre tiene il disegno di ogni tratteggio in una riga del suo atlante:
   qui ogni riga è la stessa girata di 1/FR, così il trattino tondo scorre davvero. Aggiungere uno zero davanti, come si fa di solito, con `line-cap: round` lascia un puntino fermo. */
const FR = 12; let atl = null;
const fase = i => { const T = cfg.scia.tratto; return i ? [T[0], +(T[1] + i * 1e-4).toFixed(4)] : T; };
function atlante(){ const A = m.style && m.style.lineAtlas; if (!A || !A.data || typeof A.getDash !== "function") return false; if (atl === A && A._perc === fase(1).join()) return true;
  for (let i = 1; i < FR; i++){ const r0 = A.nextRow, d = A.getDash(fase(i), true); if (!d) return false; if (A.nextRow === r0) continue;
    const s = Math.round(A.width * i / FR); for (let r = r0; r < A.nextRow; r++){ const q = A.data.slice(r * A.width, (r + 1) * A.width); for (let x = 0; x < A.width; x++) A.data[r * A.width + x] = q[(x + s) % A.width]; } }   // linea rovesciata: verso la destinazione = indietro
  A.dirty = true; A._perc = fase(1).join(); atl = A; return true; }
const fermo = () => !acqua.length || !vis || !m || !m.getLayer(ACQUA[2]) || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
let t0 = 0, fr = -1, lenti = 0;
function passo(t){ giro = 0; if (fermo()) return; const k = Math.floor(t / cfg.scia.giro * FR) % FR, dt = t - t0; 
  if (k !== fr && !document.hidden){ lenti = dt > 260 ? lenti + 1 : Math.max(0, lenti - 1); t0 = t; fr = k; try{ m.setPaintProperty(ACQUA[2], "line-dasharray", fase(k), { validate: false }); }catch(e){ return; } }
  if (lenti > 20) return;   // telefono in affanno: la scia resta ferma
  giro = requestAnimationFrame(passo); }
function parti(){ if (giro || fermo() || lenti > 20) return; let ok = false; try{ ok = atlante(); }catch(e){} if (ok) giro = requestAnimationFrame(t => { t0 = t; passo(t); }); }
function ferma(){ if (giro) cancelAnimationFrame(giro); giro = 0; fr = -1; }

/* ---------- terra ---------- */
// linee = [[[lng, lat]…]…] nella direzione di marcia
function setTerra(linee){ terra = (linee || []).filter(l => l && l.length > 1); terraFai(); }
const in3d = () => { try{ return !!SAL.T && !!SAL.scene && salVisible(); }catch(e){ return false; } };
// ponti in 3D che ci sono adesso: centro, asse, mezza lunghezza, mezza larghezza, quota del piano lungo l'asse
function ponti(){ const B = []; if (!in3d()) return B;
  if (PONTI.g && PONTI.g.visible) for (const p of PONTI.lista || []){ const L = p.L + .6, F = p.e ? PTG.forma(p.e) : ptForma(L, p.k), a = p.b * Math.PI / 180; B.push({ m: p.m, u: [Math.sin(a), Math.cos(a)], hl: L / 2, hw: (p.e ? p.e.W : p.cw || PT_W) / 2, y: x => F.top(x) * (p.hk || 1) }); }
  // ponti grandi fatti uno per uno (Rialto, Accademia, Scalzi, Costituzione…): le lastre del piano
  const G = {}; for (const s of window.SAL_SLABS || []) if (s.br && s.br !== "p" && s.br !== "ap" && !s.hard) (G[s.br] = G[s.br] || []).push(s);
  for (const k in G){ const Q = G[k].map(s => { const a = s.out * Math.PI / 180; return { m: [vdE(s.lng), vdN(s.lat)], u: [Math.sin(a), Math.cos(a)], hl: s.hl, hw: s.hw, top: s.top }; }); let e0 = 1e9, e1 = -1e9, n0 = 1e9, n1 = -1e9; Q.forEach(q => { const r = q.hl + q.hw; e0 = Math.min(e0, q.m[0] - r); e1 = Math.max(e1, q.m[0] + r); n0 = Math.min(n0, q.m[1] - r); n1 = Math.max(n1, q.m[1] + r); }); B.push({ Q, m: [(e0 + e1) / 2, (n0 + n1) / 2], r: Math.hypot(e1 - e0, n1 - n0) / 2 }); }
  return B; }
const LAT = 2.5;   // quanto la linea può passare di fianco al ponte (le due mappe non combaciano al centimetro): viene riportata sui gradini
function sulPonte(b, e, n){
  if (!b.Q){ const de = e - b.m[0], dn = n - b.m[1], x = de * b.u[0] + dn * b.u[1], z = de * b.u[1] - dn * b.u[0]; if (Math.abs(x) > b.hl || Math.abs(z) > b.hw + LAT) return null; const w = Math.max(0, b.hw - .95), q = Math.max(-w, Math.min(w, z)); return { e: b.m[0] + b.u[0] * x + b.u[1] * q, n: b.m[1] + b.u[1] * x - b.u[0] * q, h: b.y(x), x }; }
  let best = null; for (const q of b.Q){ const de = e - q.m[0], dn = n - q.m[1], x = de * q.u[0] + dn * q.u[1], z = de * q.u[1] - dn * q.u[0]; if (Math.abs(x) > q.hl + .05) continue; const o = Math.max(0, Math.abs(z) - q.hw); if (o > LAT || (best && o > best.o + .01) || (best && Math.abs(o - best.o) <= .01 && q.top < best.h)) continue; const w = Math.max(0, q.hw - .9), c = Math.max(-w, Math.min(w, z)); best = { o, e: q.m[0] + q.u[0] * x + q.u[1] * c, n: q.m[1] + q.u[1] * x - q.u[0] * c, h: q.top }; }
  return best; }
// divide una linea in pezzi a terra e pezzi sui ponti
function dividi(l, B){ const P = l.map(c => [vdE(c[0]), vdN(c[1])]), R = []; let cur = { b: null, p: [] };
  const metti = (b, q) => { if (b !== cur.b){ if (cur.p.length) R.push(cur); const u = cur.p[cur.p.length - 1]; cur = { b, p: u ? [{ e: u.e, n: u.n, h: b ? .02 : 0, x: q.x }] : [] }; } cur.p.push(q); };
  for (let i = 0; i < P.length; i++){ if (!i){ metti(null, { e: P[0][0], n: P[0][1], h: 0 }); continue; }
    const a = P[i - 1], c = P[i], dx = c[0] - a[0], dy = c[1] - a[1], L = Math.hypot(dx, dy); if (L < .01) continue;
    const V = B.filter(b => { const t = Math.max(0, Math.min(1, ((b.m[0] - a[0]) * dx + (b.m[1] - a[1]) * dy) / (L * L))); return Math.hypot(a[0] + dx * t - b.m[0], a[1] + dy * t - b.m[1]) < (b.r || b.hl + b.hw + LAT); });
    const n = V.length ? Math.ceil(L / .4) : 1; for (let j = 1; j <= n; j++){ const e = a[0] + dx * j / n, k = a[1] + dy * j / n; let q = null, B1 = null; for (const b of V){ const r = sulPonte(b, e, k); if (r && (!q || r.h > q.h)){ q = r; B1 = b; } } q ? metti(B1, q) : metti(null, { e, n: k, h: 0 }); } }
  if (cur.p.length) R.push(cur);
  // si sale solo se il ponte si attraversa davvero (non passandogli accanto lungo la fondamenta), o se si parte da lì
  const su = (r, i) => { if (!r.b) return false; if (r.b.Q) return Math.max(...r.p.map(q => q.h)) > .9; const X = r.p.map(q => q.x).filter(x => x !== undefined), s = Math.max(...X) - Math.min(...X); return s > r.b.hl * 1.2 || ((i < 2 || i > R.length - 3) && s > r.b.hl * .3); };
  const piani = [], alti = []; let z = []; R.forEach((r, i) => { if (su(r, i)){ if (z.length > 1) piani.push(z); z = [r.p[r.p.length - 1]]; alti.push(r.p); } else z.push(...(z.length ? r.p.slice(1) : r.p)); }); if (z.length > 1) piani.push(z);
  const ll = q => [SAL_O.lng + q.e / VD_KX, SAL_O.lat + q.n / VD_KY]; return { piani: piani.map(p => p.map(ll)), alti }; }
function terraFai(forza){ if (!m || !m.getSource("route-walk")) return; const N = typeof NIGHT !== "undefined" && NIGHT; if (N !== notte){ notte = N; immagine(); forza = true; }
  let B = []; if (terra.length) try{ B = ponti(); }catch(e){ console.warn("percorso: ponti", e); }
  const z = m.getZoom(), k = [terra.length, terra.map(l => l.length + ":" + l[0] + ":" + l[l.length - 1]).join(), B.length, B.reduce((s, b) => s + b.m[0] + (b.hl || 0), 0).toFixed(1)].join("|"), kz = Math.round(z * 8);
  if (forza || k !== chiave){ chiave = k; D3.alti = []; const F = []; for (const l of terra){ const D = B.length ? dividi(l, B) : { piani: [l], alti: [] }; D.piani.forEach(p => F.push(LINEA(rovescia(p)))); D3.alti.push(...D.alti); } dati("route-walk", F); D3.z = null; ordina(); }
  if (D3.z !== kz){ D3.z = kz; orme3d(z); } }
// le orme sui gradini: strisce che seguono la curva del ponte, grandi come quelle a terra
const D3 = { alti: [], mesh: null, mat: null, z: null };
function tex3d(){ const T = SAL.T, t = new T.CanvasTexture(disegnaOrme(6)); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; if (D3.mat.map) D3.mat.map.dispose(); D3.mat.map = t; D3.mat.needsUpdate = true; }
function via3d(){ if (D3.mesh){ if (D3.mesh.parent) D3.mesh.parent.remove(D3.mesh); D3.mesh.geometry.dispose(); D3.mesh = null; } }
function orme3d(z){ via3d(); if (!D3.alti.length) return; const T = SAL.T, mpp = 40075016.7 * Math.cos(SAL_O.lat * Math.PI / 180) / (512 * 2 ** z); if (!D3.mat){ D3.mat = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false }); tex3d(); }
  const lung = Math.min(4.6, Math.max(1.2, LW * misura(z) * mpp)), larg = lung * LH / LW, dist = Math.max(lung * 1.12, Math.min(spazio(z) * 1.3 * mpp, lung * 1.5)), P = [], U = [], I = [], SEG = 12;
  for (const A of D3.alti){ const S = [0]; for (let i = 1; i < A.length; i++) S.push(S[i - 1] + Math.hypot(A[i].e - A[i - 1].e, A[i].n - A[i - 1].n)); const tot = S[S.length - 1]; if (tot < .5) continue;
    const at = s => { s = Math.max(0, Math.min(tot, s)); let i = 1; while (i < S.length - 1 && S[i] < s) i++; const f = (s - S[i - 1]) / (S[i] - S[i - 1] || 1), a = A[i - 1], b = A[i]; return [a.e + (b.e - a.e) * f, a.n + (b.n - a.n) * f, a.h + (b.h - a.h) * f]; };
    const n = Math.max(1, Math.round(tot / dist)), d = tot / n; for (let j = 0; j < n; j++){ const c = (j + .5) * d, v0 = P.length / 3;
      for (let i = 0; i <= SEG; i++){ const s = c + (i / SEG - .5) * lung, p = at(s), a = at(s - .6), b = at(s + .6); let x = b[0] - a[0], y = b[1] - a[1]; const q = Math.hypot(x, y) || 1; x /= q; y /= q; const h = p[2] + .13; 
        P.push(p[0] - y * larg / 2, h, -(p[1] + x * larg / 2), p[0] + y * larg / 2, h, -(p[1] - x * larg / 2)); U.push(i / SEG, 1, i / SEG, 0); if (i){ const k = v0 + i * 2; I.push(k - 2, k - 1, k, k, k - 1, k + 1); } } } }
  if (!P.length) return; const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(U, 2)); g.setIndex(I); D3.mesh = new T.Mesh(g, D3.mat); D3.mesh.name = "route-walk-ponti"; D3.mesh.renderOrder = 5; D3.mesh.frustumCulled = false; D3.mesh.visible = vis; SAL.scene.add(D3.mesh); SAL.O = SAL.O || SAL_O; SAL.any = true; m.triggerRepaint(); }
setInterval(() => { if (!m || window.CV_GTV || document.hidden) return; try{ if (terra.length || D3.mesh) terraFai(); if (acqua.length) parti(); }catch(e){ console.warn("percorso", e); } }, 600);   // ponti arrivati dopo, zoom, notte, satellitare

/* ---------- la stessa cosa sulla tela della mappa dall'alto del navigatore (navvista.js) ---------- */
// righe = [[[x, y]…]…] in px
let orma = null, ormaN = null;
function telaAcqua(g, righe, vx){ const S = cfg.scia, tr = r => { g.beginPath(); r.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); }; g.lineCap = g.lineJoin = "round"; g.setLineDash([]);
  for (const [w, o] of [[S.aloneW + 4, .22], [S.aloneW, .5]]){ g.globalAlpha = o; g.lineWidth = w; for (const r of righe){ g.strokeStyle = r.c || S.alone; tr(r); } } g.globalAlpha = 1; for (const r of vx || []){ g.lineWidth = S.aloneW; g.strokeStyle = r.c || "#ffd400"; tr(r); }
  const w = S.animaW, D = S.tratto.map(x => x * w); g.lineWidth = w; g.strokeStyle = S.anima; g.setLineDash(D); g.lineDashOffset = -performance.now() / S.giro * (D[0] + D[1]) % (D[0] + D[1]); righe.forEach(tr); g.setLineDash([]); g.lineDashOffset = 0; }
function telaTerra(g, righe){ const N = typeof NIGHT !== "undefined" && NIGHT; if (!orma || ormaN !== N){ const k = notte; notte = N; orma = disegnaOrme(4); notte = k; ormaN = N; } const s = .8 * cfg.orme.misura, d = cfg.orme.passo * .95;
  for (const r0 of righe){ const r = rovescia(r0); let resto = d / 2; for (let i = 1; i < r.length; i++){ const a = r[i - 1], b = r[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!L) continue; while (resto <= L){ const f = resto / L; g.save(); g.translate(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f); g.rotate(Math.atan2(a[1] - b[1], a[0] - b[0])); g.drawImage(orma, -LW * s / 2, -LH * s / 2, LW * s, LH * s); g.restore(); resto += d; } resto -= L; } } }
return { cfg, ACQUA, TERRA, installa, rimuovi, aggiorna, mostra, acqua: setAcqua, terra: setTerra, telaAcqua, telaTerra, linee: () => terra, stato: () => ({ acqua: acqua.length, terra: terra.length, ponti: D3.alti.length, anima: !!giro, D3 }) }; })();
