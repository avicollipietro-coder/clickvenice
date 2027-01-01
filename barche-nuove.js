/* barche-nuove.js = NUOVE: tre barche del gioco disegnate dal codice (richiesta di Pietro del 01/01/2027, al posto di tre modelli di cantieri veri): disegni, nomi e livree originali.
   «Rondine 42» = motoscafetto sportivo stile anni '70, «Topa Barena 68» = topa aperta da laguna, «Maestrale 33» = offshore da 10 m con due entrofuoribordo.
   Mai avvicinarle a barche di marca. Script normale, prima di app.js; usa `mbKit`, `mbHelm`, `mbGenericOb` di app.js. x verso prua, z verso dritta, y 0 = pelo dell'acqua, metri veri. */
window.NUOVE = (() => {
const tipo = b => { const m = (b && b.model) || ""; return /^rondine 42/i.test(m) ? "rondine" : /^topa barena 68/i.test(m) ? "barena" : /^maestrale 33/i.test(m) ? "maestrale" : /^gommone freccia/i.test(m) ? "gommone" : null; };
const TX = {}, marca = b => b.engBrand === "Laguna" ? "" : b.engBrand || "";   // «Laguna» = motore di serie, marca inventata
// scritta col nome della barca (carattere corsivo semplice)
function scritta(T, testo, col, font){ const k = testo + col; if (TX[k]) return TX[k]; const c = document.createElement("canvas"); c.width = 512; c.height = 96; const x = c.getContext("2d"); x.font = font || "italic 700 74px Georgia, serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = col; x.fillText(testo, 256, 50, 500);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return TX[k] = t; }
// carena a V con lo spigolo: o = { L, B, yr (bordo), cr (bombatura del bordo), gi (rientro), hb (mezza larghezza), ky (chiglia), beta (gradi), ch, fasce [[y0, y1, materiale]], bordo }
function scafo(T, K, o){
  const L = o.L, X = t => -L / 2 + L * t, F5 = [0, .25, .5, .75, 1], ch = o.ch || .84;
  const all = [0, .02, .05, .08, .12, .16, .2, .24, .27, .3].concat(K.st(.3, 1, 52).filter(t => t > .3));
  const sez = t => { const w = o.hb(t), y0 = o.ky(t), tn = Math.tan(o.beta(t) * Math.PI / 180), yc = Math.min(y0 + w * ch * tn, o.yr(t) - .16 * Math.min(1, w * 3) - .01); return { t, w, y0, yc, hc: Math.max(0, Math.min(w * ch, (yc - y0) / tn)), k: Math.min(1, w * 4) }; };
  const S = all.map(sez), bot = (s, f) => [X(s.t), s.y0 + (s.yc - s.y0) * f, s.hc * f], side = (s, f, d) => { const a = s.hc + .05 * s.k; return [X(s.t), s.yc - .008 + (o.yr(s.t) - s.yc) * f, a + (s.w - a) * (1 - Math.pow(1 - f, 1.5)) + (d || 0)]; };
  const cut = (a, c, y) => Math.max(0, Math.min(1, (y - a) / Math.max(.001, c - a))); K.tag = "carena";
  for (const [lo, hi, m] of o.fasce){
    K.skin(S.map(s => { const a = cut(s.y0, s.yc, lo(s.t)), c = cut(s.y0, s.yc, hi(s.t)); return F5.map(f => bot(s, a + (c - a) * f)); }), m, true);
    K.skin(S.map(s => { const a = cut(s.yc, o.yr(s.t), lo(s.t)), c = cut(s.yc, o.yr(s.t), hi(s.t)); return F5.map(f => side(s, a + (c - a) * f)); }), m, true); }
  K.skin(S.map(s => [[X(s.t), s.yc, s.hc], [X(s.t), s.yc - .008, s.hc + .05 * s.k]]), o.spigolo || o.fasce[0][2], true);
  const yt = t => o.yr(t) + o.cr(t) * Math.pow(Math.max(0, 1 - Math.pow(t, 7)), .6) + .012, up = (t, f) => { const w = o.hb(t), a = f * Math.PI / 2; return [X(t), o.yr(t) + (yt(t) - o.yr(t)) * Math.sin(a), Math.max(0, w - o.gi * Math.min(1, w * 3) * (1 - Math.cos(a)))]; };
  K.skin(all.map(t => [0, .2, .4, .6, .8, 1].map(f => up(t, f))), o.bordo, true); const zd = t => up(t, 1)[2];
  { const s0 = S[0], sh = new T.Shape(); [[-s0.hc, s0.yc], [0, s0.y0], [s0.hc, s0.yc], [s0.w, o.yr(0)], [zd(0), yt(0)], [-zd(0), yt(0)], [-s0.w, o.yr(0)]].forEach((p, i) => i ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1])); K.add(new T.ShapeGeometry(sh), o.specchio || o.bordo, X(0), 0, 0).rotation.y = -Math.PI / 2; }
  const cy = (t, z) => { const w = Math.max(.01, zd(t)); return yt(t) + (o.bomba || .08) * Math.min(1, w * 1.4) * (1 - Math.pow(Math.min(1, Math.abs(z) / w), 2)); };
  // coperta tra due frazioni della mezza larghezza
  const ponte = (t0, t1, a, b, m, d, n) => K.skin(K.st(t0, t1, n || 30).map(t => [0, .25, .5, .75, 1].map(f => { const z = zd(t) * (a(t) + (b(t) - a(t)) * f); return [X(t), cy(t, z) + (d || 0), z]; })), m, true);
  const nome = (t0, t1, f0, f1, tex) => K.skin(K.st(t0, t1, 12).map(t => { const s = sez(t); return [0, .5, 1].map(f => side(s, f0 + (f1 - f0) * f, .01)); }), new T.MeshStandardMaterial({ map: tex, transparent: true, roughness: .5, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }), true, true);
  // pozzetto: fianchi e pagliolo da tb a tD
  const pozzo = (tb, tD, fy, fianco, pag, r) => { const ct = K.st(tb, tD, 24); K.tag = "interni"; K.skin(ct.map(t => [[X(t), yt(t), zd(t)], [X(t), yt(t) + .01, zd(t) - r * .6], [X(t), yt(t) - .02, zd(t) - r]]), o.bordo, true); K.skin(ct.map(t => [[X(t), yt(t) - .02, zd(t) - r], [X(t), fy + .12, zd(t) - r - .04], [X(t), fy, zd(t) - r - .08]]), fianco, true); K.skin(ct.map(t => [[X(t), fy, zd(t) - r - .08], [X(t), fy, 0]]), pag, true);
    for (const t of [tb, tD]) K.quad([X(t), fy, zd(t) - r - .08], [X(t), fy, -zd(t) + r + .08], [X(t), yt(t), -zd(t) + r * .6], [X(t), yt(t), zd(t) - r * .6], fianco); };
  const listone = (y, r, m, d) => [1, -1].forEach(s => K.tube(all.map(t => [X(t) + (t > .99 ? .02 : 0), y(t), s * (o.hb(t) + (d || 0))]), r, m, 120));
  return { X, yt, zd, cy, all, ponte, nome, pozzo, listone, side, sez }; }
// parabrezza curvo: arco largo w (mezzo) che parte da x0 e scende indietro di d, alto h
function vetro(T, K, x0, z0, w, d, h, yb, telaio, col, op, incl){ const bt = [], tp = [], N = 26; for (let i = 0; i <= N; i++){ const a = (-1 + 2 * i / N) * Math.PI / 2, z = z0 + Math.sin(a) * w, x = x0 - (1 - Math.cos(a)) * d, q = Math.max(.02, Math.pow(Math.cos(a), .55)); bt.push([x, yb(x, z), z]); tp.push([x - h * (incl || .8) * q, yb(x, z) + h * q, z0 + (z - z0) * (1 - h * .16)]); }
  K.tag = "carena"; K.skin(bt.map((p, i) => [p, tp[i]]), new T.MeshPhysicalMaterial({ color: K.C(col), transparent: true, opacity: op, roughness: .05, envMap: MB.env, side: T.DoubleSide, depthWrite: false })).castShadow = false; K.tag = "bitte"; K.tube(tp, .012, telaio, 60); K.tube(bt, .012, telaio, 60); }
const sm = u => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
function sedile(T, K, x, y, z, w, a, b, h){ K.tag = "cuscini"; K.box(.46, .12, w, a, x, y, z); K.box(.4, .05, w - .05, b, x, y - .07, z); const sh = new T.Shape(), r = w / 2; sh.moveTo(-r * .92, 0); sh.lineTo(-r, h * .6); sh.quadraticCurveTo(-r * .95, h, 0, h); sh.quadraticCurveTo(r * .95, h, r, h * .6); sh.lineTo(r * .92, 0); sh.closePath();
  const s = K.add(new T.ExtrudeGeometry(sh, { depth: .07, bevelEnabled: true, bevelSize: .025, bevelThickness: .025, bevelSegments: 2, curveSegments: 8 }).rotateY(-Math.PI / 2), a, x - .17, y + .03, z); s.rotation.z = .16; for (const i of [-1, 0, 1]){ const q = K.box(.012, h * .7, .02, b, x - .13 - .05, y + .03 + h * .48, z + i * w * .24); q.rotation.z = .16; } }

/* ---------- Rondine 42: 4,2 m, verde acqua e avorio, due piccoli parabrezza separati, pinne a poppa coi fanali rossi ---------- */
function rondine(T, b){
  const K = mbKit(T), { G, M, gel, box, cyl, add } = K, L = +b.loa || 4.2, B = +b.beam || 1.7;
  const verde = gel(b.colorHull || "#4fa893", { roughness: .18, clearcoat: 1 }), av = gel(b.colorStripe || "#f3ead6", { roughness: .2, clearcoat: 1 }), cuo = M("#a8562f", { roughness: .6 }), cu2 = M("#7e3d20", { roughness: .7 }), pag = M("#7c6a54", { roughness: .95 }), mog = gel("#7a3517", { roughness: .2, clearcoat: 1 }), nero = M("#15181b", { roughness: .5 }), ros = gel("#c7281f", { roughness: .2 });
  const H = scafo(T, K, { L, B, gi: .11, ch: .86, bomba: .11, bordo: av, specchio: verde, yr: t => .36 + .05 * t + .17 * Math.pow(t, 2.4), cr: t => .07 + .07 * sm(t / .3), hb: t => B / 2 * (t < .42 ? .88 + .12 * Math.sin(t / .42 * Math.PI / 2) : Math.pow(Math.max(0, Math.cos((t - .42) / .58 * Math.PI / 2)), .6)),
    ky: t => t < .55 ? -.26 : -.26 + .78 * Math.pow((t - .55) / .45, 2.6), beta: t => 13 + 30 * Math.pow(Math.max(0, (t - .25) / .75), 1.4), fasce: [[() => -9, t => .05 + .07 * t * t, av], [t => .05 + .07 * t * t, () => 9, verde]] }), { X, yt, zd, cy } = H, uno = () => 1, zero = () => 0;
  K.tag = "bottazzo"; H.listone(t => .36 + .05 * t + .17 * Math.pow(t, 2.4), .016, K.chrome, .008);
  // coperta avorio con due nervature verdi che si aprono verso i parabrezza
  const tD = .55, tb = .1; K.tag = "coperta"; H.ponte(tD, 1, uno, zero, av); H.ponte(.58, .9, t => .62 - .15 * (t - .58), t => .5 - .15 * (t - .58), verde, .006, 18); H.ponte(0, tb, uno, zero, av, 0, 4);
  K.tag = "scritte"; H.nome(.22, .44, .5, .92, scritta(T, "Rondine", b.colorStripe || "#f3ead6"));
  const fy = .02; H.pozzo(tb, tD, fy, cu2, pag, .1);
  // pinne basse a poppa con fanale tondo
  K.tag = "coperta"; [1, -1].forEach(s => { const sh = new T.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(.75, .03, 1.15, 0); sh.lineTo(1.15, -.05); sh.lineTo(0, -.05); sh.closePath(); const q = new T.Shape(); q.moveTo(-.1, .16); q.quadraticCurveTo(.5, .15, 1.15, 0); q.lineTo(1.1, -.05); q.lineTo(0, -.05); q.closePath(); add(new T.ExtrudeGeometry(q, { depth: .05, bevelEnabled: true, bevelSize: .015, bevelThickness: .015, bevelSegments: 2 }), av, X(0), yt(.03) + .01, s * (zd(.03) - .04) - .025); cyl(.04, .04, .03, ros, X(0) - .09, yt(0) + .09, s * (zd(.03) - .04), null, 16).rotation.z = Math.PI / 2; });
  // plancia in mogano, volante, due parabrezza, sedili cuoio e divanetto
  const xd = X(tD) - .06, wz = .33, yD = yt(tD); K.tag = "interni"; box(.1, .2, 2 * zd(tD) - .3, mog, xd, yD - .07, 0); [-.16, 0, .16].forEach((d, i) => { const c = cyl(i === 1 ? .05 : .035, i === 1 ? .05 : .035, .02, M("#f4f0e2"), xd - .055, yD - .05, wz + d, null, 18); c.rotation.z = Math.PI / 2; });
  const W = K.volante(xd - .26, yD - .06, wz, .155, .4, cu2); mbHelm(T, G, "volante", W.hand, fy); G.userData.helm.wheel = W.c; G.userData.helm.floor = fy - .06;
  [wz, -wz].forEach(z => vetro(T, K, X(tD) + .26, z, .29, .2, .24, (x, q) => cy(Math.min(.99, Math.max(tD, (x + L / 2) / L)), q) + .005, K.chrome, "#bfe0e2", .34, .7));
  [wz, -wz].forEach(z => sedile(T, K, xd - .82, fy + .24, z, .46, cuo, av, .36)); box(.34, .16, 2 * zd(tb) - .36, cu2, X(tb) + .26, fy + .1, 0); box(.36, .1, 2 * zd(tb) - .36, cuo, X(tb) + .27, fy + .23, 0); box(.09, .26, 2 * zd(tb) - .36, cuo, X(tb) + .1, fy + .36, 0).rotation.z = .12;
  // tientibene in legno, bitte, faretto
  K.tag = "bitte"; [1, -1].forEach(s => { K.tube([[X(.66), cy(.66, .2) + .05, s * .2], [X(.74), cy(.74, .2) + .07, s * .2], [X(.82), cy(.82, .2) + .05, s * .2]], .014, mog, 12); [.67, .81].forEach(t => cyl(.01, .01, .05, K.chrome, X(t), cy(t, .2) + .025, s * .2)); add(new T.CapsuleGeometry(.011, .1, 3, 8).rotateZ(Math.PI / 2), K.chrome, X(.08), yt(.08) + .03, s * (zd(.08) - .16)); }); add(new T.CapsuleGeometry(.013, .12, 3, 8).rotateZ(Math.PI / 2), K.chrome, X(.93), cy(.93, 0) + .03, 0);
  if (!/Nessuno/i.test(b.engType || "")){ K.tag = "lift"; box(.08, .34, .34, nero, X(0) - .04, .2, 0); const E = mbGenericOb(T, Object.assign({}, b, { engBrand: marca(b), hp: Math.max(30, Math.min(70, +b.hp || 50)) })); E.scale.setScalar(.82); E.position.set(X(0) - .1, .24, 0); G.add(E); }
  if (!b.noAvatar) mbSeatedMan(T, G, W.hand, fy, cuo.color, null, { noSeat: true });
  return G; }

/* ---------- Topa Barena 68: 6,8 m, blu petrolio e sabbia, coperta a doghe, panche lunghe, timoneria a dritta, rollino parasole ---------- */
function barena(T, b){
  const K = mbKit(T), { G, M, gel, box, cyl, add } = K, L = +b.loa || 6.8, B = +b.beam || 2.15;
  const blu = gel(b.colorHull || "#1f5566", { roughness: .3 }), sab = gel(b.colorStripe || "#e9dcc0", { roughness: .35 }), cot = M("#8b3a28", { roughness: .9 }), leg = gel("#a5672f", { roughness: .35, clearcoat: .6 }), pag = M("#8f6a42", { roughness: .85 }), tela = M("#d9c9a5", { roughness: .9 }), sen = M("#c9922e", { roughness: .8 }), nero = M("#17191c", { roughness: .5 }), dog = M("#ffffff", { roughness: .7 }); dog.map = mbTavole(T, "#b98148", "#a87038");
  const H = K.hull({ L, bow0: .6, st0: .06, rake: .62, rake2: .08, bowV: .95, stV: .2, fl: .9, a: 3.6, ys: t => .5 + .05 * Math.pow(1 - t, 2) + .4 * Math.pow(Math.max(0, (t - .3) / .7), 2.2), ky: t => -.24 + .07 * sm((.2 - t) / .2) + .2 * Math.pow(Math.max(0, (t - .68) / .32), 2),
    hb: t => B / 2 * (t < .45 ? .8 + .2 * Math.sin(t / .45 * Math.PI / 2) : Math.pow(Math.max(0, Math.cos((t - .45) / .55 * Math.PI / 2)), .7)) }), X = H.X, ys = H.ys, hb = H.hb;
  K.tag = "carena"; const y1 = t => .05 + .05 * t, y2 = t => ys(t) - .17; H.band(() => -9, y1, cot, 4); H.band(y1, y2, blu, 5); H.band(y2, () => 9, sab, 3);
  { const y0 = H.ky(0), q = [0, .2, .4, .6, .8, 1].map(f => { const p = H.P(0, y0 + (ys(0) - y0) * f, 0); return [p, [p[0], p[1], -p[2]]]; }); K.skin(q.slice(0, 3), cot); K.skin(q.slice(2), blu); }
  K.tag = "bottazzo"; H.rail(t => ys(t) - .02, .034, leg, .018); [1, -1].forEach(s => K.tube([.02, .2, .4, .6, .8, .95].map(t => { const p = H.P(t, y2(t), .008); return [p[0], p[1], s * p[2]]; }), .014, leg, 50));
  K.tag = "scritte"; H.txt(.05, .16, t => ys(t) - .15, t => ys(t) - .035, scritta(T, "Topa Barena", "#1f5566"));
  // coperta di prua a doghe (coordinate della trama in metri), camminamenti laterali, coperta di poppa
  const y = t => ys(t) - .005, tb = .09, tD = .63, iz = t => Math.max(0, hb(t) - .17), fy = .02; const doghe = (t0, t1, a, cam) => { const m = K.skin(K.st(t0, t1, 24).map(t => { const w = Math.max(0, hb(t) - .02); return [0, .25, .5, .75, 1].map(f => { const z = w + (a(t) - w) * f; return [X(t), y(t) + cam * (1 - Math.pow(z / Math.max(.01, w), 2)) * Math.min(1, w * 1.5), z]; }); }), dog, true), P = m.geometry.attributes.position, U = []; for (let i = 0; i < P.count; i++) U.push(P.getX(i) / 1.6, P.getZ(i) / .8); m.geometry.setAttribute("uv", new T.Float32BufferAttribute(U, 2)); };
  K.tag = "coperta"; doghe(tD, 1, () => 0, .07); doghe(0, tb, () => 0, .02); H.deck(tb, tD, iz, y, leg, 0);
  const ct = K.st(tb, tD, 22); K.tag = "interni"; K.skin(ct.map(t => [[X(t), y(t) + .03, iz(t) + .02], [X(t), y(t) + .03, iz(t) - .015], [X(t), fy, iz(t) - .06]]), sab, true); K.skin(ct.map(t => [[X(t), fy, iz(t) - .06], [X(t), fy, 0]]), pag, true); for (let i = -3; i <= 3; i++) box((tD - tb) * L - .1, .004, .014, M("#4b3520"), X((tb + tD) / 2), fy + .003, i * .22);
  for (const t of [tb, tD]) K.quad([X(t), fy, iz(t) - .05], [X(t), fy, -iz(t) + .05], [X(t), y(t) + .05, -iz(t)], [X(t), y(t) + .05, iz(t)], sab);
  // panca lunga a sinistra e panca corta a prua coi cuscini senape
  K.tag = "cuscini"; { const z = -(iz(.35) - .28); box(2.1, .3, .4, leg, X(.36), fy + .15, z); for (let i = 0; i < 3; i++) box(.67, .09, .42, sen, X(.36) + (i - 1) * .7, fy + .345, z); box(.42, .3, 1.15, leg, X(tD) - .3, fy + .15, 0); [-.3, .3].forEach(d => box(.42, .09, .55, sen, X(tD) - .3, fy + .345, d)); }
  // timoneria a dritta: mobiletto col ripiano in legno, vetro piccolo, appoggio alto per chi guida
  const xc = X(.33), wz = iz(.33) - .36; K.tag = "interni"; box(.4, .74, .58, sab, xc, fy + .37, wz); box(.48, .045, .66, leg, xc, fy + .76, wz).rotation.z = .1; box(.02, .15, .46, nero, xc - .21, fy + .6, wz); const gl = K.quad([xc + .2, fy + .78, wz - .3], [xc + .2, fy + .78, wz + .3], [xc + .09, fy + 1.06, wz + .27], [xc + .09, fy + 1.06, wz - .27], new T.MeshPhysicalMaterial({ color: 0xb9d6dc, transparent: true, opacity: .35, roughness: .05, envMap: MB.env, side: T.DoubleSide, depthWrite: false })); gl.castShadow = false;
  const W = K.volante(xc - .34, fy + .68, wz, .17, .55, leg); mbHelm(T, G, "volante", W.hand, fy); G.userData.helm.wheel = W.c; G.userData.helm.floor = fy + .3; G.userData.helm.piano = fy;
  K.tag = "cuscini"; box(.36, .5, .56, leg, W.c.x - .62, fy + .25, wz); box(.38, .1, .58, sen, W.c.x - .62, fy + .55, wz);
  // tenda arrotolata su due archetti a poppa, bitte di legno, forcole, parabordi
  K.tag = "bitte"; { const x = X(.13), w = iz(.13) - .02; K.tube([[x, y(.13), w], [x - .05, 1.0, w - .05], [x - .05, 1.12, w - .25], [x - .05, 1.12, -w + .25], [x - .05, 1.0, -w + .05], [x, y(.13), -w]], .016, K.chrome, 40); add(new T.CapsuleGeometry(.06, 2 * w - .55, 4, 12).rotateX(Math.PI / 2), tela, x - .05, 1.2, 0); [-.4, 0, .4].forEach(z => add(new T.TorusGeometry(.064, .008, 6, 16), cot, x - .05, 1.2, z)); }
  [[.9, 0], [.045, .55], [.045, -.55]].forEach(([t, z]) => { const v = z * hb(t); box(.07, .2, .07, leg, X(t), y(t) + .14, v); box(.05, .035, .24, leg, X(t), y(t) + .17, v); });
  [[.3, 1], [.52, 1], [.3, -1], [.52, -1]].forEach(([t, s]) => { const p = H.P(t, ys(t) - .26, .07); add(new T.CapsuleGeometry(.06, .2, 4, 10), tela, p[0], p[1], s * p[2]); cyl(.006, .006, .2, nero, p[0], p[1] + .24, s * (p[2] - .01)); });
  if (!/Nessuno/i.test(b.engType || "")){ K.tag = "lift"; box(.12, .42, .46, nero, X(0) - .02, .26, 0); const E = mbGenericOb(T, Object.assign({}, b, { engBrand: marca(b), hp: Math.max(40, Math.min(250, +b.hp || 100)) })); E.scale.setScalar(1.05); E.position.set(X(0) - .14, .32, 0); G.add(E); }
  if (!b.noAvatar) mbSeatedMan(T, G, W.hand, fy, sen.color, null, { noSeat: true });
  return G; }

/* ---------- Maestrale 33: 10 m, blu notte con un'onda turchese e una bianca sulle murate, vetro basso fumé, due entrofuoribordo ---------- */
function maestrale(T, b){
  const K = mbKit(T), { G, M, gel, box, cyl, add } = K, L = +b.loa || 10, B = +b.beam || 2.5;
  const notte = gel(b.colorHull || "#13284d", { roughness: .1, clearcoat: 1 }), tur = gel(b.colorStripe || "#1fb7b0", { roughness: .12, clearcoat: 1 }), bia = gel("#eef1f2", { roughness: .15, clearcoat: 1 }), gri = M("#2b323b", { roughness: .85 }), pel = M("#e4e7e8", { roughness: .6 }), pe2 = M(b.colorStripe || "#1fb7b0", { roughness: .65 }), nero = M("#101317", { roughness: .4 });
  const yr = t => .66 + .05 * t + .18 * Math.pow(t, 2.2), onda = t => .09 + .17 * t + .2 * Math.sin(Math.min(1, t * 1.15) * Math.PI) * (.4 + .6 * t), sp = t => .03 + .15 * Math.pow(Math.max(0, 1 - Math.abs(t - .38) / .6), .8);
  const a = t => onda(t), c = t => onda(t) + sp(t), d = t => c(t) + .03, e = t => d(t) + .035 + .02 * (1 - t);
  const H = scafo(T, K, { L, B, gi: .2, ch: .8, bomba: .16, bordo: notte, specchio: bia, spigolo: bia, yr, cr: t => .1 + .12 * sm(t / .25), hb: t => B / 2 * (t < .36 ? .92 + .08 * Math.sin(t / .36 * Math.PI / 2) : Math.pow(Math.max(0, Math.cos((t - .36) / .64 * Math.PI / 2)), .8)),
    ky: t => t < .5 ? -.52 : -.52 + 1.33 * Math.pow((t - .5) / .5, 2.3), beta: t => 23 + 30 * Math.pow(Math.max(0, (t - .2) / .8), 1.2), fasce: [[() => -9, () => .06, bia], [() => .06, a, notte], [a, c, tur], [c, d, notte], [d, e, bia], [e, () => 9, notte]] }), { X, yt, zd, cy } = H, uno = () => 1, zero = () => 0;
  // pattini di sostentamento sotto la carena
  [.42, .68].forEach(f => K.skin(K.st(.02, .74, 30).map(t => { const s = H.sez(t), y = s.y0 + (s.yc - s.y0) * f, z = s.hc * f; return [[X(t), y + .005, z - .05], [X(t), y - .03, z + .02], [X(t), y + .012, z + .025]]; }), bia, true));
  K.tag = "bottazzo"; H.listone(yr, .018, K.chrome, .008);
  // coperta lunga: blu, dorso centrale bianco che si stringe a prua, filo turchese, oblò
  const tD = .5, tb = .29; K.tag = "coperta"; H.ponte(tD, 1, uno, zero, notte, 0, 36); const dz = t => .5 * (1 - (t - tD) / (1 - tD)) * .9 + .06; H.ponte(tD + .05, .97, dz, zero, bia, .012, 30); H.ponte(tD + .05, .97, t => dz(t) + .07, t => dz(t) + .03, tur, .008, 30);
  box(.5, .03, .46, nero, X(.7), cy(.7, 0) + .02, 0).rotation.z = -.03; [[.26, 0], [-.26, 0]].forEach(([q]) => box(.02, .035, .48, K.chrome, X(.7) + q, cy(.7, 0) + .02, 0));
  K.tag = "scritte"; H.nome(.05, .2, .62, .95, scritta(T, "MAESTRALE 33", "#eef1f2", "italic 800 62px 'Exo 2', Arial, sans-serif"));
  // pozzetto con plancia, due sedili avvolgenti e divano
  const fy = .12; H.pozzo(tb, tD, fy, pel, gri, .16); K.tag = "interni"; const xd = X(tD) - .22, yD = yt(tD) + .02, wD = 2 * zd(tD) - .56, wz = .5; box(.5, yD - fy, wD, notte, xd + .14, (yD + fy) / 2, 0); box(.03, .3, .92, bia, xd - .12, yD - .18, wz); box(.03, .3, .7, pe2, xd - .12, yD - .18, -wz);
  [-.34, -.2, .2, .34].forEach((q, i) => { const o = cyl(.05, .05, .02, M("#f2f4f4"), xd - .14, yD - .1 - (i % 3 ? .0 : .02), wz + q, null, 18); o.rotation.z = Math.PI / 2; add(new T.TorusGeometry(.052, .007, 6, 18), K.chrome, xd - .15, yD - .1 - (i % 3 ? 0 : .02), wz + q).rotation.y = Math.PI / 2; }); box(.02, .16, .26, M("#0d2336", { roughness: .1 }), xd - .14, yD - .12, wz);
  const W = K.volante(xd - .36, yD - .17, wz, .18, .4); mbHelm(T, G, "volante", W.hand, fy); G.userData.helm.wheel = W.c; G.userData.helm.floor = fy + .1; [0, .07].forEach(q => K.tube([[xd - .1, yD - .2, wz - .42 - q], [xd - .2, yD - .06, wz - .42 - q]], .011, K.chrome, 4));
  [wz, -wz].forEach(z => { cyl(.06, .16, .3, K.chrome, xd - .92, fy + .15, z); sedile(T, K, xd - .9, fy + .42, z, .6, pel, pe2, .5); [-1, 1].forEach(s => box(.36, .16, .07, pe2, xd - .9, fy + .5, z + s * .31)); });
  { const x = X(tb) + .24, w = 2 * zd(tb) - .6; K.tag = "cuscini"; box(.48, .26, w, notte, x, fy + .13, 0); for (let i = -1; i <= 1; i++){ box(.48, .12, w / 3 - .02, pel, x, fy + .32, i * w / 3); box(.1, .36, w / 3 - .02, i ? pel : pe2, x - .2, fy + .54, i * w / 3).rotation.z = .14; } }
  // parabrezza unico fumé
  vetro(T, K, X(tD) + .55, 0, zd(tD) - .1, 1.25, .36, (x, z) => { const t = (x + L / 2) / L; return t > tD ? cy(t, z) + .005 : yt(t) + .01; }, nero, "#1b2730", .55, 1.1);
  // vano motori: prendisole trapuntato, due prese d'aria, ponte di poppa bianco e plancetta
  K.tag = "coperta"; H.ponte(0, tb, uno, zero, notte, 0, 10); K.tag = "cuscini"; { const x0 = X(.05), x1 = X(tb) - .1, w = 1.42; box(x1 - x0, .1, w, pe2, (x0 + x1) / 2, yt(.15) + .17, 0); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) box((x1 - x0) / 4 - .03, .08, w / 3 - .03, pel, x0 + (i + .5) * (x1 - x0) / 4, yt(.15) + .23, (j - 1) * w / 3); }
  K.tag = "coperta"; [1, -1].forEach(s => { const sh = new T.Shape(); sh.moveTo(0, 0); sh.lineTo(.8, 0); sh.lineTo(.8, .17); sh.quadraticCurveTo(.35, .16, 0, 0); add(new T.ExtrudeGeometry(sh, { depth: .18, bevelEnabled: true, bevelSize: .015, bevelThickness: .015, bevelSegments: 2 }), bia, X(.13), yt(.15) + .01, s * .87 - .09); box(.02, .12, .14, nero, X(.13) + .815, yt(.15) + .1, s * .87); });
  box(.55, .05, 1.9, bia, X(0) - .25, .3, 0); box(.48, .012, 1.8, gri, X(0) - .25, .332, 0);
  K.tag = "bitte"; [[.08, 1], [.08, -1], [.53, 1], [.53, -1]].forEach(([t, s]) => add(new T.CapsuleGeometry(.016, .16, 3, 8).rotateZ(Math.PI / 2), K.chrome, X(t), yt(t) + .035, s * (zd(t) - .06))); add(new T.CapsuleGeometry(.016, .16, 3, 8).rotateZ(Math.PI / 2), K.chrome, X(.95), cy(.95, 0) + .05, 0); [1, -1].forEach(s => K.tube([.74, .78, .84, .88].map((t, i) => [X(t), cy(t, zd(t) * .8) + (i % 3 ? .1 : .01), s * zd(t) * .8]), .012, K.chrome, 20));
  // due piedi poppieri: si muovono insieme col trim e col timone
  { const E = new T.Group(), old = K.tag; K.tag = "lift"; E.userData.ob = true; E.position.set(X(0) - .06, .02, 0); G.add(E); const gg = M("#1c2126", { roughness: .35, metalness: .3 }), inox = K.chrome;
    [.42, -.42].forEach(z => { box(.22, .34, .26, gg, -.1, .0, z, E); box(.34, .09, .2, gg, -.3, .07, z, E); const q = box(.2, .62, .07, gg, -.38, -.28, z, E); q.rotation.z = .08; box(.38, .02, .24, gg, -.44, -.26, z, E); const o = cyl(.055, .04, .42, gg, -.42, -.5, z, E, 12); o.rotation.z = Math.PI / 2; const f = box(.16, .22, .03, gg, -.36, -.64, z, E); f.rotation.z = .2;
      for (let i = 0; i < 4; i++){ const p = new T.Group(); p.position.set(-.66, -.5, z); p.rotation.x = i * Math.PI / 2; E.add(p); const l = add(new T.BoxGeometry(.012, .15, .1), inox, 0, .1, 0, p); l.rotation.y = .6; } const s = cyl(.02, .02, .3, inox, -.2, .1, z + .14, E, 8); s.rotation.z = 1.1; }); K.tag = old; }
  if (!b.noAvatar) mbSeatedMan(T, G, W.hand, fy, pel.color, null, { noSeat: true });
  return G; }

