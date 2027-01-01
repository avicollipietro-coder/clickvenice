/* statue.js = STA: statue e vere da pozzo di Venezia in 3D, sulla mappa e nel gioco (richiesta di Pietro del 01/01/2027).
   Posizioni vere da OpenStreetMap (© contributors, ODbL) in dati/statue.json, fatto da strumenti/statue/punti.py; modelli in gtvenice/statue.glb, da strumenti/statue/statue.py
   (nodi = nome del modello, `<nome>_l` = versione da lontano, colori nei vertici, un materiale solo). Un InstancedMesh per modello, riempito solo con quelli vicini.
   Nel gioco sono solide (lastre `sta`) e i passanti ci girano attorno (`STA.in`). Script normale, dopo app.js. */
const STA = { d: null, L: [], im: {}, g: null, at: null, sat: null,
  VIA: [[45.439204, 12.341363], [45.433896, 12.343344], [45.4333491, 12.3399094], [45.4332846, 12.3396561], [45.43697, 12.336243]],   // su OpenStreetMap sono «edifici» e diventavano case
  ALTI: { marco: 1, todaro: 1, re: 1, colleoni: 1, obelisco: 1, garibaldi: 1 },   // si vedono da più lontano
  POZ: ["pozzoA", "pozzoB", "pozzoC", "pozzoD"],
  // solidi: [mezza larghezza, mezza profondità, altezza, scarto in avanti] dal più basso al più alto
  SOL: { pozzoA: [[1.55, 1.55, .16], [1.25, 1.25, .32], [.76, .76, 1.34]], pozzoB: [[1.3, 1.3, .16], [.88, .88, 1.2]], pozzoC: [[1.55, 1.55, .16], [1.25, 1.25, .32], [.84, .84, 1.34]], pozzoD: [[1, 1, .16], [.8, .8, 1.2]],
    goldoni: [[1.7, 1.7, .17], [1.36, 1.36, .34], [1.05, 1.05, .51], [.95, .95, 3.3], [.55, .55, 6.3]], manin: [[3.65, 3.65, .9], [1.25, 1.25, 3.4], [.55, .55, 6.3]], tommaseo: [[1.35, 1.35, .17], [1.05, 1.05, 3], [.5, .5, 5.7]], sarpi: [[1.25, 1.25, .17], [.95, .95, 2.7], [.5, .5, 5.4]],
    colleoni: [[2.35, 4.35, .9], [1.55, 2.3, 6.35], [.6, 1.7, 9.6]], re: [[2.8, 4.2, .18], [2.5, 3.9, .36], [2.1, 3.5, .54], [1.5, 2.5, 4.5], [.6, 1.8, 8.6]], garibaldi: [[3.5, 3.5, .5], [1.75, 1.75, 3.4], [.5, .5, 5.8]],
    marco: [[2.6, 2.6, .19], [2.25, 2.25, .38], [1.9, 1.9, .57], [1.55, 1.55, .76], [1.05, 1.05, 14], [.5, 1.3, 16.4]], todaro: [[2.6, 2.6, .19], [2.25, 2.25, .38], [1.9, 1.9, .57], [1.55, 1.55, .76], [1.05, 1.05, 14], [.7, .5, 17]],
    gobbo: [[.45, .9, 1.52, -.15], [.45, .9, .9, -1.5]], moro: [[.45, .4, 2.5]], obelisco: [[1.4, 1.4, .17], [1, 1, .34], [.7, .7, 7]], colonna: [[.9, .9, .2], [.4, .4, 5.1]], leonecol: [[1.1, 1.1, .17], [.7, .7, 1.1], [.38, .38, 6.4]], busto: [[.48, .43, .16], [.33, .28, 2.5]], x: [[1.05, 1.05, .17], [.65, .65, 3]] } };
STA.sol = m => STA.SOL[m] || (/^busto/.test(m) ? STA.SOL.busto : STA.SOL.x);
STA.via = r => { const a = r[0]; if (Math.abs(a[1] - 45.4365) > .004 || Math.abs(a[0] - 12.3398) > .0045) return false; let x = 0, y = 0; const n = r.length - 1; for (let i = 0; i < n; i++){ x += r[i][0] / n; y += r[i][1] / n; }
  return STA.VIA.some(v => Math.abs(v[0] - y) < 1.5e-5 && Math.abs(v[1] - x) < 2.2e-5) && r.every(q => Math.abs(q[0] - x) < 1.1e-4 && Math.abs(q[1] - y) < 8e-5); };
