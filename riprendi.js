/* riprendi.js: la navigazione resta salvata (14.1, richiesta di Pietro del 31/12/2026).
   Mentre si naviga, destinazione, rotta e punto raggiunto stanno sul telefono (`ln_nav` = rotta, riscritta solo se cambia; `ln_nav_t` = quando e dove). Riaprendo la pagina:
   entro RIP_A la guida riparte da sola, fino a RIP_B compare la scheda «Riprendi», poi si butta. «Fine» o l'arrivo la cancellano. Mai mandata al server.
   Non vale per il giro di lavoro (giro.js riprende la sua tappa), il gioco e i link che portano altrove. Script normale, dopo app.js. */
(function(){
  if (CV_GTV || CV_PAGE !== "naviga") return; const RIP_A = 60 * 60000, RIP_B = 12 * 3600000;
  let R0 = null, avuta = false; const via = () => { store.set("ln_nav", null); store.set("ln_nav_t", null); R0 = null; avuta = false; };
  function salva(){ if (!NAV){ if (avuta) via(); return; } if (NAV.giro != null || NAV.noRec || NAV.arrived || !NAV.R || NAV.R.src === "aria" || NAV.R.nessuno){ if (avuta && NAV.arrived) via(); return; }
    if (R0 !== NAV.R){ R0 = NAV.R; const o = NAV.origin; store.set("ln_nav", { v: 1, dest: { name: NAV.dest.name, lat: NAV.dest.lat, lng: NAV.dest.lng }, travel: NAV.travel, from: o ? { name: o.name, lat: o.lat, lng: o.lng } : null, R: NAV.R, ztl: ZTL_SCELTA, br: ROUTE_NO_BR, ow: ROUTE_OW_ONLY, fast: ROUTE_FAST }); avuta = true; }
    store.set("ln_nav_t", { t: Date.now(), i: NAV.idx || 0, d: NAV.done || 0, p: !!NAV.pending, m: NAV.restM || null }); }
  setInterval(salva, 5000); addEventListener("pagehide", salva); document.addEventListener("visibilitychange", () => { if (document.hidden) salva(); });
  const S = store.get("ln_nav", null), T = store.get("ln_nav_t", null); if (!S || !T || !S.dest || !S.R || !Array.isArray(S.R.pts)) return;
  const eta = Date.now() - T.t; if (eta > RIP_B) return via();
  const q = new URLSearchParams(location.search); if (q.get("azione") || (q.get("modo") && q.get("modo") !== "nautica") || /[#&]smr=/.test(location.hash)) return;
  // ripresa andata male due volte di fila in un minuto: si chiede invece di ripartire da soli
  const L = store.get("ln_nav_n", []).filter(t => Date.now() - t < 60000), sola = eta < RIP_A && L.length < 2;
  let el = null; const chiudi = () => { if (el){ el.remove(); el = null; } };
  function parti(){ chiudi(); if (NAV) return; store.set("ln_nav_n", L.concat(Date.now())); ZTL_SCELTA = S.ztl || null; ROUTE_NO_BR = !!S.br; ROUTE_OW_ONLY = !!S.ow; ROUTE_FAST = S.fast || null; if (PLAN){ PLAN = null; }
    R0 = null; startNav(S.dest, { travel: S.travel, R: S.R, from: T.p ? S.from : null, rip: true }).catch(e => console.warn("ripresa", e)); if (!NAV) return;
    if (!T.p){ NAV.idx = Math.min(T.i, S.R.pts.length - 2); NAV.done = T.d; NAV.proj = null; NAV.offSince = 0; navTick(lastPos); } }
  function scheda(){ el = document.createElement("div"); el.id = "navRip"; el.innerHTML = `<div><small>Navigazione interrotta</small><b></b></div><button class="no" aria-label="Chiudi"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button><button class="si">Riprendi</button>`;
    el.querySelector("b").textContent = S.dest.name || "Destinazione"; el.querySelector(".si").onclick = () => { haptic(); parti(); }; el.querySelector(".no").onclick = () => { chiudi(); if (!NAV) via(); }; $("#v-map").appendChild(el); }
  // si aspettano mappa, scheda Mappe in vista e, per un po', il GPS
  const t0 = Date.now(), J = setInterval(() => { if (NAV || PLAN){ clearInterval(J); return; } let ok = false; try{ ok = !!map && !!map.getSource("route") && $("#v-map").offsetParent !== null; }catch(e){} if (!ok) return;
    if (watchId === null && sola) startGps(); if (sola && !lastPos && Date.now() - t0 < 9000) return; clearInterval(J); sola ? parti() : scheda(); }, 400);
  setInterval(() => { if (el && (NAV || PLAN)) chiudi(); }, 800);
})();