/* ---------- Gommone Freccia 62 (secondo tender dello yacht, richiesta di Pietro del 01/01/2027): 6,2 m, carena nera a V stretta, tubolari grigio chiaro, pagliolo in teak,
   console centrale, sella, roll bar e due fuoribordo neri da 150 CV. Non è in vendita né in giro: lo usa solo `TEND` di gtvenice.js ---------- */
function gommone(T, b){
  const K = mbKit(T), { G, M, gel, box, cyl, add } = K, L = +b.loa || 6.2, B = +b.beam || 2.35, r = .235, X = t => -L / 2 + L * t;
  const nera = gel(b.colorHull || "#111316", { roughness: .15, clearcoat: 1 }), tub = M(b.colorStripe || "#d3d7d8", { roughness: .55 }), scu = M("#1c1f23", { roughness: .8 }), teak = M("#c08a52", { roughness: .7 }), fuga = M("#3a2617", { roughness: .8 }), crema = M("#efe6d4", { roughness: .65 }), nero = M("#14171b", { roughness: .45 });
  const bw = B / 2 - r, H = scafo(T, K, { L: L * .96, B: bw * 2, gi: .05, ch: .84, bomba: .03, bordo: nera, specchio: nera, yr: t => .27 + .05 * t + .2 * Math.pow(t, 2.4), cr: () => .03, hb: t => bw * (t < .5 ? 1 : Math.pow(Math.max(0, Math.cos((t - .5) / .5 * Math.PI / 2)), .55)),
    ky: t => t < .5 ? -.34 : -.34 + .78 * Math.pow((t - .5) / .5, 2.5), beta: t => 21 + 28 * Math.pow(Math.max(0, (t - .2) / .8), 1.3), fasce: [[() => -9, () => 9, nera]] });
  // tubolare unico a ferro di cavallo, con due coni a poppa
  const ty = t => .36 + .05 * t + .3 * Math.pow(t, 2.6), tz = t => bw * (t < .5 ? 1 : Math.pow(Math.max(0, Math.cos((t - .5) / .5 * Math.PI / 2)), .6)), ts = [0, .1, .2, .3, .4, .5, .58, .66, .74, .82, .89, .945, .98], giro = (dz, dy) => { const p = ts.map(t => [X(t) - r, ty(t) + dy, tz(t) + dz * Math.min(1, tz(t) * 2)]); return [...p, [X(1) - r + dz, ty(1) + dy, 0], ...p.slice().reverse().map(q => [q[0], q[1], -q[2]])]; };
  const tubo = (p, rr, m, n, k) => add(new T.TubeGeometry(new T.CatmullRomCurve3(p.map(q => new T.Vector3(...q))), n, rr, k), m, 0, 0, 0);
  K.tag = "carena"; tubo(giro(0, 0), r, tub, 110, 16); K.tag = "bottazzo"; tubo(giro(r - .012, -.02), .032, scu, 110, 6);
  K.tag = "carena"; [1, -1].forEach(s => { const c = add(new T.ConeGeometry(r, .42, 16), scu, X(0) - r - .2, ty(0) + .03, s * bw); c.rotation.z = Math.PI / 2; });
  // maniglie e fasce scure sui tubolari
  K.tag = "bitte"; [1, -1].forEach(s => { [.16, .36, .56].forEach(t => { const a = add(new T.TorusGeometry(r + .006, .012, 6, 24), scu, X(t) - r, ty(t), s * tz(t)); a.rotation.y = Math.PI / 2; a.scale.z = 5; K.tube([[X(t) + .1, ty(t) + r, s * tz(t)], [X(t) + .16, ty(t) + r + .06, s * tz(t)], [X(t) + .3, ty(t) + r + .06, s * tz(t)], [X(t) + .36, ty(t) + r, s * tz(t)]], .013, scu, 10); }); });
  // pagliolo in teak a doghe e prendisole di prua
  const fy = .2, iz = t => Math.max(.01, tz(t) - r * .55), P = K.st(.02, .93, 26); K.tag = "interni"; K.skin(P.map(t => [[X(t) - r, fy + .2 * Math.pow(Math.max(0, (t - .6) / .4), 2), iz(t)], [X(t) - r, fy + .2 * Math.pow(Math.max(0, (t - .6) / .4), 2), 0]]), teak, true);
  for (let i = -5; i <= 5; i++) box(L * .58, .004, .012, fuga, X(.31) - r, fy + .004, i * .15);
  K.tag = "cuscini"; { const sh = new T.Shape(), q = K.st(.66, .9, 12); q.forEach((t, i) => { const x = X(t) - r, z = Math.max(0, iz(t) - .1); i ? sh.lineTo(x, z) : sh.moveTo(x, z); }); q.slice().reverse().forEach(t => sh.lineTo(X(t) - r, -Math.max(0, iz(t) - .1))); sh.closePath(); const c = add(new T.ExtrudeGeometry(sh, { depth: .2, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2 }).rotateX(Math.PI / 2), crema, 0, fy + .33, 0); c.rotation.z = .03; }
  // console centrale: mobiletto nero, ripiano in teak, vetro basso, volante
  const xc = X(.52); K.tag = "interni"; { const sh = new T.Shape(); [[-.24, 0], [.3, 0], [.2, .62], [.06, .74], [-.3, .66]].forEach((p, i) => i ? sh.lineTo(...p) : sh.moveTo(...p)); sh.closePath(); add(new T.ExtrudeGeometry(sh, { depth: .68, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2 }), nera, xc, fy, -.34); }
  box(.34, .025, .66, teak, xc - .12, fy + .735, 0).rotation.z = .22; box(.02, .16, .34, M("#0d2336", { roughness: .1 }), xc - .315, fy + .55, 0); [.24, -.24].forEach(z => { const o = cyl(.05, .05, .02, crema, xc - .315, fy + .55, z, null, 18); o.rotation.z = Math.PI / 2; });
  const gl = K.quad([xc + .16, fy + .7, -.34], [xc + .16, fy + .7, .34], [xc - .04, fy + 1.02, .3], [xc - .04, fy + 1.02, -.3], new T.MeshPhysicalMaterial({ color: 0x26323a, transparent: true, opacity: .5, roughness: .05, envMap: MB.env, side: T.DoubleSide, depthWrite: false })); gl.castShadow = false; K.tag = "bitte"; K.tube([[xc + .16, fy + .7, .34], [xc - .04, fy + 1.02, .3], [xc - .04, fy + 1.02, -.3], [xc + .16, fy + .7, -.34]], .012, K.chrome, 24);
  const W = K.volante(xc - .42, fy + .62, 0, .165, .5); mbHelm(T, G, "volante", W.hand, fy); G.userData.helm.wheel = W.c; G.userData.helm.floor = fy + .22;
  // sella a due posti e panca di poppa
  K.tag = "cuscini"; box(1.05, .4, .4, nera, xc - 1.2, fy + .2, 0); box(1.08, .13, .44, crema, xc - 1.2, fy + .46, 0); box(.1, .3, .44, crema, xc - 1.72, fy + .64, 0).rotation.z = .18; box(.4, .28, 1.25, nera, X(.1), fy + .14, 0); box(.42, .1, 1.28, crema, X(.1), fy + .33, 0);
  // roll bar con fanale, bandiera, golfare di prua
  K.tag = "bitte"; { const x = X(.03), z = bw - .12; [0, .1].forEach(d => K.tube([[x + d, fy, z], [x - .08 + d, .9, z - .02], [x - .16 + d, 1.3, z - .2], [x - .16 + d, 1.34, 0], [x - .16 + d, 1.3, -z + .2], [x - .08 + d, .9, -z + .02], [x + d, fy, -z]], .024, nero, 50)); box(.24, .05, .7, nero, x - .11, 1.36, 0); cyl(.03, .03, .1, crema, x - .11, 1.43, 0, null, 12); }
  K.bandiera(X(0) - .08, ty(0) + r, -(bw - .1), .5, .34); add(new T.TorusGeometry(.045, .012, 6, 16), K.chrome, X(.97) - r, ty(1) - r - .02, 0);
  // due fuoribordo sullo stesso perno: si muovono insieme
  if (!/Nessuno/i.test(b.engType || "")){ K.tag = "lift"; box(.1, .42, 1.15, nera, X(0) - r + .06, .2, 0); const E = new T.Group(); E.userData.ob = true; E.position.set(X(0) - r - .1, .28, 0); G.add(E); [.31, -.31].forEach(z => { const e = mbGenericOb(T, Object.assign({}, b, { engBrand: "", hp: 150 })); let n = 0; e.traverse(o => { if (!n && o.isMesh && o.visible && o.geometry.type === "ExtrudeGeometry" && o.material.color){ o.material.color = new T.Color("#15181b"); o.material.roughness = .2; n = 1; } }); e.userData.ob = false; e.scale.setScalar(.98); e.position.set(0, 0, z); E.add(e); }); }
  if (!b.noAvatar) mbSeatedMan(T, G, W.hand, fy, crema.color, null, { noSeat: true });
  K.luci([X(.9) - r, ty(.9) + .2, -tz(.9) * .9], [X(.9) - r, ty(.9) + .2, tz(.9) * .9], null); return G; }

