/* Niente doppioni in memoria (richiesta di Pietro del 30/12/2026). three.js tiene ogni modello e ogni immagine due volte: sulla scheda grafica e nella memoria normale.
   Qui, quando un modello è fermo da qualche secondo, la copia normale si butta; se a qualcuno serve ancora (tocco su una barca, fusione, dispose e ritorno) si rilegge dalla
   scheda grafica da sola: chi usa `attributes.x.array` non deve sapere niente. Le immagini buttate hanno `image` = { width, height, via, cop }: chi vuole disegnarle su una tela no.
   Non si toccano: cose che cambiano (version > 0, uso dinamico), persone con le ossa, tele disegnate dal codice, i gruppi in `escludi`.
   Se il telefono toglie la scheda grafica alla pagina le copie non ci sono più: si ricarica e il gioco riprende da dov'era (RIP). */
export function copie(T, R, { radici, escludi, canvas }){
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
  const gd = T.BufferGeometry.prototype.dispose; T.BufferGeometry.prototype.dispose = function(){ try{ for (const A of parti(this)){ if (A._cop) A.array; A._gb = null; } }   // il buffer sta per sparire: si potrà ributtare solo dopo un nuovo passaggio alla scheda grafica
    catch(e){ console.warn("copie", e); } return gd.call(this); };
  // immagini: pixel riletti attaccando la texture a un fotogramma d'appoggio
  function legT(d){ const w = d.width, h = d.height, p = new Uint8Array(w * h * 4); C.lette++; if (C.chi) C.chi("immagine"); if (!d.tex || !gl.isTexture(d.tex)){ console.warn("copie: immagine già tolta"); return p; } const o = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING), pb = gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING), f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, f); gl.framebufferTexture2D(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, d.tex, 0); if (pb) gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, p); if (pb) gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pb); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, o); gl.deleteFramebuffer(f);
    if (d.flip){ const r = w * 4, t = new Uint8Array(r); for (let i = 0; i < h >> 1; i++){ const a = i * r, b = (h - 1 - i) * r; t.set(p.subarray(a, a + r)); p.copyWithin(a, b, b + r); p.set(t, b); } } return p; }
  const px = d => d.px || (d.tex && legT(d)) || new Uint8Array(d.width * d.height * 4);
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
  canvas.addEventListener("webglcontextrestored", () => { if (C.n || C.nt) location.reload(); });
  return C; }
