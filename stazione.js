/* stazione.js = STAZ: dentro la stazione di Santa Lucia (richiesta di Pietro del 02/01/2027: «quelli a stazione erano da fare»).
   Atrio con due ingressi dalla scalinata, testa dei binari con le uscite a ovest e a est, otto marciapiedi con le pensiline, tre treni fermi.
   Piante da OpenStreetMap (© contributors, ODbL); a occhio: altezze, botteghe, panche, tabellone. Niente marchi veri.
   La facciata la fa `stzBuild` di app.js, che chiama `STAZ.dentro`. Coordinate locali di `stzBuild`: x lungo la facciata, z verso il canale. Script normale, prima di app.js. */
const STAZ = { FL: 1.9, TE: 7.9, AP: [[24, 30], [49, 56]], M: {},
  A: [45.440597, 12.320774], B: [45.441428, 12.321630],
  // un punto dentro ogni pezzo della stazione su OpenStreetMap: quei pezzi non sono case
  HP: [[35.97, 2], [-22.59, -34.75], [116.32, -137.35], [94.17, 6.05], [-7.92, -44.15], [119.06, -46.1], [-6.41, -59.8], [120.08, -62.2], [127.81, -208.4], [5.03, -14.45], [63.92, -21.05], [2.65, -238.55], [126.18, -137.05], [126.62, -136.85], [56.77, -41.7], [-1.93, -148.95], [54.6, -14.25], [123.68, -85.95], [129.07, -188.05], [14.42, -21.05]],
  // area della stazione: dentro decidono solo le lastre
  H: [[-1, 9.7], [-1.2, -23], [-20, -23.8], [-27, -28.9], [-27, -41], [-15, -41], [-11, -250], [-2, -254], [9, -297], [35, -297], [41, -329], [52, -330], [60, -360], [118, -360], [122, -328], [133, -328], [133, -222], [136.5, -200], [128, -62], [124, -42.5], [119.5, -43], [118.5, -14], [104, -14], [103.5, 14.5], [85, 14.5], [85, 9.7]],
  // marciapiedi: bordi a z −80, bordi a z −240, fine
  MP: [[-.26, 7.97, 8.2, 16.07, -293], [13.68, 22.34, 22.22, 30.68, -292], [27.99, 36.25, 36.47, 44.24, -325], [45.43, 53.92, 54.44, 62.1, -356], [63.23, 71.54, 71.48, 79.62, -356], [80.8, 89.48, 89.1, 97.7, -355], [94.9, 103.46, 103.12, 111.32, -354], [108.89, 117.2, 117.37, 125.9, -322]] };
{ const k = 111320, c = Math.cos(STAZ.A[0] * Math.PI / 180), dx = (STAZ.B[1] - STAZ.A[1]) * k * c, dy = (STAZ.B[0] - STAZ.A[0]) * k, l = Math.hypot(dx, dy); STAZ.k = [k * c, k]; STAZ.u = [dx / l, dy / l]; STAZ.n = [dy / l, -dx / l]; }
STAZ.loc = (lng, lat) => { const e = (lng - STAZ.A[1]) * STAZ.k[0], n = (lat - STAZ.A[0]) * STAZ.k[1]; return [e * STAZ.u[0] + n * STAZ.u[1], e * STAZ.n[0] + n * STAZ.n[1]]; };
STAZ.ll = (x, z) => [STAZ.A[1] + (STAZ.u[0] * x + STAZ.n[0] * z) / STAZ.k[0], STAZ.A[0] + (STAZ.u[1] * x + STAZ.n[1] * z) / STAZ.k[1]];
STAZ.pip = (r, x, y) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
STAZ.dentroQ = (lng, lat) => { if (Math.abs(lat - 45.4422) > .0026 || Math.abs(lng - 12.3192) > .0036) return false; const [x, z] = STAZ.loc(lng, lat); return STAZ.pip(STAZ.H, x, z); };
/* 4 = decidono le lastre (muri, pavimento, marciapiedi), 0 = fuori dalla stazione */
STAZ.bits = p => STAZ.dentroQ(p.lng, p.lat) ? 4 : 0;
/* questo pezzo della mappa è la stazione? */
STAZ.via = r => { const a = r[0]; if (Math.abs(a[1] - 45.4422) > .004 || Math.abs(a[0] - 12.3192) > .006) return false; const k = a[0].toFixed(6) + a[1].toFixed(6) + r.length; if (k in STAZ.M) return STAZ.M[k]; const q = r.map(p => STAZ.loc(p[0], p[1])); return STAZ.M[k] = STAZ.HP.some(h => STAZ.pip(q, h[0], h[1])); };
STAZ.dentro = (T, L) => { const { FL, TE } = STAZ, gioco = typeof CV_GTV !== "undefined" && !!CV_GTV, P = [], N = [], K = [], V = new T.Vector3(), sl = [], F0 = new T.Matrix4();
  const C = {}, col = h => C[h] || (C[h] = (q => [q.r, q.g, q.b])(new T.Color(h)));
  const geo = (g, F, h) => { const c = col(h), q = g.index ? g.toNonIndexed() : g, p = q.attributes.position, n = q.attributes.normal; for (let i = 0; i < p.count; i++){ V.fromBufferAttribute(p, i).applyMatrix4(F); P.push(V.x, V.y, V.z); V.fromBufferAttribute(n, i).transformDirection(F); N.push(V.x, V.y, V.z); K.push(c[0], c[1], c[2]); } };
  const box = (x0, x1, y0, y1, z0, z1, h, F) => geo(new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), F || F0, h);
  // riferimento inclinato: origine in (x, z), asse −z locale lungo la direzione d (i marciapiedi sono girati di ~3° rispetto alla facciata)
  const fr = (x, z, a) => { const M = new T.Matrix4().makeRotationY(a).setPosition(x, 0, z); M.a = a; M.o = [x, z]; return M; };
  const las = (x0, x1, z0, z1, bot, top, F, o) => { let x = (x0 + x1) / 2, z = (z0 + z1) / 2, a = 0; if (F){ a = F.a; const q = [x, z]; x = F.o[0] + Math.cos(a) * q[0] + Math.sin(a) * q[1]; z = F.o[1] - Math.sin(a) * q[0] + Math.cos(a) * q[1]; }
    const p = STAZ.ll(x, z), sx = Math.sin(a), cz = Math.cos(a), e = STAZ.u[0] * sx + STAZ.n[0] * cz, n = STAZ.u[1] * sx + STAZ.n[1] * cz; sl.push(Object.assign({ lat: p[1], lng: p[0], out: (Math.atan2(e, n) * 180 / Math.PI + 360) % 360, hl: (z1 - z0) / 2, hw: (x1 - x0) / 2, bot, top, stz: 1 }, o || {})); };
  const solido = (x0, x1, y0, y1, z0, z1, h, F) => { box(x0, x1, y0, y1, z0, z1, h, F); las(x0, x1, z0, z1, y0, y1, F); };
  const MUR = 0xd8d1c3, PIE = 0xc9c2b4, PAV = 0x69645b, PA2 = 0x56514a, SCU = 0x2b3238, VET = 0x46565f, RAM = 0xa0583a, GRI = 0x8d9296, TUR = 0x2f9aa8, COR = 0xe0694f, LUC = 0xfff4dc;
  // --- pavimento dell'atrio e della testa dei binari, con le fasce scure
  box(-13, 115, 0, FL, -47, -.02, PAV); box(-13, 115, 0, FL, -53, -47, PAV); las(-13, 115, -53, 0, 0, FL);
  for (let x = 14; x < 82; x += 6) box(x, x + .5, FL, FL + .012, -37, -3.3, PA2); for (let z = -33; z < -4; z += 6) box(12, 82, FL, FL + .012, z, z + .5, PA2); for (let x = -9; x < 114; x += 8) box(x, x + .5, FL, FL + .012, -52.8, -38, PA2);
  box(-13, 115, FL, FL + .016, -52.6, -52.2, 0xe8c53a);   // riga gialla davanti ai binari
  // --- blocchi pieni ai lati (botteghe verso l'atrio)
  const vetrina = (F, l, n, c) => { for (let i = 0; i < n; i++){ const a = i * l / n + .5, b = (i + 1) * l / n - .5; box(a, b, FL + .3, FL + 3, 0, .06, VET, F); box(a + .15, b - .15, FL + .5, FL + 1.5, .05, .08, 0xc8b48a, F); box(a, b, FL + 3.1, FL + 3.8, 0, .14, c[i % c.length], F); } };
  solido(.2, 12, 0, TE, -38, -3.2, MUR); solido(82, 113.9, 0, TE, -36, -3.2, MUR); solido(-19.5, .2, 0, 7, -39, -24, PIE); solido(-26, -19.5, 0, 5, -40, -29, PIE); solido(-20, -19.2, 0, 5, -40, -38.5, PIE);
  vetrina(fr(12, -5, Math.PI / 2), 30, 5, [TUR, COR, 0x3c6e8f]); vetrina(fr(82, -34, -Math.PI / 2), 29, 5, [COR, 0xd9a441, TUR]); vetrina(fr(84, -36, Math.PI), 0, 0, [TUR]); vetrina(fr(112, -36, Math.PI), 28, 5, [0x3c6e8f, COR]); vetrina(fr(11, -38, Math.PI), 10, 2, [TUR]);
  // --- facciata dietro i pilastri: montanti degli ingressi e vetrate che fermano
  const por = STAZ.AP; let x0 = 0; for (const [a, b] of [...por, [114, 114]]){ las(x0, a, -3.3, -3, FL, 6.9); x0 = b; if (a < 114){ box(a - .15, a, FL, 6.9, -3.35, -3, RAM); box(b, b + .15, FL, 6.9, -3.35, -3, RAM); box(a, b, FL + 3.2, FL + 3.45, -3.35, -3, RAM); box(a, b, FL + 3.45, 6.9, -3.2, -3.15, SCU); las(a, b, -3.3, -3, FL + 3.2, 7.9); } }
  box(0, 114, 6.9, TE, -3.4, -3.15, MUR);
  [11, 14.2, 37, 40.2, 70, 73.2, 96, 99.2, 107.14].forEach(x => las(x - .8, x + .8, -1.6, 0, FL, 6.9)); las(0, 7, -3.2, 0, FL, 6.9); las(110, 114, -3.2, 0, FL, 6.9);
  // --- isole in mezzo all'atrio, colonne, luci
  [[34, 46, TUR], [62, 76, COR]].forEach(([a, b, c]) => { solido(a, b, FL, FL + 3.4, -30, -15, 0xe6e0d3); box(a - .25, b + .25, FL + 3.4, FL + 3.65, -30.25, -14.75, 0xf3efe6); [[fr(a, -15, 0), b - a, 3], [fr(b, -30, Math.PI), b - a, 3], [fr(b, -15, Math.PI / 2), 15, 3], [fr(a, -30, -Math.PI / 2), 15, 3]].forEach(([F, l, n]) => vetrina(F, l, n, [c])); });
  const colonna = (x, z, y1, r, F) => { geo(new T.CylinderGeometry(r, r, y1 - FL, 10).translate(x, (FL + y1) / 2, z), F || F0, 0xe9e4d8); las(x - r, x + r, z - r, z + r, FL, y1, F); };
  [20, 53, 79].forEach(x => [-11, -34].forEach(z => colonna(x, z, TE, .38)));
  // --- testa dei binari: tetto, pareti, uscite con la scala
  box(-13.3, 115.2, 7.3, TE, -56, -43.9, MUR); box(-13.3, 0, 7.3, TE, -44, -38, MUR); las(-13.3, 115.2, -56, -43.9, 7.3, TE);
  solido(-13.3, -12.9, 0, 7.4, -41, -38.5, MUR); solido(-13.3, -12.9, 0, 7.4, -53, -47.5, MUR); box(-13.3, -12.9, FL + 3.4, 7.4, -47.5, -41, MUR);
  solido(113.9, 114.3, 0, TE, -53, -44, MUR); box(113.9, 114.3, FL + 3.4, TE, -44, -36, MUR); las(113.9, 114.3, -44, -36, FL + 3.4, TE); las(-13.3, -12.9, -47.5, -41, FL + 3.4, 7.4);
  box(-13.45, -12.75, FL + 3.35, FL + 3.6, -47.7, -40.8, RAM); box(113.75, 114.45, FL + 3.35, FL + 3.6, -44.2, -35.8, RAM);
  const G = 13, pa = .32, ri = FL / G; for (let i = 0; i < G; i++){ const t = FL - i * ri, c = i % 2 ? 0x99938a : 0xa59f95; box(-13 - (i + 1) * pa, -13, 0, t - .001 * i, -47.5, -41, c); las(-13 - (i + 1) * pa, -13, -47.5, -41, 0, t); box(114.3, 115 + (i + 1) * pa, 0, t - .001 * i, -44, -36, c); las(114.3, 115 + (i + 1) * pa, -44, -36, 0, t); }
  // --- fabbricati lungo il primo e l'ultimo marciapiede
  const fab = (ax, az, bx, bz, w, h, c) => { const l = Math.hypot(bx - ax, bz - az), F = fr(ax, az, Math.atan2(ax - bx, az - bz)); solido(-w / 2, w / 2, 0, h, -l, 0, c, F); box(-w / 2 - .2, w / 2 + .2, h, h + .25, -l - .2, .2, 0xe2dccf, F); const n = Math.floor(l / 6); for (let i = 0; i < n; i++) [-1, 1].forEach(s => { const z = -(i + .5) * l / n; box(s * w / 2 - .05, s * w / 2 + .05, FL + .9, FL + 3, z - 1, z + 1, VET, F); box(s * w / 2 - .08, s * w / 2 + .08, FL + 3, FL + 3.15, z - 1.15, z + 1.15, 0xefe9dc, F); }); };
  fab(-7, -53, 2.4, -248, 9.6, 6.8, 0xd9b48c); fab(120.6, -53, 121.2, -76, 6, 6.8, 0xd9b48c); fab(124.1, -76, 129.2, -197, 11.5, 7.2, 0xcf9d7c); fab(128.9, -197.5, 129.3, -219, 6.6, 6, 0xd9b48c);
  // --- marciapiedi, pensiline, binari
  const MQ = STAZ.MP.map(([a, b, c, d, e], i) => { const x1 = (a + b) / 2, x2 = (c + d) / 2, an = Math.atan2(x1 - x2, 160), F = fr(x1 + (x1 - x2) / 160 * 28, -52, an); F.w = (b - a) / 2 + (i < 7 ? .7 : .35); F.l = (-52 - e) / Math.cos(an); return F; });
  MQ.forEach((F, i) => { const w = F.w, l = F.l; if (gioco) las(-w, w, -l, 0, 0, FL, F); box(-w, w, 0, FL - .004, -l, .5, 0x77716a, F); [-1, 1].forEach(s => { box(s * w - .2, s * w + .2, FL - .1, FL, -l, 0, 0xe4dfd3, F); box(s * (w - .75) - .07, s * (w - .75) + .07, FL - .05, FL + .012, -l, 0, 0xe8c53a, F); });
    box(-w - .35, w + .35, 7.35, 7.75, -l + 2, 0, 0xcbc5b8, F); box(-w - .45, w + .45, 7.3, 7.85, -l + 1.8, -l + 2, RAM, F); [-1, 1].forEach(s => box(s * (w + .4) - .06, s * (w + .4) + .06, 7.28, 7.85, -l + 2, 0, RAM, F)); las(-w - .35, w + .35, -l + 2, 0, 7.35, 7.75, F);
    for (let z = -10; z > -l + 6; z -= 14){ colonna(0, z, 7.35, .22, F); if (z > -l + 14){ const q = z - 7; box(-.28, .28, FL + .42, FL + .5, q - 1.1, q + 1.1, 0x8a6a48, F); box(-.05, .05, FL, FL + .9, q - 1.1, q + 1.1, GRI, F); las(-.28, .28, q - 1.1, q + 1.1, FL, FL + .5, F); } } });
  MQ.slice(1).forEach((B, i) => { const A = MQ[i], f = (F, x, z) => [F.o[0] + Math.cos(F.a) * x + Math.sin(F.a) * z, F.o[1] - Math.sin(F.a) * x + Math.cos(F.a) * z], p = f(A, A.w, 0), q = f(B, -B.w, 0), p2 = f(A, A.w, -240), q2 = f(B, -B.w, -240), a = [(p[0] + q[0]) / 2, -52], b = [(p2[0] + q2[0]) / 2, (p2[1] + q2[1]) / 2], F = fr(a[0], a[1], Math.atan2(a[0] - b[0], a[1] - b[1])), w = Math.hypot(q[0] - p[0], 0) / 2 + .1, l = Math.max(A.l, B.l) + 8;
    box(-.95, .95, FL - 1, FL + .15, -1.6, -1.1, 0xb5352c, F); box(-.95, .95, FL - .35, FL - .1, -1.65, -1.6, 0xf2f2ee, F); las(-.95, .95, -1.6, -1.1, 0, FL + .15, F);
    if (!gioco) return;   // in VeniceMaps binari e treni li disegna già la mappa
    box(-w, w, 0, .82, -l, .2, 0x7d7166, F); las(-w, w, -l, .2, 0, .9, F); [-.72, .72].forEach(x => box(x - .04, x + .04, .82, .95, -l, -1, 0x5a5552, F)); for (let z = -2; z > -l; z -= 1.3) box(-1.2, 1.2, .82, .87, z - .12, z + .12, 0x6b5f53, F);
    const t = { 1: [0x2f9aa8, 3], 3: [0xc8473a, 4], 5: [0x3c6e8f, 3] }[i]; if (t) for (let c = 0; c < t[1]; c++){ const z = -4 - c * 25.4, M = -l; if (z - 25 < M) break; const h = y => FL + y; box(-1.45, 1.45, 1.15, h(2.9), z - 25, z, 0xe7e9ea, F); box(-1.25, 1.25, h(2.9), h(3.15), z - 24.8, z - .2, GRI, F); box(-1.2, 1.2, .95, 1.2, z - 22, z - 3, 0x3a3d40, F); [-1, 1].forEach(s => { box(s * 1.45 - .02, s * 1.45 + .02, h(1.05), h(1.95), z - 23.6, z - 1.4, SCU, F); box(s * 1.45 - .025, s * 1.45 + .025, h(.1), h(.55), z - 25, z, t[0], F); [-5, -12.5, -20].forEach(d => box(s * 1.45 - .035, s * 1.45 + .035, h(.02), h(2.15), z + d - .75, z + d + .75, t[0], F)); });
      if (!c){ box(-1.2, 1.2, h(1.05), h(2), z, z + .04, SCU, F); box(-1.3, 1.3, h(.1), h(.55), z, z + .05, t[0], F); } las(-1.45, 1.45, z - 25.3, z, 0, h(3.15), F); } });
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(N, 3)); g.setAttribute("color", new T.Float32BufferAttribute(K, 3));
  L.add(new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, emissive: 0x2e2b27 })));
  // luci a soffitto (sempre accese) e tabelloni
  P.length = N.length = K.length = 0; for (let x = 17; x < 82; x += 9) for (let z = -33; z < -5; z += 7) box(x - 1.2, x + 1.2, TE - .06, TE - .02, z - .12, z + .12, LUC); for (let x = -8; x < 114; x += 8) box(x - 1.4, x + 1.4, 7.24, 7.29, -48.6, -48.3, LUC); MQ.forEach(F => { for (let z = -6; z > -F.l + 6; z -= 14) box(-.1, .1, 7.28, 7.34, z - 1.2, z + 1.2, LUC, F); });
  const g2 = new T.BufferGeometry(); g2.setAttribute("position", new T.Float32BufferAttribute(P, 3)); L.add(new T.Mesh(g2, new T.MeshBasicMaterial({ color: LUC })));
  const c = document.createElement("canvas"); c.width = 512; c.height = 256; const x = c.getContext("2d"), tv = (t, w, h, px, py, pz, ry) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), t); m.position.set(px, py, pz); m.rotation.y = ry; L.add(m); };
  x.fillStyle = "#101820"; x.fillRect(0, 0, 512, 256); x.fillStyle = "#ffc400"; x.font = "800 34px system-ui"; x.fillText("PARTENZE", 18, 42); x.fillText("BIN.", 420, 42); ["Padova", "Treviso", "Trieste", "Verona", "Bologna", "Mestre"].forEach((s, i) => { x.fillStyle = "#f4f4f0"; x.font = "600 25px system-ui"; x.fillText(s, 18, 84 + i * 31); x.fillStyle = "#ffc400"; x.fillText(String(3 + i * 3), 436, 84 + i * 31); });
  const t1 = new T.CanvasTexture(c); t1.colorSpace = T.SRGBColorSpace; const mt = new T.MeshBasicMaterial({ map: t1 }); [[53, -38.2], [20, -38.2], [95, -38.2]].forEach(([a, z]) => { tv(mt, 6, 2.2, a, FL + 4.5, z + .1, 0); tv(mt, 6, 2.2, a, FL + 4.5, z - .1, Math.PI); });
  const scritta = s => { const q = document.createElement("canvas"); q.width = 512; q.height = 96; const y = q.getContext("2d"); y.fillStyle = "#12304a"; y.fillRect(0, 0, 512, 96); y.fillStyle = "#fff"; y.font = "800 54px system-ui"; y.textAlign = "center"; y.fillText(s, 256, 68); const t = new T.CanvasTexture(q); t.colorSpace = T.SRGBColorSpace; return new T.MeshBasicMaterial({ map: t }); }, us = scritta("USCITA"), bi = scritta("AI BINARI");
  tv(us, 3.4, .64, -12.8, FL + 3.95, -44.2, Math.PI / 2); tv(us, 3.4, .64, 113.8, FL + 3.95, -40, -Math.PI / 2); STAZ.AP.forEach(([a, b]) => { tv(us, 3.4, .64, (a + b) / 2, FL + 3.95, -3.45, Math.PI); tv(bi, 3.4, .64, (a + b) / 2, FL + 3.95, -3.1, 0); });
  return sl; };