/* pesi, potenze e prezzi da gioco (stimati da Claude): `drive` = kg totali, C di Crouch, CV, trim ottimo */
const snd = (cyl, rough, dark) => ({ t: 4, cyl, idle: 700, max: 6000, rough, dark });
const SPEC = {
  rondine: { noAvatar: true, name: "Rondine 42", bbCat: "Motoscafi", bbBrand: "", model: "Rondine 42", loa: 4.2, beam: 1.7, colorHull: "#4fa893", colorStripe: "#f3ead6", engType: "Fuoribordo", engBrand: "Laguna", engModel: "50", hp: 50, tank0: 25, fuel0: 25, parts: {}, drive: { kg: 400, C: 200, hp: 50, trim: 5, snd: snd(3, .5, .35) } },
  barena: { noAvatar: true, name: "Topa Barena 68", bbCat: "Topette", bbBrand: "", model: "Topa Barena 68", loa: 6.8, beam: 2.15, colorHull: "#1f5566", colorStripe: "#e9dcc0", engType: "Fuoribordo", engBrand: "Laguna", engModel: "100", hp: 100, tank0: 70, fuel0: 70, parts: {}, drive: { kg: 1080, C: 205, hp: 100, trim: 5, snd: snd(4, .35, .5) } },
  maestrale: { noAvatar: true, name: "Maestrale 33", bbCat: "Motoscafi", bbBrand: "", model: "Maestrale 33", loa: 10, beam: 2.5, colorHull: "#13284d", colorStripe: "#1fb7b0", engType: "Entrofuoribordo", engBrand: "Laguna", engModel: "2 × 350 V8", hp: 700, tank0: 400, fuel0: 400, parts: {}, drive: { kg: 4100, C: 300, hp: 700, trim: 6, snd: snd(8, .35, .9) } } };
const SCAFO = { rondine: 300, barena: 900, maestrale: 3200 }, PREZZO = { rondine: 800, barena: 1500, maestrale: 7500 };
const COL = { rondine: [["#4fa893", "#f3ead6"], ["#c9452f", "#f6f1e4"], ["#e3b53a", "#2a2f36"], ["#2d4f86", "#f2f2ee"]], barena: [["#1f5566", "#e9dcc0"], ["#7a2b22", "#eee3cb"], ["#3d5a3a", "#e9dcc0"], ["#e8e1cf", "#1f5566"]], maestrale: [["#13284d", "#1fb7b0"], ["#eef1f2", "#2a6fd0"], ["#16181b", "#d9a21b"], ["#8e1420", "#e9ecee"]] };
// pozzetto (centro, mezza lunghezza, mezza larghezza in frazioni): lì il gioco non disegna l'acqua
const BUCO = { rondine: [-.175, .22, .36], barena: [-.14, .26, .37], maestrale: [-.105, .1, .34], gommone: [-.12, .3, .32] };
return { BUCO, tipo, fai: (T, b) => ({ rondine, barena, maestrale, gommone })[tipo(b)](T, b), SPEC, SCAFO, PREZZO, COL };
})();