STA.in = p => { for (const o of STA.vic || []) if (Math.abs(p.lat - o.lat) < 4.5e-5 && Math.abs(p.lng - o.lng) < 6e-5){ const e = (p.lng - o.lng) * VD_KX, n = (p.lat - o.lat) * VD_KY, c = Math.cos(o.a), s = Math.sin(o.a); if (Math.abs(e * c - n * s) < o.w && Math.abs(e * s + n * c) < o.z) return true; } return false; };
STA.carica = () => { if (STA.load) return; STA.load = true;
  Promise.all([fetch("dati/statue.json?v=1").then(r => r.json()), import(new URL("vendor/GLTFLoader.js", location.href).href).then(m => new m.GLTFLoader().loadAsync("gtvenice/statue.glb?v=1"))]).then(([d, gl]) => {
    const T = SAL.T; STA.d = d; STA.L = d.w.map(w => ({ lat: w[0], lng: w[1], r: w[2], m: STA.POZ[w[3]] })).concat(d.s.map(s => ({ lat: s[0], lng: s[1], r: s[2], m: s[3], n: s[4] })));
    STA.L.forEach(o => { const s = STA.sol(o.m)[0], f = STA.sol(o.m).reduce((a, b) => b[2] > .5 && !a ? b : a, null) || s; o.e = vdE(o.lng); o.nn = vdN(o.lat); o.a = o.r * Math.PI / 180; o.w = f[0] + .35; o.z = f[1] + .35 + Math.abs(f[3] || 0); });
    STA.mat = new T.MeshLambertMaterial({ vertexColors: true }); STA.g = new T.Group(); STA.g.name = "statue"; const N = {}; STA.L.forEach(o => N[o.m] = (N[o.m] || 0) + 1); gl.scene.updateMatrixWorld(true);
    gl.scene.traverse(q => { if (!q.isMesh) return; const k = N[q.name.replace(/_l$/, "")]; if (!k) return; const i = new T.InstancedMesh(q.geometry, STA.mat, k); i.frustumCulled = false; i.count = 0; i.visible = false; i.userData.fuso = true; i.userData.M0 = q.matrixWorld.clone(); i.name = q.name; STA.im[q.name] = i; STA.g.add(i); });
    STA.at = null; STA.tick(); }).catch(e => { STA.load = false; STA.no = Date.now() + 20000; console.warn("statue", e); }); };
STA.tick = () => {
  if (!map || !SAL.T || !SAL.scene || window.CV_DU || (STA.no && Date.now() < STA.no)) return; const gp = window.CV_GTV && window.CV_GTV.pos, c = gp || map.getCenter(), z = map.getZoom(), q = window.GTV_Q;
  if (CV_GTV && !gp) return;
  if (!STA.pv){ STA.pv = true; const P = SAL.pont || (SAL.pont = new Map()); STA.VIA.forEach((v, i) => P.set("sta" + i, [v[1], v[0]])); try{ salHideBase(); }catch(e){} }
  if (!gp && (z < 15 || !LY.d3)){ if (STA.g) STA.g.visible = false; return; }
  if (!STA.g) return STA.carica();
  if (STA.g.parent !== SAL.scene){ SAL.scene.add(STA.g); SAL.O = SAL.O || SAL_O; SAL.any = true; } STA.g.visible = true;
  const ce = vdE(c.lng), cn = vdN(c.lat), T = SAL.T;
  // da vicino il modello intero, poi quello leggero; i monumenti alti fino a 900 m
  const Rd = gp ? (q ? 32 : 60) : z > 17.5 ? 70 : 0, R = gp ? (q ? 150 : 280) : Math.min(700, 320 * Math.pow(2, 17 - z)), k = Rd + "|" + Math.round(R / 60);
  if (STA.at && STA.at[2] === k && Math.hypot(ce - STA.at[0], cn - STA.at[1]) < (gp ? 8 : 25)) return; STA.at = [ce, cn, k];
  const n = {}, M = STA.M || (STA.M = new T.Matrix4()), P = STA.P || (STA.P = new T.Matrix4());
  for (const o of STA.L){ const d = Math.hypot(o.e - ce, o.nn - cn); if (d > (STA.ALTI[o.m] ? Math.max(R, 900) : R)) continue; const nm = d < (STA.ALTI[o.m] ? Rd * 2 : Rd) || !STA.im[o.m + "_l"] ? o.m : o.m + "_l", im = STA.im[nm]; if (!im) continue;
    // davanti = +z; rotta r (da nord in senso orario) → est = sen r, nord = cos r, e nella scena nord = −z
    M.makeRotationY(Math.PI - o.a).setPosition(o.e, 0, -o.nn); im.setMatrixAt(n[nm] = n[nm] || 0, P.multiplyMatrices(M, im.userData.M0)); n[nm]++; }
  for (const nm in STA.im){ const im = STA.im[nm]; im.count = n[nm] || 0; im.visible = im.count > 0; if (im.count) im.instanceMatrix.needsUpdate = true; }
  if (gp && (!STA.sat || Math.hypot(ce - STA.sat[0], cn - STA.sat[1]) > 60)){ STA.sat = [ce, cn]; const sl = []; STA.vic = STA.L.filter(o => Math.hypot(o.e - ce, o.nn - cn) < 190);
    STA.vic.forEach(o => STA.sol(o.m).forEach(s => { const f = s[3] || 0; sl.push({ lat: SAL_O.lat + (o.nn + Math.cos(o.a) * f) / VD_KY, lng: SAL_O.lng + (o.e + Math.sin(o.a) * f) / VD_KX, out: (o.r + 90) % 360, hl: s[0], hw: s[1], bot: -.2, top: s[2], sta: 1 }); }));
    window.SAL_SLABS = (window.SAL_SLABS || []).filter(x => !x.sta).concat(sl); window.SAL_SLABS_V = (window.SAL_SLABS_V || 0) + 1; }
  try{ map.triggerRepaint(); }catch(e){} };
setInterval(() => { try{ STA.tick(); }catch(e){ console.warn("statue", e); } }, 900);
