/* Niente doppioni in memoria (richiesta di Pietro del 30/12/2026). three.js tiene ogni modello e ogni immagine due volte: sulla scheda grafica e nella memoria normale.
   Qui, quando un modello è fermo da qualche secondo, la copia normale si butta; se a qualcuno serve ancora (tocco su una barca, fusione, dispose e ritorno) si rilegge dalla
   scheda grafica da sola: chi usa `attributes.x.array` non deve sapere niente. Le immagini buttate hanno `image` = { width, height, via, cop }: chi vuole disegnarle su una tela no.
   Non si toccano: cose che cambiano (version > 0, uso dinamico), persone con le ossa, tele disegnate dal codice, i gruppi in `escludi`.
   Se il telefono toglie la scheda grafica alla pagina le copie non ci sono più: si ricarica e il gioco riprende da dov'era (RIP). */
export function copie(T, R, { radici, escludi, tieni, canvas }){
  const gl = R.getContext(), C = { mb: 0, n: 0, nt: 0, lette: 0, tmp: new WeakMap(), chi: null };
  if (!gl || !gl.getBufferSubData || !window.GMEM) return null;
  const Rs = () => { const L = [R]; try{ if (SAL.r) L.push(SAL.r); }catch(e){} return L; };
  const legA = (gb, K, n) => { const r = new K(n); C.lette++; if (C.chi) C.chi("punti"); if (!gl.isBuffer(gb)){ console.warn("copie: buffer già tolto"); return r; } const o = gl.getParameter(gl.COPY_READ_BUFFER_BINDING); gl.bindBuffer(gl.COPY_READ_BUFFER, gb); gl.getBufferSubData(gl.COPY_READ_BUFFER, 0, r); gl.bindBuffer(gl.COPY_READ_BUFFER, o); return r; };
  const up = function(){ this._gb = window.GMEM.ult; }; T.BufferAttribute.prototype.onUploadCallback = up; T.InterleavedBuffer.prototype.onUploadCallback = up;
  const pieno = (A, v) => Object.defineProperty(A, "array", { value: v, writable: true, enumerable: true, configurable: true });
  function via(A){ const a = A.array, K = a.constructor, n = a.length, gb = A._gb, b = a.byteLength; A._cop = b; C.mb += b / 1e6; C.n++;
    const fuori = v => { A._cop = 0; C.mb -= b / 1e6; C.tmp.delete(A); pieno(A, v); return v; };
    Object.defineProperty(A, "array", { enumerable: true, configurable: true, get: () => fuori(legA(gb, K, n)), set: v => { fuori(v); } }); }
  const parti = g => { const L = []; for (const k in g.attributes){ const a = g.attributes[k]; L.push(a.isInterleavedBufferAttribute ? a.data : a); } if (g.index) L.push(g.index); return L; };
  const gd = T.BufferGeometry.prototype.dispose; T.BufferGeometry.prototype.dispose = function(){ try{ for (const A of parti(this)){ if (A._cop && !A._dor) A.array; A._gb = null; } }   // il buffer sta per sparire: si potrà ributtare solo dopo un nuovo passaggio alla scheda grafica
    catch(e){ console.warn("copie", e); } return gd.call(this); };
  // immagini: pixel riletti attaccando la texture a un fotogramma d'appoggio
  function legT(d){ const w = d.width, h = d.height, p = new Uint8Array(w * h * 4); C.lette++; if (C.chi) C.chi("immagine"); if (!d.tex || !gl.isTexture(d.tex)){ console.warn("copie: immagine già tolta"); return p; } const o = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING), pb = gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING), f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, f); gl.framebufferTexture2D(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, d.tex, 0); if (pb) gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, p); if (pb) gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pb); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, o); gl.deleteFramebuffer(f);
    if (d.flip){ const r = w * 4, t = new Uint8Array(r); for (let i = 0; i < h >> 1; i++){ const a = i * r, b = (h - 1 - i) * r; t.set(p.subarray(a, a + r)); p.copyWithin(a, b, b + r); p.set(t, b); } } return p; }
  const px = d => d.dor ? (sveglia([d.dor]), new Uint8Array(d.width * d.height * 4)) : d.px || (d.tex && legT(d)) || new Uint8Array(d.width * d.height * 4);
  const P = Object.getPrototypeOf(gl), s0 = P.texSubImage2D, i0 = P.texImage2D;
  P.texSubImage2D = function(t, l, x, y, f, ty, im){ if (arguments.length === 7 && im && im.cop) return s0.call(this, t, l, x, y, im.width, im.height, f, ty, px(im)); return s0.apply(this, arguments); };
  P.texImage2D = function(t, l, i, f, ty, im){ if (arguments.length === 6 && im && im.cop) return i0.call(this, t, l, i, im.width, im.height, 0, f, ty, px(im)); return i0.apply(this, arguments); };
  const man = t => { for (const r of Rs()){ if (r.properties.has && !r.properties.has(t)) continue; const p = r.properties.get(t); if (p.__webglTexture && p.__version === t.version) return p.__webglTexture; } return null; };
  const td = T.Texture.prototype.dispose; T.Texture.prototype.dispose = function(){ const d = this.source && this.source.data; if (d && d.cop && d.tex){ try{ d.px = legT(d); }catch(e){} d.tex = null; } return td.call(this); };
  function viaT(t){ const s = t.source, d = s.data; if (d.cop){ if (d.px && !d.tex){ const h = man(t); if (h){ d.tex = h; d.px = null; } } return; }
    const h = man(t); if (!h) return; s.data = { width: d.width, height: d.height, via: 1, cop: 1, tex: h, px: null, flip: t.flipY }; C.nt++; C.mb += d.width * d.height * 4 / 1e6; if (d.close) d.close(); else if (d.getContext) d.width = d.height = 1; }
  const buona = t => { const d = t.source && t.source.data; if (!d || !d.width || !d.height || t.premultiplyAlpha || t.format !== T.RGBAFormat || t.type !== T.UnsignedByteType || t.isDataTexture || t.isRenderTargetTexture) return false; if (d.cop) return !!d.px;
    if (d.via || d.width * d.height < 4096) return false; if (window.ImageBitmap && d instanceof ImageBitmap) return !t.flipY; return d instanceof HTMLImageElement ? d.complete : !!(d.getContext && d.sn); };
  /* un giro ogni 4 s: solo ciò che era già lì, uguale, al giro prima */
  C.giro = () => { if (gl.isContextLost()) return; const no = new Set(escludi().filter(Boolean)), G = new Set(), X = new Map(), im = new Map(), osso = new Set();
    const va = o => { if (no.has(o)) return; const g = o.geometry; if (g && g.attributes){ (o.isSkinnedMesh ? osso : G).add(g); }
      if (o.material) for (const m of Array.isArray(o.material) ? o.material : [o.material]) for (const k in m){ const t = m[k]; if (t && t.isTexture && buona(t)){ X.set(t.source, X.get(t.source) || t); } } for (const c of o.children) va(c); };
    radici().filter(Boolean).forEach(va);
    let q = 0; for (const g of G){ if (osso.has(g)) continue; for (const A of parti(g)){ if (A._cop || !A._gb || A.version || A.usage !== T.StaticDrawUsage || !A.array || A.array.byteLength < 2048) continue; if (!C.tmp.has(A)){ C.tmp.set(A, 1); continue; } if (q++ > 150) break; if (gl.isBuffer(A._gb)) via(A); } }
    for (const s of X.keys()) im.set(s.data, (im.get(s.data) || 0) + 1);   // stessa immagine in due texture diverse: si lascia
    q = 0; for (const [s, t] of X){ if (im.get(s.data) > 1) continue; if (!C.tmp.has(s) || C.tmp.get(s) !== t.version){ C.tmp.set(s, t.version); continue; } if (q++ > 24) break; viaT(t); } };
  /* ---------- quello che non si vede va sul disco (richiesta di Pietro del 30/12/2026: «non carichiamo mezza Venezia») ----------
     Un modello spento da ~16 s (barche della Darsena, stazi, yacht, battelli lontani, interni dello yacht…) si scrive in IndexedDB `gtv-dorme` e sparisce da memoria e scheda grafica;
     quando torna acceso (`C.vista`, ogni mezzo secondo, o il primo disegno) si rilegge in pochi millisecondi. Mentre dorme è un modello vuoto: al massimo compare un attimo dopo, mai pezzi strani.
     Un'immagine dorme solo se dormono tutti i modelli che la usano. `tieni` = scene che non dormono mai (personaggio, armi in mano). Ciò che è già sul disco non si riscrive. */
  const D = { db: null, n: 0, occ: false, G: new Map(), X: new Map(), H: new WeakMap(), nG: 0, nX: 0, mb: 0, sv: 0, ms: 0, err: 0 }; C.D = D;
  try{ const q = indexedDB.open("gtv-dorme", 1); q.onupgradeneeded = () => q.result.createObjectStore("x"); q.onsuccess = () => { const db = q.result, t = db.transaction("x", "readwrite"); t.objectStore("x").clear(); t.oncomplete = () => { D.db = db; }; }; q.onerror = () => {}; }catch(e){}
  const fine = t => new Promise((ok, no) => { t.oncomplete = ok; t.onerror = t.onabort = () => no(t.error); });
  const dorA = A => { const K = A.array.constructor; A._dor = 1; A._cop = .001; A._gb = null; C.tmp.delete(A); Object.defineProperty(A, "array", { enumerable: true, configurable: true, get: () => { const q = D.G.get(A._dorG); if (q && !q.torna) sveglia([q]); return new K(0); }, set: v => { A._dor = A._cop = 0; pieno(A, v); } }); };
  const pixel = (d, t) => { if (d.cop) return d.px || (d.tex ? legT(d) : null); const h = man(t); if (h) return legT({ width: d.width, height: d.height, tex: h, flip: t.flipY });
    if (t.flipY && window.ImageBitmap && d instanceof ImageBitmap) return null; const c = document.createElement("canvas"); c.width = d.width; c.height = d.height; const x = c.getContext("2d"); x.drawImage(d, 0, 0); const p = x.getImageData(0, 0, d.width, d.height).data; c.width = c.height = 1; for (let i = 3; i < p.length; i += 4) if (p[i] < 255) return null; return new Uint8Array(p.buffer); };
  async function dormi(LG, LX){ D.occ = true; try{ const t = D.db.transaction("x", "readwrite"), S = t.objectStore("x"), ok = fine(t);
      for (const q of LG) if (!q.salvo) S.put(parti(q.g).map(A => A.array), q.id); for (const q of LX) if (!q.salvo){ q.p = pixel(q.s.data, q.t[0]); if (q.p) S.put(q.p, q.id); }
      await ok; if (gl.isContextLost()) return;
      for (const q of LG){ q.salvo = true; if (q.via) continue; const g = q.g; if (!g.boundingSphere) g.computeBoundingSphere(); if (!g.boundingBox) g.computeBoundingBox(); q.dr = [g.drawRange.start, g.drawRange.count]; let b = 0; for (const A of parti(g)){ b += A.array.byteLength; A._dorG = g; if (A._cop) A.array; dorA(A); } g.setDrawRange(0, 0); gd.call(g); q.b = b; q.dorme = true; D.nG++; D.mb += b / 1e6; }
      for (const q of LX){ const p = q.p; q.p = null; if (!p && !q.salvo){ q.mai = true; continue; } q.salvo = true; if (![...q.us].every(g => g && D.G.get(g) && D.G.get(g).dorme && !D.G.get(g).torna)) continue; const d = q.s.data; q.t.forEach(x => td.call(x)); q.s.data = { width: d.width, height: d.height, via: 1, cop: 1, dor: q, tex: null, px: null, flip: q.t[0].flipY }; if (d.close) d.close(); else if (d.getContext) d.width = d.height = 1; q.dorme = true; D.nX++; D.mb += d.width * d.height * 4 / 1e6; }
    }catch(e){ D.err++; console.warn("dorme", e); if (D.err > 3) D.db = null; }finally{ D.occ = false; } }
  function sveglia(L){ const Q = new Set(); for (const q of L){ if (!q) continue; if (q.g) for (const s of q.sx){ const x = D.X.get(s); if (x && x.dorme && !x.torna) Q.add(x); } if (q.dorme && !q.torna) Q.add(q); } if (!Q.size || !D.db) return; const t0 = performance.now(); for (const q of Q) q.torna = true;
    const S = D.db.transaction("x").objectStore("x"), W = [...Q].map(q => new Promise((ok, no) => { const r = S.get(q.id); r.onsuccess = () => r.result ? ok([q, r.result]) : no("manca"); r.onerror = () => no(r.error); }));
    Promise.all(W).then(R => { R.sort((a, b) => (a[0].g ? 1 : 0) - (b[0].g ? 1 : 0)); for (const [q, v] of R){ q.dorme = q.torna = false; D.sv++;
        if (q.g){ const g = q.g; gd.call(g); parti(g).forEach((A, i) => { A.array = v[i]; A._gb = null; }); g.setDrawRange(q.dr[0], q.dr[1]); D.H.delete(g); D.nG--; D.mb -= q.b / 1e6; }
        else { const d = q.s.data; q.t.forEach(x => td.call(x)); if (d.cop) d.dor = null, d.px = v; D.nX--; D.mb -= d.width * d.height * 4 / 1e6; } } D.ms = Math.max(D.ms, performance.now() - t0); })
      .catch(e => { console.warn("sveglia", e); D.err++; if (C.guasto) C.guasto(String(e)); }); }   // dati spariti dal disco: chi ospita ricarica la pagina, si riprende da dov'era
  C.vista = () => { if (!D.nG && !D.occ) return; const L = []; const va = o => { if (!o.visible) return; const g = o.geometry, q = g && D.G.get(g); if (q){ q.via = true; if (q.dorme) L.push(q); } for (const c of o.children) va(c); }; radici().filter(Boolean).forEach(va); if (L.length) sveglia(L); };
  C.notte = () => { if (!D.db || D.occ || gl.isContextLost()) return; const no = new Set([...escludi(), ...tieni()].filter(Boolean)), V = new Set(), N = new Map(), U = new Map(), uso = new Map(), At = new Map();
    const tx = (o, f) => { if (o.material) for (const m of Array.isArray(o.material) ? o.material : [o.material]) for (const k in m){ const t = m[k]; if (t && t.isTexture && t.source) f(t); else if (k === "uniforms") for (const u in t){ const v = t[u] && t[u].value; if (v && v.isTexture) f(v); } } };
    const va = (o, vis, fermo) => { vis = vis && o.visible; fermo = fermo || no.has(o) || !!o.isSkinnedMesh || !!o.isSprite || !!o.isPoints || !!o.isLine; const g = o.geometry; if (g && g.attributes){ if (vis || fermo) V.add(g); else if (!N.has(g)) N.set(g, new Set()); tx(o, t => { const s = t.source; (U.get(s) || U.set(s, new Set()).get(s)).add(t); (uso.get(s) || uso.set(s, new Set()).get(s)).add(fermo ? null : g); if (N.has(g)) N.get(g).add(s); }); } for (const c of o.children) va(c, vis, fermo); };
    radici().filter(Boolean).forEach(o => va(o, true, false)); tieni().filter(Boolean).forEach(o => va(o, true, true));
    for (const g of D.G.keys()) if (!V.has(g) && !N.has(g) ) D.G.delete(g);   // modello tolto dal gioco
    for (const s of D.X.keys()) if (!U.has(s)) D.X.delete(s);
    for (const g of [...V, ...N.keys()]) for (const A of parti(g)) At.set(A, (At.get(A) || 0) + 1);
    const LG = [], LX = []; let b = 0; for (const [g, sx] of N){ if (V.has(g)){ D.H.delete(g); continue; } let q = D.G.get(g); if (q && q.dorme) continue; const h = (D.H.get(g) || 0) + 1; D.H.set(g, h); if (h < 4 || b > 5e6) continue;
      const P = parti(g); if (!P.length || g.morphAttributes && g.morphAttributes.position || P.some(A => A.version || A.usage !== T.StaticDrawUsage || At.get(A) > 1 || !A._cop && (!A.array || !A.array.byteLength))) continue;
      const w = P.reduce((n, A) => n + (A._cop || A.array.byteLength), 0); if (w < 6000 && ![...sx].some(s => s.data && s.data.width * s.data.height > 6e4)) continue; if (!q) D.G.set(g, q = { g, id: "g" + ++D.n, salvo: false }); q.sx = sx; q.via = false; b += w; LG.push(q); }
    for (const [s, L] of U){ const d = s.data; let q = D.X.get(s); if (!d || q && (q.dorme || q.mai) || b > 9e6) continue; const t = [...L][0]; if (t.version > 1 || !(buona(t) || d.cop && (d.tex || d.px) && !d.dor) || d.width * d.height < 16000) continue; if (![...uso.get(s)].every(g => g && D.G.get(g) && D.G.get(g).dorme)) continue;
      if (!q) D.X.set(s, q = { s, id: "x" + ++D.n, salvo: false }); q.t = [...L]; q.us = uso.get(s); b += d.width * d.height * 4; LX.push(q); }
    if (LG.length || LX.length) dormi(LG, LX); };
  canvas.addEventListener("webglcontextrestored", () => { if (C.n || C.nt) location.reload(); });
  return C; }
