/* ================= DOVE ERI (11.92, richiesta di Pietro) =================
   Ricaricando la pagina (anche da sola, per una versione nuova) si torna nella schermata dov'eri, non sulla mappa. Vale solo per una ricarica: aprendo l'app da capo si parte sempre da Mappe.
   Sta in sessionStorage (`cv_dove`): sparisce chiudendo l'app. Nuova schermata a tutto schermo = una voce in `FO`. Ristorazione e giri hanno la loro (`SMR.dove`/`SMR.vai`, `GIRO.dove`/`GIRO.vai`). */
(function(){
  if (typeof CV_GTV !== "undefined" && CV_GTV) return;   // il gioco riprende da sé (`RIP`)
  const K = "cv_dove", vis = s => { const e = document.querySelector(s); return !!e && !e.classList.contains("hidden"); }, foglio = s => vis("#sheet") && !!document.querySelector("#sheetIn" + s);
  // chiave → [si vede?, dati da ricordare, come si riapre]
  const FO = {
    news: [() => foglio(".news"), null, () => newsOpen()],
    party: [() => foglio(".party2"), null, () => openDiscos()],
    vp: [() => foglio(" .vp"), () => { const h = document.querySelector("#sheetIn .vpH h3"); return VPB.st.length === 2 && h ? h.textContent : null; }, n => vpApri(n)],
    az: [() => foglio(" [data-ah=smr]"), null, () => apBusiness()],
    fish: [() => vis("#fish"), null, () => fsOpen()],
    board: [() => vis("#board") && !!TB.st, () => ({ st: TB.st, v: TB.v }), d => openStation(d.st, d.v)] };
  const MO = ["mybarca", "meteo", "move", "ship", "my"], SO = ["boat", "mybarca", "rider", "info"];   // modalità che si riprendono, pagine aperte da dentro una modalità
  function dove(){
    const f = Object.keys(FO).find(k => { try{ return FO[k][0](); }catch(e){ return false; } });
    return { m: MODES[modeIdx].k, v: VIEWS.find(x => vis("#v-" + x)), pf: pfTab, f, fd: f && FO[f][1] ? FO[f][1]() : null, smr: window.SMR ? SMR.dove() : null, giro: window.GIRO ? GIRO.dove() : null }; }
  let ferma = true;
  const salva = () => { if (!ferma) try{ sessionStorage.setItem(K, JSON.stringify(dove())); }catch(e){} };
  function torna(d){
    const fai = f => { try{ f(); }catch(e){ console.warn("dove eri", e); } };
    if (CV_PAGE === "naviga" && MO.includes(d.m)) fai(() => { setMode(d.m); if (d.m === "my" && d.pf && d.pf !== "home") setPfTab(d.pf); if (SO.includes(d.v)) showView(d.v); });
    if (FO[d.f]) fai(() => FO[d.f][2](d.fd));
    if (d.smr && window.SMR) fai(() => SMR.vai(d.smr));
    if (d.giro && window.GIRO) fai(() => GIRO.vai(d.giro)); }
  let d = null, tipo = ""; try{ tipo = performance.getEntriesByType("navigation")[0].type; }catch(e){} try{ d = JSON.parse(sessionStorage.getItem(K)); }catch(e){}
  if (d && tipo === "reload" && !/[#&]smr=/.test(location.hash)) torna(d);
  ferma = false; setInterval(salva, 3000); addEventListener("pagehide", salva); document.addEventListener("visibilitychange", () => { if (document.hidden) salva(); });
})();
