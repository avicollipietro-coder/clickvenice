/* ================= GIRO DI OGGI (San Marco Ristorazione, dentro ClickBusiness) =================
   Il turno si scrive prima sul telefono (`ln_giro` = turno aperto, `ln_giri` = turni chiusi) e poi va all'ufficio (`smr_turno_salva`, coda `ln_giro_coda`, foto dei DDT in IndexedDB `cv-giro`): senza rete non si perde niente.
   La posizione di chi guida NON si manda mai: all'ufficio arrivano solo le tappe, gli orari e l'ora di arrivo stimata.
   Il riquadro `#giro` sta tra la mappa e la barra in basso; naviga con `startNav` di app.js (con `noRec`: i tragitti di lavoro non insegnano le rotte del pubblico).
   Arrivo = GPS entro ARR metri dalla tappa. Usa `store`, `esc`, `hav`, `haptic`, `toast`, `startNav`, `stopNav`, `lastPos` di app.js. */
(function(){
  if ((typeof CV_GTV !== "undefined" && CV_GTV) || /[?&]modo=gtv/.test(location.search)) return;   // nel gioco non serve
  const ARR = 100, VIA = 200, VIA_S = 20, ACC = 60, GPS_S = 20;   // metri per l'arrivo, metri e secondi per dire «sei ripartito», precisione minima, secondi di validità del GPS
  // luoghi, clienti, giri e orari NON stanno nel codice (il repo è pubblico): arrivano dal server (`smr_giri`) o da un file, copia in `ln_giro_dati`
  let DT = store.get("ln_giro_dati", null);
  const PL = n => (DT && DT.luoghi[n]) || {};
  function valido(d){ try{ const H = /^\d\d:\d\d$/, N = x => typeof x === "string" && x && x.length < 80; return d.tipo === "giri-clickbusiness" && Array.isArray(d.barche) && d.barche.every(N) && d.giri && typeof d.giri === "object"
    && Object.values(d.luoghi).every(l => Array.isArray(l.clienti) && l.clienti.every(N) && (l.lat == null || (Math.abs(l.lat) <= 90 && Math.abs(l.lng) <= 180)))
    && Object.values(d.giri).every(g => N(g.nome) && g.tappe.length > 0 && g.tappe.every(t => H.test(t.t) && (!t.max || H.test(t.max)) && d.luoghi[t.n])); }catch(e){ return false; } }
  // motivo, cosa succede: «via» = la tappa si salta, «scusa» = il ritardo non è di chi guida fino al rientro alla base, «nota» = si segna e basta
  const PROB = [["Merce o polybox non pronti", "scusa"], ["Evento non ancora finito", "scusa"], ["Annullata dal cliente", "via"], ["Tappa non raggiungibile", "via"], ["Marea troppo bassa", "nota"], ["Barca ferma o guasta", "nota"], ["Altro problema", "nota"]];
  const I = { x: '<path d="M6 6l12 12M18 6L6 18"/>', su: '<path d="M15 5l-7 7 7 7"/>', li: '<path d="M4 6h1M4 12h1M4 18h1M9 6h11M9 12h11M9 18h11"/>', go: '<path d="M9 5l7 7-7 7"/>' };
  const ic = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
  const VAR = `--f:#f4f7f9;--b:#fff;--t:#12304a;--m:#566c80;--l:#dde5eb;--a:#087f94;--on:#fff;--ro:#c42f2a;--ok:#0c7d49;font-family:"Exo2V",system-ui,sans-serif;font-size:16px;color:var(--t)`;
  const VARN = `--f:#081420;--b:#0f2030;--t:#eaf2f7;--m:#93a9bb;--l:#1c3143;--a:#38cbdc;--on:#081420;--ro:#ff8a7e;--ok:#3ecf8b;color-scheme:dark`;
  const CSS = `
:is(#giro,#giroF){${VAR}} body.night :is(#giro,#giroF){${VARN}}
:is(#giro,#giroF) *{box-sizing:border-box} :is(#giro,#giroF) :is(button,input,select){font:inherit;color:inherit} :is(#giro,#giroF) button{border:0;background:none;cursor:pointer;touch-action:manipulation}
:is(#giro,#giroF) :is(button,input,select):focus-visible{outline:2px solid var(--a);outline-offset:1px}
:is(#giro,#giroF) svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
:is(#giro,#giroF) .go{display:block;width:100%;min-height:54px;padding:10px 16px;border-radius:12px;background:var(--a);color:var(--on);font-size:18px;font-weight:650}
:is(#giro,#giroF) .se{min-height:48px;padding:8px 14px;border:1px solid var(--l);border-radius:12px;background:var(--b);color:var(--a);font-weight:600}
:is(#giro,#giroF) .pz{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:4px 12px;padding:7px 0;border-top:1px solid var(--l)} :is(#giro,#giroF) .pz:first-child{border-top:0}
:is(#giro,#giroF) .pz>span{overflow-wrap:anywhere} :is(#giro,#giroF) .pz>span small{display:block;color:var(--m);font-size:14px}
:is(#giro,#giroF) .st{display:flex;align-items:center;gap:2px} :is(#giro,#giroF) .st button{width:48px;height:48px;border:1px solid var(--l);border-radius:12px;background:var(--b);font-size:24px;line-height:1;color:var(--a)} :is(#giro,#giroF) .st b{min-width:42px;text-align:center;font-size:20px;font-variant-numeric:tabular-nums}
#giro{flex:0 0 auto;position:relative;z-index:39;max-height:56vh;overflow-y:auto;padding:12px 14px 32px;background:var(--b);border-top:1px solid var(--l)} #giro.hidden{display:none} #giro>*{max-width:640px;margin-inline:auto}
#giro .hd{display:flex;align-items:flex-start;gap:10px} #giro .hd>div{flex:1;min-width:0} #giro h2{margin:0;font-size:22px;font-weight:700;line-height:1.15;color:var(--t);overflow-wrap:anywhere} #giro .hd p{margin:3px 0 0;color:var(--m);line-height:1.35} #giro .hd p b{color:var(--t);font-weight:650} #giro .hd .ri{color:var(--ro);font-weight:650}
#giro .hd button{flex:none;display:grid;place-items:center;width:48px;height:48px;border:1px solid var(--l);border-radius:12px;color:var(--a)}
#giro .az{display:flex;gap:8px;margin-top:10px} #giro .az .se{flex:1 1 0} #giro .az .go{flex:2 1 0;width:auto} #giro .gav{margin:10px 0 0;padding:9px 12px;border-radius:10px;background:var(--f);line-height:1.35} #giro .ls{margin-top:8px}
body.giro :is(#navBar,#ospBtn){display:none!important} body.giro.nav :is(.speedwrap,.fabs,#inst,#miniW){bottom:12px}
#giroF{position:fixed;inset:0;z-index:3500;display:flex;flex-direction:column;background:var(--f)}
#giroF header{display:flex;align-items:center;gap:6px;padding:calc(env(safe-area-inset-top) + 8px) 10px 8px} #giroF header button{display:grid;place-items:center;flex:none;width:48px;height:48px;color:var(--m)} #giroF header h2{flex:1;margin:0;font-size:20px;font-weight:700;line-height:1.2;color:var(--t)}
#giroF main{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:6px 16px 24px} #giroF main>*{max-width:640px;margin-inline:auto} #giroF footer{padding:10px 16px calc(env(safe-area-inset-bottom) + 12px);border-top:1px solid var(--l);background:var(--b)} #giroF footer>*{max-width:640px;margin-inline:auto}
#giroF p{margin:0 0 14px;color:var(--m);line-height:1.45} #giroF h3{margin:22px 0 8px;font-size:17px;font-weight:650;color:var(--t)}
#giroF .li{border:1px solid var(--l);border-radius:16px;background:var(--b);overflow:hidden} #giroF .li>*{width:100%;border-top:1px solid var(--l)} #giroF .li>:first-child{border-top:0}
#giroF .rg{display:flex;align-items:center;gap:12px;min-height:60px;padding:9px 14px;text-align:left} #giroF .rg>span{flex:1;min-width:0;overflow-wrap:anywhere;font-weight:600} #giroF .rg small{display:block;color:var(--m);font-size:14.5px;font-weight:400;line-height:1.35} #giroF .rg small.ri{color:var(--ro)} #giroF .rg>svg{flex:none;color:var(--m)} #giroF .rg time{flex:none;width:46px;font-variant-numeric:tabular-nums;color:var(--m)}
#giroF .rg.qui{box-shadow:inset 0 0 0 2px var(--a);border-radius:14px} #giroF .rg input[type=checkbox]{flex:none;width:24px;height:24px;accent-color:var(--a)} #giroF .rg.no>span{color:var(--m);font-weight:400}
#giroF .tm{display:grid;grid-template-columns:1fr 1fr;gap:10px} #giroF label.c{display:block;color:var(--m);font-size:14.5px} #giroF label.c :is(input,select){display:block;width:100%;min-height:48px;margin-top:5px;padding:0 12px;border:1px solid var(--l);border-radius:11px;background:var(--b);color:var(--t);font-size:17px}
#giroF .rs{display:grid;grid-template-columns:1fr 1fr;gap:1px;margin:0 auto 16px;border:1px solid var(--l);border-radius:16px;background:var(--l);overflow:hidden} #giroF .rs div{padding:10px 14px;background:var(--b);color:var(--m);font-size:14.5px} #giroF .rs b{display:block;color:var(--t);font-size:19px;font-weight:700;font-variant-numeric:tabular-nums} #giroF .rs b.ri{color:var(--ro)}
#giroF .pl{flex:none;align-self:flex-start;padding:3px 9px;border-radius:99px;border:1px solid var(--l);color:var(--m);font-size:13.5px;font-style:normal;font-weight:650} #giroF .pl.ok{border-color:transparent;background:var(--ok);color:var(--on)} #giroF .pl.ad{border-color:transparent;background:var(--a);color:var(--on)} #giroF .pl.no{border-color:var(--ro);color:var(--ro)}
#giroF .sg{display:grid;grid-template-columns:1fr 1fr;gap:8px} #giroF .sg button{min-height:48px;border:1px solid var(--l);border-radius:12px;background:var(--b);font-weight:600} #giroF .sg button[aria-pressed=true]{border-color:transparent;background:var(--a);color:var(--on)}
#giroF .g7{display:grid;grid-template-columns:repeat(7,1fr);gap:5px;margin-top:12px} #giroF .g7 button{min-height:48px;padding:0;border:1px solid var(--l);border-radius:11px;background:var(--b);font-size:15px;font-weight:600} #giroF .g7 button[aria-pressed=true]{border-color:transparent;background:var(--a);color:var(--on)} #giroF .gg label{min-height:48px}
#giroF .bx{padding:4px 14px;border:1px solid var(--l);border-radius:16px;background:var(--b)} #giroF .due{display:flex;gap:8px} #giroF .due>*{flex:1 1 0}
#giro .dd{min-height:44px;margin-top:4px;padding:6px 12px;border:1px solid var(--l);border-radius:10px;color:var(--m);font-size:15px;font-weight:600} #giro .dd[aria-pressed=true]{border-color:transparent;background:var(--ok);color:var(--on)}
#giroF .cl{margin-top:14px;padding:12px 14px 4px;border:1px solid var(--l);border-radius:16px;background:var(--b)} #giroF .cl>b{display:block;font-size:18px;font-weight:700;overflow-wrap:anywhere} #giroF .cl>p{margin:2px 0 6px;font-size:15px} #giroF .cl .ri{color:var(--ro)} #giroF .cl label.k{display:flex;align-items:center;gap:12px;min-height:48px;font-weight:600} #giroF .cl label.k input{flex:none;width:24px;height:24px;accent-color:var(--a)} #giroF .cl .pz input{width:96px;min-height:48px;padding:0 8px;border:1px solid var(--l);border-radius:11px;background:var(--f);color:var(--t);font-size:19px;font-weight:600;text-align:center} #giroF .cl label.c input{background:var(--f)} #giroF .cl .rr{display:flex;flex-wrap:wrap;gap:8px;padding:8px 0 12px} #giroF .cl .rr>*{flex:1 1 130px}
#giroF .fo{position:relative;display:grid;place-items:center;text-align:center} #giroF .fo input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer} #giroF .fo:focus-within{outline:2px solid var(--a)} #giroF img.dt{display:block;width:100%;border-radius:12px;background:#fff} #giroF textarea{display:block;width:100%;min-height:120px;margin-top:5px;padding:11px 12px;border:1px solid var(--l);border-radius:11px;background:var(--b);color:var(--t);font:inherit;line-height:1.4}
#giroF a.se{display:grid;place-items:center;text-decoration:none;text-align:center} #giroF .gg{display:grid;grid-template-columns:48px 1fr 48px;align-items:center;text-align:center;font-weight:650;margin-bottom:12px} #giroF .gg button{display:grid;place-items:center;height:48px;border:1px solid var(--l);border-radius:12px;background:var(--b);color:var(--a)}
#giroF dl{display:grid;grid-template-columns:1fr auto;gap:8px 14px;margin:16px 0 0} #giroF dt{color:var(--m)} #giroF dd{margin:0;font-weight:650;text-align:right;font-variant-numeric:tabular-nums}`;

  let S = store.get("ln_giro", null), box = null, foglio = null, sig = "", via = 0, wl = null, visto = false, avviso = "", aggiorna = null;   // aggiorna = ridisegna il foglio aperto (stato del giro)
  const salva = () => { store.set("ln_giro", S); segna(S); };
  const giorno = t => new Date(t || Date.now()).toLocaleDateString("sv-SE", { timeZone: "Europe/Rome" });
  const ora = t => new Date(t).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Rome" });
  const minuti = h => { const [a, b] = h.split(":").map(Number); return a * 60 + b; };
  const dataBella = g => new Date(g + "T12:00:00Z").toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
  const cli = T => T.c || [];   // clienti copiati nel turno: cambiare il file non tocca i turni fatti
  const cur = () => S && S.T[S.i];
  const chiuso = T => !!(T.fatta || T.saltata);
  // minuti rispetto al programma: + = tardi, calcolati nel giorno del turno (vale anche dopo mezzanotte)
  const scarto = (T, t) => { const g = Math.round((Date.parse(giorno(t)) - Date.parse(S.g)) / 864e5); return g * 1440 + minuti(ora(t)) - minuti(T.t); };
  // ritardo scusato: merce non pronta o evento non finito, dal problema fino al rientro alla base
  function scusate(L){ let on = false; return L.map(T => { if (T.base && on) on = false; const r = on; if (T.pr && T.pr.some(x => (PROB.find(p => p[0] === x.m) || [])[1] === "scusa")) on = true; return r; }); }
  const parlaScarto = m => m > 3 ? `${m} min di ritardo` : m < -3 ? `${-m} min in anticipo` : "in orario";
  const X = () => RG || S;   // turno che si sta disegnando: resoconto o quello aperto
  const vt = T => T.vc ? Object.values(T.vc).reduce((s, n) => s + n, 0) : T.vuoti || 0;   // vuoti ritirati, per cliente dalla 11.7
  const conta = (T, k, c, d) => { T[k] = T[k] || {}; T[k][c] = Math.max(0, (T[k][c] || 0) + d); };
  const idT = T => `${T.t}|${T.n}`.slice(0, 100);
  // quantità scritte dall'ufficio per oggi (`A` = { cliente: { voce: n } }, `V` = voci) meno quelle già lasciate in altre tappe dello stesso giro
  const attesa = (T, c, v) => { const a = X().A && X().A[c] && X().A[c][v]; return a == null ? null : a - X().T.reduce((s, o) => s + (o !== T && !o.saltata && o.q && o.q[c] && o.q[c][v] || 0), 0); };
  const dato = (T, c, v) => T.q && T.q[c] && T.q[c][v] != null ? T.q[c][v] : null;
  const manca = (T, c, v) => { const a = attesa(T, c, v), d = dato(T, c, v); return a == null || d == null ? 0 : a - d; };
  const num = n => Number(n).toLocaleString("it-IT", { maximumFractionDigits: 2 });
  const TEMP = { c: ["Caldo", n => n < 60, "sotto i 60°"], f: ["Freddo", n => n > 10, "sopra i 10°"] };   // limiti del DPR 327/1980, art. 31: da adattare al manuale HACCP dell'azienda
  const pb = T => cli(T).reduce((s, c) => s + ((T.pb && T.pb[c]) || 0), 0);
  const gpsOra = () => { const p = lastPos; return p && Date.now() - p.t < GPS_S * 1000 && !(p.acc > ACC) ? p : null; };
  const lontano = (T, p) => p && T.lat != null ? hav(p.lat, p.lng, T.lat, T.lng) : null;
  const mappaVista = () => { const v = document.getElementById("v-map"); return v && !v.classList.contains("hidden") && !document.body.classList.contains("gm") && !document.body.classList.contains("picking"); };

  function stile(){ if (document.getElementById("giroCss")) return; const s = document.createElement("style"); s.id = "giroCss"; s.textContent = CSS; document.head.appendChild(s); }
  async function sveglio(on){ try{ if (on && !wl && !document.hidden && navigator.wakeLock){ wl = await navigator.wakeLock.request("screen"); wl.addEventListener("release", () => { wl = null; }); } else if (!on && wl){ wl.release(); wl = null; } }catch(e){} }

  // ogni account ha il suo turno: cambiando persona quello dell'altra si mette da parte (`ln_giro_altri`) e torna quando rientra
  function mioTurno(){ const a = store.get("ln_smr", null), n = a && a.nome; if (!n || (S && (!S.u || S.u === n))) return; const L = store.get("ln_giro_altri", {}); if (!S && !L[n]) return;
    if (S) L[S.u] = S; S = L[n] || null; delete L[n]; store.set("ln_giro_altri", L); store.set("ln_giro", S); if (typeof NAV !== "undefined" && NAV && NAV.giro != null) stopNav(); via = 0; avviso = ""; sig = ""; batti.nav = 0; if (S) disegna(); else sveglio(false); vista(); }

  /* ---------- riquadro sotto la mappa ---------- */
  function monta(){ stile(); if (!box){ box = document.createElement("section"); box.id = "giro"; box.setAttribute("aria-label", "Giro in corso"); const d = document.getElementById("dock"); d.parentNode.insertBefore(box, d); } }
  function vista(){
    const on = !!S && mappaVista(); document.body.classList.toggle("giro", on); if (box) box.classList.toggle("hidden", !on);
    if (on !== visto){ visto = on; misura(); } }
  function misura(){ if (typeof map !== "undefined" && map) requestAnimationFrame(() => { try{ map.resize(); }catch(e){} }); }
  const passo = (c, k, n) => `<div class="st"><button data-m="${esc(k)}" data-c="${esc(c)}" data-d="-1" aria-label="Uno in meno, ${esc(c)}">−</button><b>${n == null ? "–" : n}</b><button data-m="${esc(k)}" data-c="${esc(c)}" data-d="1" aria-label="Uno in più, ${esc(c)}">+</button></div>`;
  function previsto(T){
    if (NAV && !NAV.arrived && NAV.arrAt && NAV.giro === S.i){ const m = scarto(T, NAV.arrAt); return `Arrivi alle <b>${ora(NAV.arrAt)}</b>${T.ind ? "" : `, <span class="${m > 3 ? "ri" : ""}">${parlaScarto(m)}</span>${T.max && m > minuti(T.max) - minuti(T.t) ? `, <span class="ri">oltre il limite</span>` : ""}`}`; }
    return T.lat == null ? "Posizione da definire: questa tappa non ha la navigazione" : gpsOra() ? "Calcolo l'arrivo…" : "GPS non pronto: puoi segnare l'arrivo a mano"; }
  function disegna(){
    if (!S) return; monta(); const T = cur(), C = T ? cli(T) : []; let h;
    const testa = (t, p) => `<div class="hd"><div><h2>${t}</h2>${p}</div><button data-a="lista" aria-label="Stato del giro">${ic(I.li)}</button></div>`;
    if (!T) h = testa("Giro finito", "<p>Controlla gli orari e chiudi il turno.</p>") + `<div class="az"><button class="go" data-a="fine">Chiudi il turno</button></div>`;
    else if (!T.arr) h = testa(esc(T.n), `<p>Prevista alle <b>${T.t}</b>${T.ind ? " (indicativa)" : T.max ? `, al massimo <b>${T.max}</b>` : ""} · tappa ${S.i + 1} di ${S.T.length}</p><p id="giP">${previsto(T)}</p>${T.nota ? `<p>${esc(T.nota)}</p>` : ""}`)
      + `<div class="az"><button class="se" data-a="prob">Problema</button>${C.length ? `<button class="se" data-a="avv">Avvisa</button>` : ""}<button class="se" data-a="arr">Sono arrivato</button></div>`;
    else { const m = scarto(T, T.arr);
      h = testa(esc(T.n), `<p>Arrivato alle <b>${ora(T.arr)}</b>${T.ind ? "" : ", " + parlaScarto(m)}</p>${T.nota ? `<p>${esc(T.nota)}</p>` : ""}`)
        + (C.length ? `<div class="ls">${C.map(c => `<div class="pz"><span>${esc(c)}<small>Polybox consegnati</small><button class="dd" data-ddt="${esc(c)}" aria-pressed="${!!(T.ddt && T.ddt[c])}">${T.ddt && T.ddt[c] ? "DDT firmato" : "Segna DDT firmato"}</button></span>${passo(c, "pb", T.pb && T.pb[c])}</div><div class="pz"><span>Vuoti ritirati${C.length > 1 ? `<small>${esc(c)}</small>` : ""}</span>${passo(c, "vc", T.vc && T.vc[c])}</div>`).join("")}</div><button class="se" data-a="scheda" style="width:100%;margin-top:6px">Foto del DDT, quantità e temperatura</button>` : "")
        + (avviso ? `<p class="gav" role="status">${avviso}</p>` : "")
        + `<div class="az"><button class="se" data-a="prob">Problema</button><button class="go" data-a="fatta">${C.length ? "Consegna fatta" : S.i === S.T.length - 1 ? "Finito" : "Riparti"}</button></div>`; }
    if (T && T.pr && T.pr.length) h += `<p class="gav">Segnato: ${T.pr.map(x => esc(x.m)).join(", ")}</p>`;
    const s2 = h.replace(/<p id="giP">.*?<\/p>/, ""); if (s2 !== sig){ sig = s2; const y = box.scrollTop; box.innerHTML = h; box.scrollTop = y; misura(); } else { const e = document.getElementById("giP"); if (e && T){ const t = previsto(T); if (e.innerHTML !== t) e.innerHTML = t; } }
    vista();
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("#giro button"); if (!b || !S) return; haptic(); const T = cur();
    if (b.dataset.ddt){ const c = b.dataset.ddt; firma(T, c); if (via) via = Date.now(); salva(); disegna(); const n = [...box.querySelectorAll("[data-ddt]")].find(x => x.dataset.ddt === c); if (n) n.focus({ preventScroll: true }); return; }
    if (b.dataset.m){ const d = Number(b.dataset.d), k = b.dataset.m; conta(T, k, b.dataset.c, d);
      const c = b.dataset.c, dd = b.dataset.d; avviso = ""; if (via) via = Date.now();   // mentre conti, i 20 secondi ripartono: non si chiude a metà
      salva(); disegna(); const n = [...box.querySelectorAll("[data-m]")].find(x => x.dataset.c === c && x.dataset.d === dd && x.dataset.m === k); if (n) n.focus({ preventScroll: true }); return; }
    ({ lista: () => riepilogo(), fine: () => fine(), prob: problema, avv: () => avvisa(S.i, chiudiF), scheda: () => tappa(S.i), arr: () => arrivo(false), fatta: () => fatta() })[b.dataset.a]();
  });

  /* ---------- tappe ---------- */
  function naviga(){
    const T = cur(); if (NAV) stopNav(); if (!T || T.arr || T.lat == null || typeof map === "undefined" || !map) return;
    startNav({ name: T.n, lat: T.lat, lng: T.lng }, { noRec: true }).catch(() => {}); if (NAV) NAV.giro = S.i;
  }
  function arrivo(gps){ const T = cur(); if (!T || T.arr) return; T.arr = Date.now(); T.gps = !!gps; T.no = false; via = 0; avviso = ""; salva(); if (NAV) stopNav(); if (gps) buzz([200, 100, 200]); disegna(); }
  function avanti(){ let i = S.T.findIndex((T, k) => k > S.i && !chiuso(T)); if (i < 0) i = S.T.findIndex(T => !chiuso(T)); S.i = i < 0 ? S.T.length : i; via = 0; avviso = ""; salva(); disegna(); naviga(); }
  function fatta(t){ const T = cur(); if (!T) return; T.fatta = t || Date.now(); avanti(); }
  function vai(i){ const T = S.T[i]; S.i = i; if (chiuso(T)){ T.fatta = T.saltata = null; } via = 0; avviso = ""; salva(); chiudiF(); disegna(); naviga(); }
  function batti(){   // ogni 2 secondi: arrivo e ripartenza col GPS
    mioTurno(); if (!S) return; if (NAV && !NAV.arrived && NAV.arrAt && NAV.giro === S.i && (!S.eta || S.eta.i !== S.i || Math.abs(NAV.arrAt - S.eta.t) > 180000)){ S.eta = { i: S.i, t: NAV.arrAt }; salva(); } vista(); if (aggiorna) aggiorna(); const T = cur(), p = gpsOra(); if (!T) return;
    const d = lontano(T, p);
    if (!T.arr){ if (T.no && d != null && d > VIA){ T.no = false; salva(); } if (d != null && d <= ARR && !T.no) return arrivo(true); if (!NAV && T.lat != null && !batti.nav && p && mappaVista()){ batti.nav = 1; naviga(); } }
    else if (d != null){
      if (d <= VIA) via = 0; else if (T.gps || d > VIA){ via = via || Date.now();
        // ripartito: la tappa si chiude da sola solo se non manca niente
        if (T.gps && Date.now() - via >= VIA_S * 1000){ const manca = cli(T).filter(c => !(T.pb && T.pb[c] != null)); if (!manca.length) return fatta(via); avviso = `Ti stai allontanando. Mancano i polybox di ${manca.map(esc).join(", ")}: segnali o tocca «Consegna fatta».`; } } }
    disegna();
  }

  /* ---------- fogli a tutto schermo ---------- */
  let QUI = null;   // pagina aperta, per tornarci dopo una ricarica; quelle che non la scrivono tengono quella da cui si arriva
  function apriF(titolo, indietro){ stile(); aggiorna = null; pagD = 0; if (!foglio){ foglio = document.createElement("div"); foglio.id = "giroF"; foglio.setAttribute("role", "dialog"); document.body.appendChild(foglio); } foglio.setAttribute("aria-label", titolo);
    foglio.innerHTML = `<header>${indietro ? `<button data-i aria-label="Indietro">${ic(I.su)}</button>` : ""}<h2 style="${indietro ? "" : "padding-left:8px"}">${titolo}</h2><button data-x aria-label="Chiudi">${ic(I.x)}</button></header><main></main><footer hidden></footer>`;
    foglio.querySelector("[data-x]").onclick = () => { haptic(); chiudiF(); }; if (indietro) foglio.querySelector("[data-i]").onclick = () => { haptic(); indietro(); }; return [foglio.querySelector("main"), foglio.querySelector("footer")]; }
  function chiudiF(){ nSc++; QUI = null; aggiorna = null; pagD = 0; if (foglio) foglio.remove(); foglio = null; }
  function piede(f, h){ f.hidden = false; f.innerHTML = h; }

  function apri(){   // da ClickBusiness → San Marco Ristorazione
    if (window.CV_PAGE || typeof map === "undefined"){ try{ sessionStorage.setItem("ln_giro_apri", "1"); }catch(e){} location.href = "./"; return; }   // servizi.html e le altre pagine non hanno la mappa
    mioTurno(); if (S) riepilogo(); else scegli(); }
  function allaMappa(){ chiudiF(); const smr = document.querySelector("#smr #smX"); if (smr) smr.click();   // la finestra di Ristorazione copre la mappa
     setMode("nautica"); disegna(); setTimeout(() => { misura(); if (cur() && !cur().arr && !NAV) naviga(); }, 250); }
  function carica(h){   // sceglie il file coi giri dal telefono
    const i = document.createElement("input"); i.type = "file"; i.accept = ".json,application/json"; i.onchange = async () => { let d = null; try{ d = JSON.parse(await i.files[0].text()); }catch(e){} if (!valido(d)) return toast("Questo non è un file di giri valido"); DT = d; store.set("ln_giro_dati", d); haptic(); toast("Giri caricati"); h(); }; i.click(); }
  // i giri stanno sul server (`smr_giri`): si leggono a ogni apertura, sul telefono resta la copia per quando manca la rete
  let nSc = 0;
  async function dalServer(){ const a = store.get("ln_smr", null); if (!a || !a.token) return false; let j = null; try{ j = await api("rpc/smr_giri", { method: "POST", ret: true, body: { p_token: a.token } }); }catch(e){ return false; }
    if (!j || !j.ok || !valido(j.d)) return false; const nuovo = JSON.stringify(j.d) !== JSON.stringify(DT); DT = j.d; store.set("ln_giro_dati", DT); return nuovo; }
  async function scegli(letto){
    QUI = { p: "scegli" };
    const n = ++nSc;
    if (letto !== true){ if (!DT){ const [m] = apriF("Giro di oggi"); m.innerHTML = "<p>Leggo i giri…</p>"; } const p = dalServer(), dopo = nuovo => { if (n === nSc && foglio && (DT ? nuovo : true) && !S) scegli(true); };
      if (!DT){ dopo(await p); return; } p.then(dopo); }
    if (!DT){ const [m, f] = apriF("Giro di oggi"); m.innerHTML = "<p>Non trovo i giri: controlla la connessione e riapri. Se hai il file dei giri puoi caricarlo a mano.</p>"; piede(f, `<button class="go">Carica il file dei giri</button>`); f.querySelector("button").onclick = () => carica(() => scegli(true)); return; }
    // «data» = giro di quel giorno (programma mandato); «sett» = giro normale, coi giorni della settimana in cui si fa
    const g0 = giorno(), [m] = apriF("Giro di oggi"), primi = delGiorno(g0, 1).filter(k => vede(DT.giri[k].sede) || mio(DT.giri[k])), miei = primi.filter(k => mio(DT.giri[k])), resto = primi.filter(k => !miei.includes(k)), sost = sostituiti(g0), altri = Object.keys(DT.giri).filter(k => !DT.giri[k].data && vede(DT.giri[k].sede) && !primi.includes(k) && !sost.includes(k)), H = store.get("ln_giri", []).filter(r => !r.u || r.u === (io() || {}).nome);
    const riga = k => { const g = DT.giri[k]; return `<button class="rg" data-g="${esc(k)}"><span>${esc(g.nome)}<small>${esc(g.barca)}${g.chi ? " · " + esc(g.chi) : ""}${laSede(g.sede)} · dalle ${g.tappe[0].t} alle ${g.tappe[g.tappe.length - 1].t}</small></span>${ic(I.go)}</button>`; };
    m.innerHTML = `<p>${dataBella(giorno()).replace(/^./, c => c.toUpperCase())}. Scegli il giro: la mappa ti porta da una tappa all'altra.</p>
      ${miei.length ? `<h3>Assegnati a te</h3><div class="li">${miei.map(riga).join("")}</div>` : `<p>${primi.length ? "Oggi non hai giri assegnati." : "Oggi non c'è nessun giro in programma."}</p>`}
      ${resto.length ? `<h3>Gli altri giri di oggi</h3><div class="li">${resto.map(riga).join("")}</div>` : ""}
      ${altri.length ? `<h3>Giri normali</h3><div class="li">${altri.map(riga).join("")}</div>` : ""}
      <p style="margin-top:14px">L'ufficio vede in diretta le tappe e gli orari, non la tua posizione.</p><button class="se" id="giC">Usa un file di giri</button>
      ${H.length ? `<h3>Turni fatti</h3><div class="li">${H.map((r, i) => `<button class="rg" data-h="${i}"><span>${dataBella(r.g)}<small>${esc(r.nome)} · ${ora(r.da)}-${ora(r.a)} · ${durata(r.a - r.da)}</small></span>${ic(I.go)}</button>`).join("")}</div>` : ""}`;
    m.querySelector("#giC").onclick = () => carica(() => scegli(true));
    m.querySelectorAll("[data-g]").forEach(b => b.onclick = () => { haptic(); prepara(b.dataset.g); }); m.querySelectorAll("[data-h]").forEach(b => b.onclick = () => { haptic(); nSc++; resoconto(H[b.dataset.h], () => scegli()); });
  }
  function prepara(k){
    nSc++;
    const g = DT.giri[k], altrui = g.chi && !mio(g), wd = new Date(giorno() + "T12:00:00Z").getUTCDay(), [m, f] = apriF(esc(g.nome), () => scegli());
    const L = g.tappe.map(x => { const o = { ...x, ...((x.giorni || {})[wd] || {}) }; return { t: o.t, n: o.n, nota: String(o.nota || ""), ind: !!o.ind, max: o.max, si: !o.no }; });
    m.innerHTML = `${altrui ? `<p>Questo giro è assegnato a ${esc(g.chi)}.</p>` : ""}<label class="c">Mezzo<select>${[...new Set([g.barca, ...DT.barche])].map(b => `<option${b === g.barca ? " selected" : ""}>${esc(b)}</option>`).join("")}</select></label><h3>Tappe di oggi</h3><p>Togli la spunta a quelle che oggi non fai.</p>
      <div class="li">${L.map((T, i) => `<label class="rg${T.si ? "" : " no"}"><input type="checkbox" data-t="${i}"${T.si ? " checked" : ""}><span>${esc(T.n)}${T.nota || T.max ? `<small>${[esc(T.nota), T.max && "Al massimo " + T.max].filter(Boolean).join(" · ")}</small>` : ""}</span><time>${T.t}</time></label>`).join("")}</div>`;
    m.querySelectorAll("[data-t]").forEach(c => c.onchange = () => { L[c.dataset.t].si = c.checked; c.closest(".rg").classList.toggle("no", !c.checked); });
    piede(f, `<button class="go">Inizia il turno</button>`);
    f.querySelector("button").onclick = () => { const T = L.filter(x => x.si).map(x => copia(x, g)); if (!T.length) return toast("Lascia almeno una tappa"); haptic();
      S = { id: nuovoId(), u: (io() || {}).nome || "", g: giorno(), k, nome: g.nome, b: m.querySelector("select").value, da: Date.now(), i: 0, T }; prendiInfo(); salva(); leggiInfo(); sig = ""; batti.nav = 1; sveglio(true); if (watchId === null){ try{ askCompass(); }catch(e){} startGps(); } allaMappa(); };
  }
  /* ---------- stato del giro (11.6): si apre da «Giro di oggi» a turno iniziato e dal tasto elenco del riquadro ---------- */
  const firma = (T, c) => { T.ddt = T.ddt || {}; if (T.ddt[c]) delete T.ddt[c]; else T.ddt[c] = Date.now(); };
  const firmati = T => cli(T).filter(c => T.ddt && T.ddt[c]).length;
  const senzaDdt = L => L.filter(T => T.fatta && !T.saltata).flatMap(T => cli(T).filter(c => !(T.ddt && T.ddt[c])));
  const oraMin = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; };
  const etich = T => T.saltata ? ["Saltata", "no"] : T.fatta ? [cli(T).length ? "Consegnata" : "Fatta", "ok"] : T.arr ? ["Sul posto", "ad"] : X().a ? ["Non fatta", "no"] : T === cur() ? ["In viaggio", "ad"] : ["Da fare", ""];
  // orari stimati delle tappe aperte, in minuti: il navigatore per quella in corso, per le altre programma + ritardo di adesso (mai prima del programma né di adesso)
  function stime(){
    const E = S.T.map(() => null); if (S.g !== giorno() || S.a) return { E, d: null };
    const ad = minuti(ora(Date.now())), c = cur(), u = S.T.filter(T => T.arr && !T.saltata && !T.ind).sort((a, b) => b.arr - a.arr)[0]; let d = u ? scarto(u, u.arr) : 0, noto = !!u;
    const nav = !c || c.arr ? null : ALT ? (S.eta && S.eta.i === S.i ? scarto(c, S.eta.t) : null) : NAV && !NAV.arrived && NAV.arrAt && NAV.giro === S.i ? scarto(c, NAV.arrAt) : null; if (nav != null && !c.ind){ d = nav; noto = true; }
    const pre = i => { const T = S.T[i], p = minuti(T.t); if (T.arr || chiuso(T)) return; if (i === S.i && nav != null){ E[i] = p + nav; return; } const e = Math.max(p + Math.max(0, d), ad); if (e - p > d && !T.ind){ d = e - p; if (i === S.i) noto = true; } E[i] = e; };
    for (let i = S.i; i < S.T.length; i++) pre(i); const fin = d; for (let i = 0; i < S.i && i < S.T.length; i++) pre(i);
    return { E, d: noto ? fin : null }; }
  function corpo(){
    const { E, d } = stime(), sc = scusate(S.T), n = S.T.filter(chiuso).length, K = S.T.filter(T => !T.saltata), nd = K.reduce((s, T) => s + cli(T).length, 0), ul = S.T.length - 1, U = S.T[ul] || {};
    return `<div class="rs"><div>Tappe chiuse<b>${n} di ${S.T.length}</b></div><div>Adesso<b class="${d > 3 ? "ri" : ""}">${S.a ? "Turno chiuso" : d == null ? "–" : parlaScarto(d)}</b></div><div>DDT firmati<b>${K.reduce((s, T) => s + firmati(T), 0)} di ${nd}</b></div><div>${S.a || U.arr ? "Fine giro" : "Fine stimata"}<b>${S.a ? ora(S.a) : U.arr ? ora(U.arr) : E[ul] == null ? "–" : oraMin(E[ul])}</b></div><div>Polybox consegnati<b>${S.T.reduce((s, T) => s + pb(T), 0)}</b></div><div>Vuoti ritirati<b>${S.T.reduce((s, T) => s + vt(T), 0)}</b></div></div>
      <div class="li">${S.T.map((T, i) => { const [e, k] = etich(T), x = E[i] == null ? null : E[i] - minuti(T.t), tardi = x != null && T.max && E[i] > minuti(T.max);
        return `<button class="rg${i === S.i && !S.a ? " qui" : ""}" data-t="${i}"><time>${T.t}</time><span>${esc(T.n)}${E[i] == null ? "" : `<small class="${!T.ind && (x > 3 || tardi) ? "ri" : ""}">Stimata ${oraMin(E[i])}${tardi ? `, oltre il limite delle ${T.max}` : ""}</small>`}${stato(T, sc[i])}</span><em class="pl ${k}">${e}</em></button>`; }).join("")}</div>`; }
  // ridisegna solo se cambia qualcosa, senza perdere il punto in cui si era
  function pittore(m, html){ let old = ""; return () => { const h = html(); if (h === old) return; const a = document.activeElement, t = a && m.contains(a) ? a.dataset.t : null, y = m.scrollTop; old = h; m.innerHTML = h; m.scrollTop = y; if (t != null){ const q = m.querySelector(`[data-t="${t}"]`); if (q) q.focus({ preventScroll: true }); } }; }
  function riepilogo(){
    nSc++; QUI = { p: "riepilogo" }; leggiInfo(); const [m, f] = apriF("Giro di oggi");
    const fa = pittore(m, () => `<p>${S.g === giorno() ? "" : `<b>Turno di ${dataBella(S.g)}, mai chiuso.</b> `}${esc(S.nome)} con ${esc(S.b)}, iniziato alle ${ora(S.da)}. L'ora a sinistra è quella prevista: tocca una tappa per vederla o correggerla.</p>${corpo()}
      ${tolte().length ? `<button class="se" id="giAg" style="width:100%;margin-top:12px">Aggiungi una tappa</button>` : ""}<p style="margin-top:14px" role="status">${parlaInvio()}</p>`);
    fa(); m.onclick = e => { const b = e.target.closest("button"); if (!b) return; haptic(); if (b.id === "giAg") aggiungi(); else tappa(Number(b.dataset.t)); };
    piede(f, `<div class="due"><button class="se">Chiudi il turno</button><button class="go">Vai alla mappa</button></div>`);
    f.querySelector(".se").onclick = () => { haptic(); fine(riepilogo); }; f.querySelector(".go").onclick = () => { haptic(); allaMappa(); };
    aggiorna = fa; }
  // tappe del programma tolte all'inizio (o a richiesta): si possono rimettere a turno iniziato
  function tolte(){ const g = DT && DT.giri[S.k]; return g ? g.tappe.filter(x => !S.T.some(T => T.t === x.t && T.n === x.n)) : []; }
  function aggiungi(){
    const L = tolte(), wd = new Date(S.g + "T12:00:00Z").getUTCDay(), [m] = apriF("Aggiungi una tappa", riepilogo);
    m.innerHTML = `<div class="li">${L.map((x, i) => `<button class="rg" data-n="${i}"><time>${x.t}</time><span>${esc(x.n)}${x.nota ? `<small>${esc(x.nota)}</small>` : ""}</span></button>`).join("")}</div>`;
    m.querySelectorAll("[data-n]").forEach(b => b.onclick = () => { haptic(); const y = L[b.dataset.n], T = copia({ ...y, ...((y.giorni || {})[wd] || {}) }, DT.giri[S.k]), c = cur(); let i = S.T.findIndex(o => minuti(o.t) > minuti(T.t)); if (i < 0) i = S.T.length;
      S.T.splice(i, 0, T); S.i = c ? S.T.indexOf(c) : i; if (NAV && c) NAV.giro = S.i; salva(); sig = ""; disegna(); if (!c) naviga(); riepilogo(); }); }
  const copia = (x, g) => ({ t: x.t, n: x.n, nota: String(x.nota || ""), ind: !!x.ind, max: x.max, base: x.n === DT.base || !!(g && window.SMR && x.n === SMR.nomeSede(g.sede)), c: PL(x.n).clienti, lat: PL(x.n).lat, lng: PL(x.n).lng });
  // scheda di una tappa: tutto si corregge e si salva subito
  function metti(i, k){
    const T = S.T[i], c = cur(), ora0 = Date.now();
    if (k === "da"){ T.arr = T.fatta = T.saltata = null; T.gps = false; T.no = true; if (!c) S.i = i; if (S.i === i) naviga(); }
    else if (k === "posto"){ T.arr = T.arr || ora0; T.fatta = T.saltata = null; S.i = i; via = 0; avviso = ""; if (NAV) stopNav(); }
    else { if (k === "fatta"){ T.arr = T.arr || ora0; T.fatta = T.fatta || ora0; T.saltata = null; } else { T.saltata = ora0; T.fatta = null; } if (T === c) avanti(); }
    salva(); disegna(); }
  function tappa(i){
    QUI = { p: "tappa", i };
    const T = S.T[i], C = cli(T), [m, f] = apriF(esc(T.n), riepilogo);
    const fa = () => { const k = T.saltata ? "salta" : T.fatta ? "fatta" : T.arr ? "posto" : "da", y = m.scrollTop;
      m.innerHTML = `<p>Prevista alle ${T.t}${T.ind ? " (indicativa)" : ""}${T.max ? `, al massimo ${T.max}` : ""}.${T.nota ? ` ${esc(T.nota)}.` : ""}</p>
        <div class="sg" role="group" aria-label="Stato">${[["da", "Da fare"], ["posto", "Sul posto"], ["fatta", C.length ? "Consegnata" : "Fatta"], ["salta", "Saltata"]].map(([v, n]) => `<button data-s="${v}" aria-pressed="${v === k}">${n}</button>`).join("")}</div>
        ${T.arr ? `<div class="tm" style="margin-top:16px"><label class="c">Arrivo<input type="time" id="giA" value="${ora(T.arr)}"></label>${T.fatta ? `<label class="c">${C.length ? "Consegna" : "Ripartenza"}<input type="time" id="giB" value="${ora(T.fatta)}"></label>` : ""}</div>` : ""}
        ${C.map((c, j) => blocco(T, c, j)).join("")}
        <h3>Problemi</h3><div class="li">${PROB.map(([n], j) => `<label class="rg"><input type="checkbox" data-p="${j}"${(T.pr || []).some(x => x.m === n) ? " checked" : ""}><span>${n}</span></label>`).join("")}</div>
        <label class="c" style="margin-top:20px">Nota<input id="giN" maxlength="200" value="${esc(T.nt || "")}"></label>`; m.scrollTop = y; miniature(T, m);
      f.hidden = k !== "da"; };
    fa(); piede(f, `<button class="go">Naviga verso questa tappa</button>`); f.hidden = !!(T.arr || chiuso(T)); f.querySelector("button").onclick = () => { haptic(); if (S.i !== i && NAV) stopNav(); S.i = i; via = 0; avviso = ""; salva(); allaMappa(); };
    const rifa = q => { salva(); disegna(); fa(); const e = q && m.querySelector(q); if (e) e.focus({ preventScroll: true }); };
    m.onclick = e => { const b = e.target.closest("button"); if (!b) return; haptic(); if (b.dataset.s){ metti(i, b.dataset.s); return rifa(`[data-s="${b.dataset.s}"]`); }
      const j = b.dataset.j, c = C[j];
      if (b.dataset.tutto){ T.q = T.q || {}; T.q[c] = T.q[c] || {}; S.V.forEach(v => { const x = attesa(T, c, v.id); if (x != null) T.q[c][v.id] = Math.max(0, x); }); return rifa(`[data-tutto][data-j="${j}"]`); }
      if (b.dataset.avv) return avvisa(i, () => tappa(i)); if (b.dataset.vedi) return vediFoto(T, c, () => tappa(i));
      if (!b.dataset.m) return; conta(T, b.dataset.m, b.dataset.c, Number(b.dataset.d));
      const n = [...m.querySelectorAll("[data-m]")].indexOf(b); rifa(); m.querySelectorAll("[data-m]")[n].focus({ preventScroll: true }); };
    // numeri e nomi si salvano mentre si scrivono, senza ridisegnare: la tastiera resta aperta
    m.oninput = e => { const x = e.target, c = C[x.dataset.j]; if (x.dataset.r){ T.ri = T.ri || {}; T.ri[c] = x.value.trim().slice(0, 60); return salva(); }
      const q = x.dataset.q, t = x.dataset.g; if (!q && !t) return; const z = x.value.trim().replace(",", "."), ok = z === "" || (t ? /^-?\d{1,3}(\.\d?)?$/ : /^\d{1,6}(\.\d{0,2})?$/).test(z); x.style.borderColor = ok ? "" : "var(--ro)"; if (!ok) return;
      const n = z === "" ? null : Number(z), K = q ? "q" : "tc"; T[K] = T[K] || {}; T[K][c] = T[K][c] || {}; if (n == null) delete T[K][c][q || t]; else T[K][c][q || t] = n; salva();
      const h = m.querySelector(`[data-h="${x.dataset.j}${q || t}"]`); if (h) h.outerHTML = q ? spiegaQ(T, c, x.dataset.j, q) : spiegaT(T, c, x.dataset.j, t); };
    m.onchange = async e => { const x = e.target; if (x.dataset.foto){ const c = C[x.dataset.foto], im = x.files[0] && await comprimi(x.files[0]).catch(() => null); if (!im) return toast("Non riesco a leggere la foto"); if (!(await dbMetti({ k: chiaveF(S.id, T, c), turno: S.id, tappa: idT(T), c, foto: im, u: S.u, at: Date.now() }))) return toast("Il telefono non riesce a salvare la foto"); T.ft = T.ft || {}; T.ft[c] = Date.now(); if (!(T.ddt && T.ddt[c])) firma(T, c); haptic(); return foglio && m.isConnected ? rifa() : salva(); }
      if (x.dataset.f){ firma(T, C[x.dataset.f]); return rifa(`[data-f="${x.dataset.f}"]`); }
      if (x.dataset.p){ const n = PROB[x.dataset.p][0]; T.pr = (T.pr || []).filter(q => q.m !== n); if (x.checked) T.pr.push({ m: n, at: Date.now() }); return rifa(`[data-p="${x.dataset.p}"]`); }
      if (x.id === "giN"){ T.nt = x.value.trim(); salva(); return; }
      if (x.value && (x.id === "giA" || x.id === "giB")){ const a = x.id === "giA" ? conOra(T.arr, x.value) : T.arr, b = x.id === "giB" ? conOra(T.fatta, x.value) : T.fatta; if (b && Math.floor(b / 60000) < Math.floor(a / 60000)) toast("La consegna non può venire prima dell'arrivo"); else { T.arr = a; T.fatta = b; } rifa("#" + x.id); } }; }
  const spiegaQ = (T, c, j, v) => { const a = attesa(T, c, v), x = manca(T, c, v); return `<small data-h="${j}${v}" class="${x > 0 ? "ri" : ""}">${a == null ? "Quantità non scritta dall'ufficio" : x > 0 ? `Mancano ${num(x)} su ${num(a)}` : x < 0 ? `${num(-x)} in più dei ${num(a)} previsti` : `Da consegnare ${num(a)}`}</small>`; };
  const spiegaT = (T, c, j, k) => { const n = T.tc && T.tc[c] && T.tc[c][k], no = n != null && TEMP[k][1](n); return `<small data-h="${j}${k}" class="${no ? "ri" : ""}">${no ? TEMP[k][2] : "Alla consegna, °C"}</small>`; };
  // un cliente nella scheda della tappa: quantità, polybox, temperatura, DDT
  function blocco(T, c, j){
    const V = X().V || [], K = contatto(c), nota = X().N && X().N[c], v2 = n => n == null ? "" : String(n).replace(".", ","), dq = V.some(v => attesa(T, c, v.id) != null);
    return `<div class="cl"><b>${esc(c)}</b>${K && (K.ref || K.tel) ? `<p>${[esc(K.ref || ""), esc(K.tel || "")].filter(Boolean).join(" · ")}</p>` : ""}${nota ? `<p>Nota dell'ufficio: ${esc(nota)}</p>` : ""}
      ${V.map(v => `<div class="pz"><span>${esc(v.n)}${spiegaQ(T, c, j, v.id)}</span><input data-j="${j}" data-q="${v.id}" inputmode="decimal" autocomplete="off" maxlength="9" aria-label="${esc(v.n)} consegnati, ${esc(c)}" value="${v2(dato(T, c, v.id))}" placeholder="–"></div>`).join("")}
      <div class="pz"><span>Polybox consegnati</span>${passo(c, "pb", T.pb && T.pb[c])}</div><div class="pz"><span>Vuoti ritirati</span>${passo(c, "vc", T.vc && T.vc[c])}</div>
      ${Object.keys(TEMP).map(k => `<div class="pz"><span>${TEMP[k][0]}${spiegaT(T, c, j, k)}</span><input data-j="${j}" data-g="${k}" inputmode="decimal" autocomplete="off" maxlength="5" aria-label="Temperatura ${TEMP[k][0].toLowerCase()}, ${esc(c)}" value="${v2(T.tc && T.tc[c] ? T.tc[c][k] : null)}" placeholder="–"></div>`).join("")}
      <label class="k"><input type="checkbox" data-f="${j}"${T.ddt && T.ddt[c] ? " checked" : ""}>DDT firmato${T.ddt && T.ddt[c] ? ` alle ${ora(T.ddt[c])}` : ""}</label>
      <label class="c">Ritirato da<input data-j="${j}" data-r="1" maxlength="60" autocomplete="off" value="${esc(T.ri && T.ri[c] || "")}"></label>
      ${T.ft && T.ft[c] ? `<button data-vedi="1" data-j="${j}" style="width:100%;padding:10px 0 0" aria-label="Apri la foto del DDT"><img class="dt" data-fi="${j}" alt="Foto del DDT" style="max-height:150px;object-fit:cover"></button>` : ""}
      <div class="rr"><label class="se fo">${T.ft && T.ft[c] ? "Rifai la foto" : "Fotografa il DDT"}<input type="file" accept="image/*" capture="environment" data-foto="${j}"></label>${dq ? `<button class="se" data-tutto="1" data-j="${j}">Tutto consegnato</button>` : ""}${T.arr || chiuso(T) ? "" : `<button class="se" data-avv="1" data-j="${j}">Avvisa del ritardo</button>`}</div></div>`; }

  /* ---------- avviso al cliente: si prepara il messaggio, lo manda chi guida ---------- */
  function avvisa(i, indietro){
    const T = S.T[i], e = stime().E[i], [m] = apriF("Avvisa " + esc(T.n), indietro), L = cli(T).map(c => ({ c, k: contatto(c) || {} }));
    m.innerHTML = `<label class="c">Messaggio<textarea id="giM" maxlength="500"></textarea></label>${L.map(({ c, k }, j) => { const t = String(k.tel || "").replace(/[^\d+]/g, "");
      return `<div class="cl"><b>${esc(c)}</b>${t ? `<p>${[esc(k.ref || ""), esc(k.tel)].filter(Boolean).join(" · ")}</p><div class="rr"><a class="se" href="tel:${t}">Chiama</a><a class="se" data-w="${t}" data-j="${j}" target="_blank" rel="noopener">WhatsApp</a><a class="se" data-s="${t}" data-j="${j}">SMS</a></div>` : `<p>Manca il numero: lo scrive l'ufficio in «Clienti e contatti».</p>`}</div>`; }).join("")}<p style="margin-top:14px">Il messaggio si apre già scritto: lo mandi tu.</p>`;
    const M = m.querySelector("#giM"); M.value = `Buongiorno, la consegna di San Marco Ristorazione prevista alle ${T.t}${e != null && e > minuti(T.t) + 3 ? ` arriverà verso le ${oraMin(e)}. Ci scusiamo per il ritardo.` : " è in arrivo."}`;
    // WhatsApp vuole il prefisso internazionale: senza + si intende un numero italiano
    const lega = () => { const t = encodeURIComponent(M.value); m.querySelectorAll("[data-w]").forEach(a => { const n = a.dataset.w; a.href = `https://wa.me/${n[0] === "+" ? n.slice(1) : n.startsWith("00") ? n.slice(2) : "39" + n}?text=${t}`; }); m.querySelectorAll("[data-s]").forEach(a => a.href = `sms:${a.dataset.s}?&body=${t}`); };
    lega(); M.oninput = lega; m.onclick = e => { const a = e.target.closest("a"); if (!a) return; haptic(); const j = [...m.querySelectorAll(".cl")].indexOf(a.closest(".cl")); T.av = T.av || {}; T.av[L[j].c] = Date.now(); salva(); };
  }

  /* ---------- foto dei DDT: restano sul telefono finché non sono arrivate all'ufficio ---------- */
  let DB = null, nFoto = 0; const chiaveF = (id, T, c) => `${id}§${idT(T)}§${c}`;
  const apriDb = () => DB || (DB = new Promise((ok, no) => { const q = indexedDB.open("cv-giro", 1); q.onupgradeneeded = () => q.result.createObjectStore("foto", { keyPath: "k" }); q.onsuccess = () => ok(q.result); q.onerror = () => { DB = null; no(q.error); }; }));
  const conDb = async (modo, f) => { try{ const d = await apriDb(); return await new Promise((ok, no) => { const t = d.transaction("foto", modo), q = f(t.objectStore("foto")); t.oncomplete = () => ok(q.result === undefined ? true : q.result); t.onerror = t.onabort = () => no(t.error); }); }catch(e){ return null; } };
  const dbMetti = r => conDb("readwrite", o => o.put(r)), dbTutte = async () => { const L = await conDb("readonly", o => o.getAll()); return Array.isArray(L) ? L : []; };
  async function dbPrendi(k){ const x = await conDb("readonly", o => o.get(k)); return x && x.foto ? x : null; }
  async function comprimi(file){
    const u = URL.createObjectURL(file); try{ const im = new Image(); im.src = u; await im.decode(); let k = Math.min(1, 1500 / Math.max(im.naturalWidth, im.naturalHeight)), q = .72;
      for (let g = 0; g < 8; g++){ const c = document.createElement("canvas"); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); const d = c.toDataURL("image/jpeg", q); if (d.length < 420000) return d; if (q > .5) q -= .12; else k *= .8; }
      return null; }finally{ URL.revokeObjectURL(u); } }
  const fotoOk = f => /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(f || "") ? f : null;
  async function prendiFoto(id, T, c){ const x = await dbPrendi(chiaveF(id, T, c)); if (x) return x.foto; const a = io(); if (!a) return null; try{ const j = await api("rpc/smr_ddt_foto", { method: "POST", ret: true, body: { p_token: a.token, p_turno: id, p_tappa: idT(T), p_cliente: c } }); return j && j.ok ? fotoOk(j.foto) : null; }catch(e){ return null; } }
  function miniature(T, m){ m.querySelectorAll("[data-fi]").forEach(async im => { const x = await dbPrendi(chiaveF(S.id, T, cli(T)[im.dataset.fi])); if (x) im.src = x.foto; }); }
  async function vediFoto(T, c, indietro, id){ const [m] = apriF("DDT di " + esc(c), indietro); m.innerHTML = "<p>Apro la foto…</p>"; const f = await prendiFoto(id || S.id, T, c); if (!m.isConnected) return; if (!f){ m.innerHTML = "<p>Non riesco ad aprire la foto: controlla la connessione.</p>"; return; } m.innerHTML = `<img class="dt" alt="Foto del DDT">`; m.firstChild.src = f; }

  /* ---------- dati del giorno e invio all'ufficio ---------- */
  const io = () => store.get("ln_smr", null), nuovoId = () => crypto.randomUUID ? crypto.randomUUID() : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));
  let INFO = store.get("ln_giro_info", null), infoT = 0;
  const contatto = c => INFO && INFO.clienti.find(x => String(x.g).toLowerCase() === c.toLowerCase());
  function prendiInfo(){   // copia nel turno le quantità di quel giorno: le vede anche l'ufficio e restano nel resoconto
    if (!S || !INFO || INFO.giorno !== S.g) return false; const A = {}, N = {}; S.T.flatMap(cli).forEach(c => { const k = contatto(c); if (!k) return; INFO.q.filter(r => r.c === k.id).forEach(r => { (A[c] = A[c] || {})[r.v] = Number(r.q); }); const n = INFO.note.find(r => r.c === k.id); if (n) N[c] = n.t; });
    const V = INFO.voci.map(v => ({ id: v.id, n: v.n })), nuovo = JSON.stringify([V, A, N]) !== JSON.stringify([S.V, S.A, S.N]); S.V = V; S.A = A; S.N = N; return nuovo; }
  async function leggiInfo(){ const a = io(); if (!a || Date.now() - infoT < 20000) return; infoT = Date.now(); let j = null; try{ j = await api("rpc/smr_giro_info", { method: "POST", ret: true, body: { p_token: a.token, p_giorno: S ? S.g : giorno() } }); }catch(e){ return; } if (!j || !j.ok) return; INFO = j; store.set("ln_giro_info", j); if (prendiInfo()) salva(); if (S && aggiorna) aggiorna(); }
  let CO = store.get("ln_giro_coda", {}), tIn = 0, inv = false, rete = true, quando = 0, rifiuto = "";
  function segna(r){ if (!r || !r.id) return; const u = r.u || (io() || {}).nome; if (!u) return; r.u = u; CO[r.id] = { n: Math.max(Date.now(), (CO[r.id] ? CO[r.id].n : 0) + 1), u }; store.set("ln_giro_coda", CO); clearTimeout(tIn); tIn = setTimeout(invia, 1500); }
  const pulito = r => { const { id, u, g, T, ...o } = r; return { ...o, T: T.map(({ lat, lng, no, gps, ...x }) => x) }; };
  async function invia(){
    const a = io(); clearTimeout(tIn); if (inv || !a || !a.token) return; mioTurno(); inv = true;
    const chiama = (f, b) => api("rpc/" + f, { method: "POST", ret: true, body: { p_token: a.token, ...b } });
    try{ rifiuto = "";
      for (const [id, x] of Object.entries(CO)){ if (x.u !== a.nome) continue; const r = S && S.id === id ? S : store.get("ln_giri", []).find(o => o.id === id); if (!r){ delete CO[id]; continue; }
        const n = x.n, j = await chiama("smr_turno_salva", { p_id: id, p_g: r.g, p_d: pulito(r), p_chiuso: r !== S, p_n: n }); rete = true;
        if (j && j.ok){ quando = Date.now(); if (CO[id] && CO[id].n === n) delete CO[id]; } else rifiuto = j && j.errore === "non_autorizzato" ? "Il tuo account non può più inviare i giri: chiedi a un amministratore." : "L'ufficio non ha accettato questo turno: segnalalo a un amministratore."; }
      store.set("ln_giro_coda", CO);
      const F = await dbTutte(), da = F.filter(f => !f.ok && f.u === a.nome); nFoto = da.length;
      for (const f of da){ if (CO[f.turno]) continue; const j = await chiama("smr_ddt_salva", { p_turno: f.turno, p_tappa: f.tappa, p_cliente: f.c, p_foto: f.foto }); if (j && j.ok){ const y = await dbPrendi(f.k); if (y && y.at === f.at) await dbMetti({ ...f, ok: 1 }); nFoto--; } }
      for (const f of F) if (f.ok && Date.now() - f.at > 10 * 864e5) await conDb("readwrite", o => o.delete(f.k));
    }catch(e){ rete = false; } inv = false; if (S && aggiorna) aggiorna(); if (!rifiuto && rete && Object.values(CO).some(x => x.u === a.nome)){ clearTimeout(tIn); tIn = setTimeout(invia, 3000); } }
  function parlaInvio(){ const a = io(); if (!a) return "Entra in San Marco Ristorazione per inviare il giro all'ufficio."; if (S && S.u && S.u !== a.nome) return `Questo turno è di ${esc(S.u)}: si invia solo da quell'account.`;
    const n = Object.values(CO).filter(x => x.u === a.nome).length, fo = nFoto ? ` ${nFoto === 1 ? "Una foto" : nFoto + " foto"} da inviare.` : ""; if (rifiuto) return rifiuto; if ((n || nFoto) && !rete) return `Senza rete: parte da solo appena torna.${fo}`; if (n) return "Invio all'ufficio…"; return quando ? `L'ufficio vede il giro aggiornato alle ${ora(quando)}.${fo}` : `L'ufficio vede il giro in diretta.${fo}`; }

  /* ---------- vista dell'ufficio: i giri di tutti ---------- */
  let ALT = false, pagD = 0, DI = null;
  const conS = (r, f) => { const o = S, a = ALT; S = r; ALT = true; try{ return f(); }finally{ S = o; ALT = a; } };
  // quello che arriva dagli altri telefoni si ripulisce prima di disegnarlo
  function sano(x){ const d = x.d || {}, H = v => /^\d\d:\d\d$/.test(v) ? v : "", ts = v => Number(v) > 1e12 && Number(v) < 1e13 ? Number(v) : null, tx = (v, n) => typeof v === "string" ? v.slice(0, n || 300) : "", og = (o, f) => { const r = {}; if (o && typeof o === "object") Object.entries(o).slice(0, 40).forEach(([k, v]) => { const y = f(v); if (y != null && y !== "") r[k] = y; }); return r; }, nu = v => typeof v === "number" && isFinite(v) ? v : null;
    const T = (Array.isArray(d.T) ? d.T : []).slice(0, 80).map(t => ({ t: H(t.t) || "00:00", n: tx(t.n, 80), nota: tx(t.nota), ind: !!t.ind, max: H(t.max), base: !!t.base, c: (Array.isArray(t.c) ? t.c : []).map(c => tx(c, 80)).filter(Boolean), arr: ts(t.arr), fatta: ts(t.fatta), saltata: ts(t.saltata), pb: og(t.pb, nu), vc: t.vc ? og(t.vc, nu) : { "": nu(t.vuoti) || 0 }, q: og(t.q, o => og(o, nu)), tc: og(t.tc, o => og(o, nu)), ddt: og(t.ddt, ts), ri: og(t.ri, v => tx(v, 60)), ft: og(t.ft, ts), av: og(t.av, ts), pr: (Array.isArray(t.pr) ? t.pr : []).map(p => ({ m: tx(p && p.m, 60) })), nt: tx(t.nt) }));
    return { id: x.id, sede: x.s, chi: tx(x.chi, 60), at: Date.parse(x.at) || Date.now(), g: DI.g, nome: tx(d.nome, 80), k: tx(d.k, 80), b: tx(d.b, 80), da: ts(d.da) || Date.now(), a: x.chiuso ? ts(d.a) || Date.parse(x.at) : null, i: Number(d.i) >= 0 && !x.chiuso ? Number(d.i) : T.length, eta: d.eta && ts(d.eta.t) ? { i: Number(d.eta.i), t: ts(d.eta.t) } : null, V: (Array.isArray(d.V) ? d.V : []).map(v => ({ id: Number(v.id), n: tx(v.n, 40) })), A: og(d.A, o => og(o, nu)), N: og(d.N, v => tx(v)), T }; }
  async function leggiDi(tutto){
    const a = io(), D = DI; if (!a) return; if (tutto) D.ora = null; let j = null; try{ j = await api("rpc/smr_turni_lista", { method: "POST", ret: true, body: { p_token: a.token, p_g: D.g, p_dopo: D.ora } }); }catch(e){}
    if (DI !== D) return; if (!j || !j.ok){ D.err = j && j.errore === "non_autorizzato" ? "Il tuo account non può vedere i giri." : "Senza connessione: vedi l'ultimo aggiornamento."; D.letto = true; return; }
    D.err = ""; D.letto = true; D.ora = j.ora; j.turni.forEach(x => D.T.set(x.id, sano(x))); [...D.T.keys()].forEach(k => { if (!j.ids.includes(k)) D.T.delete(k); }); D.foto = new Set(j.foto.map(f => f.join("§"))); }
  const piuG = (g, n) => { const d = new Date(g + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  // giri di un giorno: quelli con la data; i normali solo fuori dal periodo programmato e se quel giorno non sono sostituiti o annullati («da»)
  // sede guardata adesso (`SMR.sede()`, null = tutte); un giro senza sede si vede solo guardandole tutte
  const vede = s => { const k = window.SMR ? SMR.sede() : null; return k == null || s === k; }, piuSedi = () => !!window.SMR && SMR.SEDI().length > 1 && SMR.sede() == null, laSede = s => piuSedi() ? " · " + esc(SMR.nomeSede(s)) : "", barraS = () => window.SMR ? SMR.barraSede() : "";
  const sostituiti = g => Object.values(DT.giri).filter(x => x.data === g && x.da).map(x => x.da);
  function delGiorno(g, tutte){ if (!DT) return []; const wd = new Date(g + "T12:00:00Z").getUTCDay(), R = DT.periodo, no = sostituiti(g), pieno = R && g >= R.da && g <= R.a;
    return Object.keys(DT.giri).filter(k => { const x = DT.giri[k]; if (!tutte && !vede(x.sede)) return false; return x.data ? x.data === g && !x.annullato : !pieno && (x.sett || []).includes(wd) && !no.includes(k); }).sort((a, b) => DT.giri[a].tappe[0].t.localeCompare(DT.giri[b].tappe[0].t)); }
  // «chi» del programma e nome della persona: uguali, oppure «chi» è solo il nome di battesimo
  const stesso = (chi, n) => { const a = String(chi || "").trim().toLowerCase(), b = String(n || "").trim().toLowerCase(); return !!a && (a === b || b.split(" ")[0] === a); }, mio = g => stesso(g.chi, (io() || {}).persona);
  function diretta(g){
    nSc++; if (typeof g !== "string") g = giorno(); QUI = { p: "diretta", g }; if (!DI || DI.g !== g) DI = { g, T: new Map(), foto: new Set(), ora: null, letto: false, err: "" }; const [m] = apriF("Giri in diretta"), io_ = pagD = Date.now() + Math.random();
    const fa = pittore(m, () => { const tutti = [...DI.T.values()], L = tutti.filter(r => vede(r.sede)).sort((a, b) => a.da - b.da), vis = tutti.map(r => r.k), non = delGiorno(g).filter(k => !vis.includes(k) && !vis.includes(DT.giri[k].da));
      return `${barraS()}<div class="gg"><button data-g="-1" aria-label="Giorno prima">${ic(I.su)}</button><span>${g === giorno() ? "Oggi, " : ""}${dataBella(g)}</span><button data-g="1" aria-label="Giorno dopo">${ic(I.go)}</button></div>${DI.err ? `<p role="status">${DI.err}</p>` : ""}
        ${L.length ? `<div class="li">${L.map(r => conS(r, () => { const { E, d } = stime(), c = cur(), n = S.T.filter(chiuso).length, sd = senzaDdt(S.T).length, prob = S.T.filter(t => t.pr.length).length;
          return `<button class="rg" data-t="${esc(r.id)}"><span>${esc(r.chi)}, ${esc(r.nome)}<small>${esc(r.b)}${laSede(r.sede)} · ${n} di ${S.T.length} tappe</small>${r.a ? "" : c ? `<small class="${d > 3 ? "ri" : ""}">${c.arr ? `A ${esc(c.n)} dalle ${ora(c.arr)}` : `Verso ${esc(c.n)}${E[S.i] == null ? "" : `, arrivo ${oraMin(E[S.i])}`}`}${d > 3 ? `, ${parlaScarto(d)}` : ""}</small>` : ""}${sd ? `<small class="ri">${sd === 1 ? "Un DDT non segnato" : sd + " DDT non segnati"}</small>` : ""}${prob ? `<small class="ri">${prob === 1 ? "Un problema segnalato" : prob + " tappe con problemi"}</small>` : ""}<small>Aggiornato alle ${ora(r.at)}</small></span><em class="pl ${r.a ? "ok" : "ad"}">${r.a ? "Finito" : "In corso"}</em></button>`; })).join("")}</div>` : `<p>${DI.letto ? (g > giorno() ? "Nessun turno iniziato." : "Nessuno ha iniziato un giro in questo giorno.") : "Leggo i giri…"}</p>`}
        ${non.length ? `<h3>${g < giorno() ? "In programma, non registrati" : "Non ancora iniziati"}</h3><div class="li">${non.map(k => { const G = DT.giri[k]; return `<div class="rg"><span>${esc(G.nome)}<small>${esc(G.barca)}${G.chi ? " · " + esc(G.chi) : ""} · dalle ${G.tappe[0].t}</small></span></div>`; }).join("")}</div>` : ""}`; });
    const leggi = async t => { await leggiDi(t); if (pagD === io_) fa(); };
    fa(); leggi(!DI.letto); dalServer().then(() => { if (pagD === io_) fa(); }); DI.leggi = leggi;
    m.onchange = e => cambiaS(e, () => diretta(g));
    m.onclick = e => { const b = e.target.closest("button"); if (!b) return; haptic(); if (b.dataset.g) diretta(piuG(g, Number(b.dataset.g))); else turnoDi(b.dataset.t); }; }
  function turnoDi(id){
    const r0 = DI.T.get(id); if (!r0) return diretta(DI.g); const [m, f] = apriF(`Giro di ${esc(r0.chi)}`, () => diretta(DI.g)), io_ = pagD = Date.now() + Math.random();
    const fa = pittore(m, () => { const r = DI.T.get(id); return r ? conS(r, () => `<p>${esc(r.nome)} con ${esc(r.b)}, iniziato alle ${ora(r.da)}. Aggiornato alle ${ora(r.at)}.</p>${corpo()}`) : "<p>Questo turno è stato tolto.</p>"; });
    fa(); DI.leggi = async () => { await leggiDi(); if (pagD === io_) fa(); };
    m.onclick = e => { const b = e.target.closest("[data-t]"); if (b){ haptic(); tappaDi(id, Number(b.dataset.t)); } };
    if (((io() || {}).funzioni || []).includes("persone")){ piede(f, `<button class="se" style="width:100%">Togli questo turno</button>`); f.querySelector("button").onclick = async () => { haptic(); if (!confirm("Togliere questo turno? Sparisce dall'elenco e i suoi polybox non contano più.")) return; let j = null; try{ j = await api("rpc/smr_turno_via", { method: "POST", ret: true, body: { p_token: io().token, p_id: id } }); }catch(e){} if (!j || !j.ok) return toast("Non riesco a toglierlo: riprova"); DI.T.delete(id); diretta(DI.g); }; } }
  function tappaDi(id, i){
    const r = DI.T.get(id), T = r && r.T[i]; if (!T) return turnoDi(id); const [m] = apriF(esc(T.n), () => turnoDi(id)), sc = scusate(r.T)[i];
    m.innerHTML = conS(r, () => { const [e, k] = etich(T), x = stime().E[i], riga = (n, v, no) => v == null || v === "" ? "" : `<dt>${n}</dt><dd class="${no ? "ri" : ""}"${no ? ` style="color:var(--ro)"` : ""}>${v}</dd>`;
      return `<p><em class="pl ${k}">${e}</em></p><dl style="margin:0">${riga("Prevista", T.t + (T.ind ? " (indicativa)" : ""))}${riga("Al massimo", T.max)}${riga("Stimata", x == null ? "" : oraMin(x))}${riga("Arrivo", T.arr && ora(T.arr) + (T.ind ? "" : `, ${parlaScarto(scarto(T, T.arr))}${sc && scarto(T, T.arr) > 3 ? " (scusato)" : ""}`))}${riga(cli(T).length ? "Consegna" : "Ripartenza", T.fatta && ora(T.fatta))}${riga("Problemi", T.pr.map(p => esc(p.m)).join(", "), true)}${riga("Nota", esc(T.nt))}</dl>
        ${cli(T).map((c, j) => `<div class="cl"><b>${esc(c)}</b><dl style="margin:8px 0 12px">${S.V.map(v => { const a = attesa(T, c, v.id), d = dato(T, c, v.id); return a == null && d == null ? "" : riga(esc(v.n), `${d == null ? "–" : num(d)}${a == null ? "" : ` di ${num(a)}`}`, manca(T, c, v.id) > 0); }).join("")}${riga("Polybox consegnati", T.pb[c])}${riga("Vuoti ritirati", T.vc[c])}${Object.keys(TEMP).map(q => { const n = T.tc[c] && T.tc[c][q]; return n == null ? "" : riga(TEMP[q][0], `${num(n)} °C`, TEMP[q][1](n)); }).join("")}${riga("DDT", T.ddt[c] ? `firmato alle ${ora(T.ddt[c])}` : T.fatta ? "non segnato" : "", !T.ddt[c])}${riga("Ritirato da", esc(T.ri[c] || ""))}${riga("Avviso preparato", T.av[c] && ora(T.av[c]))}</dl>${T.ft[c] ? DI.foto.has(`${id}§${idT(T)}§${c}`) ? `<div class="rr"><button class="se" data-vedi="${j}">Vedi la foto del DDT</button></div>` : "<p>La foto del DDT non è ancora arrivata.</p>" : ""}</div>`).join("")}`; });
    m.onclick = e => { const b = e.target.closest("[data-vedi]"); if (b){ haptic(); vediFoto(T, cli(T)[b.dataset.vedi], () => tappaDi(id, i), id); } }; }
  setInterval(() => { if (pagD && DI && DI.leggi && foglio && !document.hidden) DI.leggi(); }, 30000);

  /* ---------- programma (11.8): chi organizza crea, cambia e assegna i giri; si lavora su una bozza e si manda con «Salva» ---------- */
  const GIORNI = ["domenica", "lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato"], SETT = [1, 2, 3, 4, 5, 6, 0], CORTI = ["dom", "lun", "mar", "mer", "gio", "ven", "sab"];
  const ERRP = { non_autorizzato: "Il tuo account non può cambiare il programma.", cambiato: "Qualcuno l'ha cambiato nel frattempo: riaprilo e controlla.", dati: "C'è un dato non valido: controlla nomi e orari.", usato: "Questo luogo è in un giro: prima toglilo da lì.", ultimo: "Deve restare almeno un giro.", doppio: "Questo luogo c'è già." };
  const cambiaS = (e, f) => { if (!e.target.matches("[data-sede]")) return false; haptic(); store.set("ln_smr_sede", e.target.value ? Number(e.target.value) : null); f(); return true; };
  const clona = o => JSON.parse(JSON.stringify(o)), wdDi = g => new Date(g + "T12:00:00Z").getUTCDay(), ordina = L => L.sort((a, b) => minuti(a.t) - minuti(b.t));
  let PR = { g: "", persone: [], turni: [], ok: false }, nP = 0;
  const prendi = d => { if (valido(d)){ DT = d; store.set("ln_giro_dati", d); } };
  async function leggiPr(g){ const a = io(); let j = null; if (a) try{ j = await api("rpc/smr_programma", { method: "POST", ret: true, body: { p_token: a.token, p_g: g } }); }catch(e){} if (!j || !j.ok){ PR = { ...PR, g, turni: PR.g === g ? PR.turni : [], ok: false, err: j ? ERRP[j.errore] : "" }; return; } prendi(j.d); PR = { g, persone: j.persone, turni: j.turni, ok: true }; }
  async function mandaP(fn, b){ const a = io(); let j = null; if (a) try{ j = await api("rpc/" + fn, { method: "POST", ret: true, body: { p_token: a.token, ...b } }); }catch(e){} if (!j || !j.ok){ toast(j ? ERRP[j.errore] || "Non salvato, riprova." : "Non salvato: controlla la connessione."); return null; } prendi(j.d); haptic(); return j; }
  const avviati = (k, g) => PR.turni.filter(t => t.k === k || (g && g.da && t.k === g.da));
  const rigaP = (k, g, extra) => `<button class="rg" data-k="${esc(k)}"><time>${g.tappe[0].t}</time><span>${esc(g.nome)}<small>${esc(g.barca)}${laSede(g.sede)} · fino alle ${g.tappe[g.tappe.length - 1].t}${extra ? " · " + extra : ""}</small>${g.chi ? `<small>${esc(g.chi)}</small>` : `<small class="ri">Da assegnare</small>`}</span>${ic(I.go)}</button>`;
  function programma(g){
    nSc++; if (typeof g !== "string") g = PR.g || giorno(); QUI = { p: "programma", g }; const n = ++nP, [m, f] = apriF("Programma");
    const fa = pittore(m, () => { if (!DT) return `<p>${PR.letto === g ? PR.err || "Non riesco a leggere i giri: controlla la connessione." : "Leggo i giri…"}</p>`; const K = delGiorno(g), via_ = Object.keys(DT.giri).filter(k => DT.giri[k].data === g && DT.giri[k].annullato && vede(DT.giri[k].sede)), N = Object.keys(DT.giri).filter(k => !DT.giri[k].data && vede(DT.giri[k].sede)), sen = K.filter(k => !DT.giri[k].chi).length;
      return `${barraS()}<div class="gg"><button data-g="-1" aria-label="Giorno prima">${ic(I.su)}</button><label class="fo"><span>${g === giorno() ? "Oggi, " : ""}${dataBella(g)}</span><input type="date" id="giD" value="${g}" aria-label="Scegli il giorno"></label><button data-g="1" aria-label="Giorno dopo">${ic(I.go)}</button></div>
        ${PR.letto === g && !PR.ok ? `<p role="status">${PR.err || "Senza connessione: vedi l'ultima copia e non puoi salvare."}</p>` : ""}
        ${K.length ? `<div class="li">${K.map(k => { const x = DT.giri[k], t = PR.g === g ? avviati(k, x) : []; return rigaP(k, x, t.length ? `${t.every(y => y.chiuso) ? "finito" : "iniziato"} da ${t.map(y => esc(y.chi)).join(", ")}` : ""); }).join("")}</div>` : "<p>Nessun giro in programma per questo giorno.</p>"}
        ${via_.length ? `<h3>Tolti solo per questo giorno</h3><div class="li">${via_.map(k => `<button class="rg" data-r="${esc(k)}"><span>${esc(DT.giri[k].nome)}<small>Tocca per rimetterlo</small></span></button>`).join("")}</div>` : ""}
        <h3>Giri normali</h3><p>Si ripetono ogni settimana. Valgono nei giorni senza un programma preciso.</p>${N.length ? `<div class="li">${N.map(k => rigaP(k, DT.giri[k], SETT.filter(d => (DT.giri[k].sett || []).includes(d)).map(d => CORTI[d]).join(", ") || "nessun giorno")).join("")}</div>` : ""}
        <button class="se" id="giL" style="width:100%;margin-top:16px">Luoghi e posizioni</button>`; });
    fa(); piede(f, `<button class="go">Nuovo giro</button>`); f.querySelector("button").onclick = () => { if (!DT) return; haptic(); giroP({ k: null, prima: null, g: { nome: "", barca: DT.barche[0] || "", data: g, tappe: [], ...(window.SMR && SMR.sede() != null ? { sede: SMR.sede() } : {}) } }, g); };
    leggiPr(g).then(() => { PR.letto = g; if (n === nP && m.isConnected) fa(); });
    m.onchange = e => { if (cambiaS(e, () => programma(g))) return; if (e.target.id === "giD" && e.target.value) programma(e.target.value); };
    m.onclick = async e => { if (e.target.id === "giD"){ try{ e.target.showPicker(); }catch(x){} return; } const b = e.target.closest("button"); if (!b) return; haptic(); if (b.dataset.g) return programma(piuG(g, Number(b.dataset.g))); if (b.id === "giL") return luoghi(() => programma(g));
      if (b.dataset.r){ const k = b.dataset.r; if (confirm(`Rimettere «${DT.giri[k].nome}» in questo giorno?`) && await mandaP("smr_giro_set", { p_k: k, p_giro: null, p_prima: DT.giri[k] })) programma(g); return; }
      const k = b.dataset.k, x = DT.giri[k], sopra = m.querySelector(".li") === b.closest(".li") && delGiorno(g).includes(k);
      // un giro normale aperto dal giorno si cambia solo per quel giorno: diventa una copia con la data
      if (sopra && !x.data) giroP({ k: null, prima: null, da: k, g: perGiorno(x, g, k) }, g); else giroP({ k, prima: clona(x), g: clona(x) }, g); }; }
  function perGiorno(x, g, da){ const y = clona(x), wd = wdDi(g); delete y.sett; delete y.da; delete y.annullato; y.data = g; if (da) y.da = da; y.tappe = y.tappe.map(t => { const o = { ...t, ...((t.giorni || {})[wd] || {}) }; delete o.giorni; return o; }); return y; }
  // B = bozza { k: chiave o null se nuovo, prima: com'era sul server, g: giro, da: normale da cui viene, orig: per sapere se è cambiata }
  function giroP(B, gg){
    nP++; QUI = { p: "bozza", B, g: gg };   // la bozza non salvata si ritrova
    B.orig = B.orig || JSON.stringify(B.g); const x = B.g, torna = () => { if (JSON.stringify(x) !== B.orig && !confirm("Uscire senza salvare le modifiche?")) return; programma(gg); }, [m, f] = apriF(B.k || B.da ? "Modifica il giro" : "Nuovo giro", torna);
    foglio.querySelector("[data-x]").onclick = () => { haptic(); if (JSON.stringify(x) === B.orig || confirm("Uscire senza salvare le modifiche?")) chiudiF(); };
    const fa = () => { const y = m.scrollTop, P = PR.persone.filter(p => p.s == null || p.s === x.sede), SE = window.SMR ? SMR.SEDI() : [], sel = P.find(p => stesso(p.n, x.chi) && p.n.toLowerCase() === String(x.chi).toLowerCase()) || P.find(p => stesso(x.chi, p.n)), t = B.k && x.data === PR.g ? avviati(B.k, x) : B.da ? avviati(B.da) : [];
      m.innerHTML = `${t.length ? `<p><b class="ri" style="color:var(--ro)">${t.map(q => esc(q.chi)).join(", ")} ha già iniziato questo giro.</b> Quello che cambi qui non arriva al turno in corso.</p>` : ""}${x.da ? `<p>Viene da un giro normale: qui cambi solo ${dataBella(x.data)}.</p>` : ""}
        ${SE.length > 1 ? `<label class="c" style="margin-bottom:12px">Sede<select id="giS">${SE.some(s => s.id === x.sede) ? "" : `<option value="">Scegli</option>`}${SE.map(s => `<option value="${s.id}"${s.id === x.sede ? " selected" : ""}>${esc(s.n)}</option>`).join("")}</select></label>` : ""}
        <label class="c">Trasportatore<select id="giT"><option value="">Da assegnare</option>${x.chi && !sel ? `<option selected value="${esc(x.chi)}">${esc(x.chi)}</option>` : ""}${P.map(p => `<option value="${esc(p.n)}"${p === sel ? " selected" : ""}>${esc(p.n)}${p.e ? "" : " (non è ancora entrato)"}</option>`).join("")}</select></label>
        <label class="c" style="margin-top:12px">Nome del giro<input id="giN" maxlength="79" autocomplete="off" value="${esc(x.nome)}"></label>
        <label class="c" style="margin-top:12px">Mezzo<input id="giM" maxlength="40" autocomplete="off" list="giMz" value="${esc(x.barca)}"></label><datalist id="giMz">${DT.barche.map(b => `<option value="${esc(b)}">`).join("")}</datalist>
        ${B.k || B.da ? "" : `<h3>Quando</h3><div class="sg"><button data-q="1" aria-pressed="${!!x.data}">Un giorno</button><button data-q="7" aria-pressed="${!x.data}">Ogni settimana</button></div>`}
        ${x.data ? x.da ? "" : `<label class="c" style="margin-top:12px">Giorno<input type="date" id="giG" value="${x.data}"></label>` : `<div class="g7" role="group" aria-label="Giorni della settimana">${SETT.map(d => `<button data-d="${d}" aria-pressed="${x.sett.includes(d)}" aria-label="${GIORNI[d]}">${CORTI[d]}</button>`).join("")}</div>`}
        <h3>Tappe</h3>${x.tappe.length ? `<div class="li">${x.tappe.map((T, i) => `<button class="rg" data-t="${i}"><time>${T.t}</time><span>${esc(T.n)}${T.max ? `<small>Al massimo ${T.max}</small>` : ""}${T.no ? "<small>Solo se serve</small>" : ""}${T.nota ? `<small>${esc(T.nota)}</small>` : ""}</span>${ic(I.go)}</button>`).join("")}</div>` : "<p>Ancora nessuna tappa.</p>"}
        <button class="se" id="giA" style="width:100%;margin-top:10px">Aggiungi una tappa</button>
        ${B.k || B.da ? `<div class="due" style="margin-top:24px"><button class="se" id="giC">Copia su un altro giorno</button><button class="se" id="giV" style="color:var(--ro)">Togli il giro</button></div>` : ""}`; m.scrollTop = y; };
    fa(); piede(f, `<button class="go">Salva</button>`);
    m.oninput = e => { const v = e.target.value; if (e.target.id === "giN") x.nome = v; if (e.target.id === "giM") x.barca = v; if (e.target.id === "giT"){ if (v) x.chi = v; else delete x.chi; } if (e.target.id === "giG" && v) x.data = v; if (e.target.id === "giS" && v){ x.sede = Number(v); fa(); } };
    m.onclick = async e => { const b = e.target.closest("button"); if (!b) return; haptic(); const rif = q => { fa(); const n = m.querySelector(q); if (n) n.focus({ preventScroll: true }); };
      if (b.dataset.q){ if (b.dataset.q === "1"){ delete x.sett; x.data = x.data || gg; } else { delete x.data; x.sett = x.sett || [wdDi(gg)]; } return rif(`[data-q="${b.dataset.q}"]`); }
      if (b.dataset.d){ const d = Number(b.dataset.d); x.sett = x.sett.includes(d) ? x.sett.filter(q => q !== d) : x.sett.concat(d).sort(); return rif(`[data-d="${d}"]`); }
      if (b.id === "giA") return tappaP(B, null, gg); if (b.dataset.t) return tappaP(B, Number(b.dataset.t), gg);
      if (b.id === "giC"){ if (JSON.stringify(x) !== B.orig && !confirm("Le modifiche non salvate vanno solo nella copia. Continuare?")) return; const y = x.data ? clona(x) : perGiorno(x, piuG(gg, 0)); delete y.da; y.data = piuG(x.data || gg, 1); const C = { k: null, prima: null, g: y, orig: "-" }; toast("Copia pronta: scegli il giorno e salva"); return giroP(C, gg); }
      if (b.id === "giV"){ const solo = !!x.da; if (!confirm(solo ? `Togliere «${x.nome}» solo ${dataBella(x.data)}?` : x.data ? `Togliere «${x.nome}» di ${dataBella(x.data)}?` : `Togliere «${x.nome}» da tutte le settimane?`)) return;
        const o = JSON.parse(B.orig), ok = solo ? await mandaP("smr_giro_set", { p_k: B.k || chiaveP(x), p_giro: { ...o, annullato: true }, p_prima: B.prima }) : await mandaP("smr_giro_set", { p_k: B.k, p_giro: null, p_prima: B.prima }); if (ok){ toast("Giro tolto"); programma(gg); } } };
    f.querySelector("button").onclick = async e => { x.nome = x.nome.trim(); x.barca = x.barca.trim(); if (!x.nome){ toast("Scrivi il nome del giro"); return m.querySelector("#giN").focus(); } if (!x.barca){ toast("Scrivi il mezzo"); return m.querySelector("#giM").focus(); } if (window.SMR && SMR.SEDI().length > 1 && x.sede == null){ toast("Scegli la sede"); return m.querySelector("#giS").focus(); } if (!x.tappe.length) return toast("Aggiungi almeno una tappa"); if (!x.data && !x.sett.length) return toast("Scegli almeno un giorno della settimana");
      const b = e.currentTarget; b.disabled = true; const j = await mandaP("smr_giro_set", { p_k: B.k || (B.nuova = B.nuova || chiaveP(x)), p_giro: x, p_prima: B.prima }); b.disabled = false; if (!j || !m.isConnected) return; toast(x.chi ? `Salvato, assegnato a ${x.chi}` : "Salvato, ancora da assegnare"); programma(x.data || gg); }; }
  const chiaveP = x => `${x.data || "sett"}-${nuovoId().slice(0, 8)}`;
  function tappaP(B, i, gg, bozza){
    const nuova = i == null, L = B.g.tappe, u = L[L.length - 1], T = bozza || (nuova ? { t: u ? u.t : "08:00", n: "" } : clona(L[i])), indietro = () => giroP(B, gg), [m, f] = apriF(nuova ? "Nuova tappa" : "Modifica la tappa", indietro), nomi = Object.keys(DT.luoghi).sort((a, b) => a.localeCompare(b));
    foglio.querySelector("[data-x]").onclick = () => { haptic(); if (confirm("Uscire senza salvare le modifiche?")) chiudiF(); };
    m.innerHTML = `<label class="c">Luogo<select id="giL"><option value="">Scegli</option>${nomi.map(n => `<option${n === T.n ? " selected" : ""}>${esc(n)}</option>`).join("")}</select></label><button class="se" id="giNL" style="width:100%;margin-top:8px">Nuovo luogo</button>
      <div class="tm" style="margin-top:16px"><label class="c">Ora prevista<input type="time" id="giO" value="${T.t}"></label><label class="c">Al massimo<input type="time" id="giX" value="${T.max || ""}"></label></div>
      <label class="c" style="margin-top:12px">Nota per chi guida<input id="giNo" maxlength="300" autocomplete="off" value="${esc(T.nota || "")}"></label>
      ${Object.keys(T.giorni || {}).map(d => `<label class="c" style="margin-top:12px">Nota solo per ${GIORNI[d]}<input data-w="${d}" maxlength="300" autocomplete="off" value="${esc(T.giorni[d].nota || "")}"></label>`).join("")}
      <div class="li" style="margin-top:16px"><label class="rg"><input type="checkbox" id="giS"${T.no ? " checked" : ""}><span>Solo se serve<small>All'inizio del turno parte senza spunta</small></span></label><label class="rg"><input type="checkbox" id="giI"${T.ind ? " checked" : ""}><span>Orario indicativo<small>Non conta come ritardo</small></span></label></div>
      ${nuova ? "" : `<button class="se" id="giVi" style="width:100%;margin-top:16px;color:var(--ro)">Togli la tappa</button>`}`;
    const Q = s => m.querySelector(s), raccogli = () => { T.n = Q("#giL").value; T.t = Q("#giO").value; const mt = (o, k, v) => { if (v) o[k] = v; else delete o[k]; }; mt(T, "max", Q("#giX").value); mt(T, "nota", Q("#giNo").value.trim()); mt(T, "no", Q("#giS").checked); mt(T, "ind", Q("#giI").checked);
      m.querySelectorAll("[data-w]").forEach(w => { const d = w.dataset.w; mt(T.giorni[d], "nota", w.value.trim()); if (!Object.keys(T.giorni[d]).length) delete T.giorni[d]; }); if (T.giorni && !Object.keys(T.giorni).length) delete T.giorni; };
    Q("#giNL").onclick = () => { haptic(); raccogli(); luogoP(null, n => { if (n) T.n = n; tappaP(B, i, gg, T); }); };
    if (Q("#giVi")) Q("#giVi").onclick = () => { haptic(); L.splice(i, 1); indietro(); };
    piede(f, `<button class="go">${nuova ? "Aggiungi" : "Fatto"}</button>`); f.querySelector("button").onclick = () => { raccogli(); if (!T.n) return toast("Scegli il luogo"); if (!T.t) return toast("Scrivi l'ora"); if (T.max && minuti(T.max) < minuti(T.t)) return toast("L'ora massima viene prima di quella prevista"); haptic(); if (nuova) L.push(T); else L[i] = T; ordina(L); indietro(); }; }
  function luoghi(indietro){ const [m, f] = apriF("Luoghi e posizioni", indietro), N = Object.keys(DT.luoghi).sort((a, b) => a.localeCompare(b));
    m.innerHTML = `<div class="li">${N.map((n, i) => `<button class="rg" data-i="${i}"><span>${esc(n)}${PL(n).clienti.length ? `<small>${PL(n).clienti.map(esc).join(", ")}</small>` : ""}${PL(n).lat == null ? `<small class="ri">Manca la posizione</small>` : ""}</span>${ic(I.go)}</button>`).join("")}</div>`;
    m.querySelectorAll("[data-i]").forEach(b => b.onclick = () => { haptic(); luogoP(N[b.dataset.i], () => luoghi(indietro)); }); piede(f, `<button class="go">Nuovo luogo</button>`); f.querySelector("button").onclick = () => { haptic(); luogoP(null, () => luoghi(indietro)); }; }
  function luogoP(n, torna){
    const v = n ? clona(DT.luoghi[n]) : null, P = v ? { lat: v.lat, lng: v.lng } : {}, [m, f] = apriF(n ? esc(n) : "Nuovo luogo", () => torna()), Q = s => m.querySelector(s);
    m.innerHTML = `${n ? "" : `<label class="c">Nome<input id="giN" maxlength="79" autocomplete="off"></label>`}<label class="c" style="margin-top:12px">Clienti a cui si consegna qui, uno per riga<textarea id="giCl" style="min-height:84px">${esc(v ? v.clienti.join("\n") : "")}</textarea></label><p style="margin-top:6px">Vuoto se è solo un punto di carico o di passaggio. Scrivi il nome come in «Clienti e contatti».</p>
      <h3>Posizione</h3><p id="giP" role="status"></p><form class="due" id="giF"><label class="c" style="flex:2 1 0"><input id="giR" type="search" maxlength="80" autocomplete="off" placeholder="Via e numero, o nome" aria-label="Cerca la posizione" style="margin:0"></label><button class="se">Cerca</button></form><div id="giE"></div>
      <button class="se" id="giQ" style="width:100%;margin-top:10px">Usa dove sono adesso</button>${n ? `<button class="se" id="giV" style="width:100%;margin-top:24px;color:var(--ro)">Elimina il luogo</button>` : ""}`;
    const dice = t => Q("#giP").textContent = t || (P.lat == null ? "Manca: senza posizione questa tappa non ha la navigazione né l'arrivo automatico." : `Salvata (${P.lat.toFixed(5)}, ${P.lng.toFixed(5)}). L'arrivo si segna da solo entro ${ARR} metri da qui.`); dice();
    const metti_ = (la, ln, t) => { P.lat = Number(la.toFixed(6)); P.lng = Number(ln.toFixed(6)); dice(t); };
    Q("#giF").onsubmit = async e => { e.preventDefault(); const q = Q("#giR").value.trim(); if (!q) return; Q("#giR").blur(); dice("Cerco…"); let L = []; try{ L = await photon(q); }catch(x){} if (!m.isConnected) return; dice(L.length ? "" : "Non trovo niente: prova con via e città."); Q("#giE").innerHTML = L.length ? `<div class="li" style="margin-top:10px">${L.slice(0, 6).map((r, i) => `<button type="button" class="rg" data-i="${i}"><span>${esc(r.name)}<small>${esc(r.sub)}</small></span></button>`).join("")}</div>` : "";
      Q("#giE").querySelectorAll("button").forEach(b => b.onclick = () => { haptic(); const r = L[b.dataset.i]; Q("#giE").innerHTML = ""; metti_(r.lat, r.lng, `Scelta: ${r.name}. Si salva col tasto in basso.`); }); };
    Q("#giQ").onclick = () => { haptic(); if (!navigator.geolocation) return dice("Questo dispositivo non dà la posizione."); dice("Leggo il GPS…"); navigator.geolocation.getCurrentPosition(p => { if (!m.isConnected) return; if (p.coords.accuracy > ACC) return dice(`GPS poco preciso (${Math.round(p.coords.accuracy)} m): riprova all'aperto.`); metti_(p.coords.latitude, p.coords.longitude, "Presa la tua posizione. Si salva col tasto in basso."); }, () => { if (m.isConnected) dice("Non riesco a leggere il GPS: controlla il permesso."); }, { enableHighAccuracy: true, timeout: 15000 }); };
    if (Q("#giV")) Q("#giV").onclick = async () => { haptic(); if (confirm(`Eliminare «${n}»?`) && await mandaP("smr_luogo_set", { p_nome: n, p_luogo: null, p_prima: v })) torna(); };
    piede(f, `<button class="go">Salva il luogo</button>`); f.querySelector("button").onclick = async e => { const nome = n || Q("#giN").value.trim(); if (!nome){ toast("Scrivi il nome"); return Q("#giN").focus(); } const b = e.currentTarget; b.disabled = true; const j = await mandaP("smr_luogo_set", { p_nome: nome, p_luogo: { clienti: Q("#giCl").value.split("\n").map(s => s.trim()).filter(Boolean), ...(P.lat == null ? {} : P) }, p_prima: v }); b.disabled = false; if (j && m.isConnected){ toast("Luogo salvato"); torna(j.nome); } }; }

  function stato(T, sc){ const r = []; if (T.arr){ const m = scartoDi(T); r.push(`Arrivo ${ora(T.arr)}${T.fatta && cli(T).length ? `, consegna ${ora(T.fatta)}` : ""}${T.ind ? "" : ", " + parlaScarto(m) + (m > 3 && sc ? " (non tuo)" : "")}`); } if (cli(T).length && T.pb && Object.keys(T.pb).length) r.push(`${pb(T)} polybox`); if (vt(T)) r.push(vt(T) === 1 ? "1 vuoto" : `${vt(T)} vuoti`); const no = []; if (!T.saltata) cli(T).forEach(c => { const chi = cli(T).length > 1 ? " " + esc(c) : ""; (X().V || []).forEach(v => { const d = dato(T, c, v.id), a = attesa(T, c, v.id); if (d == null) return; const y = `${esc(v.n)}${chi} ${num(d)}${a == null ? "" : ` di ${num(a)}`}`; (d < a ? no : r).push(y); }); Object.keys(TEMP).forEach(k => { const n = T.tc && T.tc[c] && T.tc[c][k]; if (n != null) (TEMP[k][1](n) ? no : r).push(`${TEMP[k][0]}${chi} ${num(n)}°`); }); }); const nc = cli(T).length, nf = firmati(T), dd = !nc || T.saltata || !(T.arr || nf) ? "" : nf === nc ? "DDT firmato" : nc > 1 && nf ? `DDT firmati ${nf} di ${nc}` : "DDT da firmare";
    return (T.saltata ? `<small class="ri">Saltata</small>` : "") + (r.length ? `<small>${r.join(" · ")}</small>` : "") + (no.length ? `<small class="ri">${no.join(" · ")}</small>` : "") + (dd ? `<small class="${nf < nc ? "ri" : ""}">${dd}</small>` : "") + (T.pr && T.pr.length ? `<small class="ri">${T.pr.map(x => esc(x.m)).join(", ")}</small>` : "") + (T.nt ? `<small>${esc(T.nt)}</small>` : ""); }
  let RG = null; const scartoDi = T => { const o = S; if (RG) S = RG; const m = scarto(T, T.arr); S = o; return m; };   // nel resoconto vale il giorno di quel turno
  function problema(){
    const T = cur(), [m] = apriF("Problema a " + esc(T.n)); m.innerHTML = `<div class="li">${PROB.map(([n, k], i) => `<button class="rg" data-p="${i}"><span>${n}<small>${k === "via" ? "Salta la tappa e passa alla prossima" : k === "scusa" ? "Il ritardo dopo non conta come tuo" : "Lo segno e resti su questa tappa"}</small></span></button>`).join("")}</div>`;
    m.querySelectorAll("[data-p]").forEach(b => b.onclick = () => { haptic(); const [n, k] = PROB[b.dataset.p]; T.pr = (T.pr || []).filter(x => x.m !== n).concat({ m: n, at: Date.now() }); salva(); chiudiF(); if (k === "via"){ T.saltata = Date.now(); avanti(); } else disegna(); });
  }
  const durata = ms => { const m = Math.max(0, Math.round(ms / 60000)); return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")} min`; };
  // sposta un orario tenendo il giorno: serve per correggere inizio e fine
  const conOra = (t, h) => t + (minuti(h) - minuti(ora(t))) * 60000;
  function fine(prima){
    const [m, f] = apriF("Chiudi il turno", prima || chiudiF), ddt = senzaDdt(S.T), man = S.T.filter(T => !chiuso(T)).length; let da = S.da, a = Date.now(); const a0 = a, da0 = da;
    m.innerHTML = `${man ? `<p>${man === 1 ? "Resta una tappa non fatta." : `Restano ${man} tappe non fatte.`} Se chiudi, il giro finisce qui.</p>` : ""}${ddt.length ? `<p>DDT non segnati come firmati: ${ddt.map(esc).join(", ")}.</p>` : ""}<div class="tm"><label class="c">Inizio<input type="time" id="giA" value="${ora(da)}"></label><label class="c">Fine<input type="time" id="giB" value="${ora(a)}"></label></div><dl><dt>Ore di turno</dt><dd id="giO"></dd></dl>`;
    const calc = () => { m.querySelector("#giO").textContent = a > da ? durata(a - da) : "Controlla gli orari"; }; calc();
    m.querySelector("#giA").onchange = e => { if (e.target.value) da = conOra(da0, e.target.value); calc(); }; m.querySelector("#giB").onchange = e => { if (e.target.value) a = conOra(a0, e.target.value); calc(); };
    piede(f, `<button class="go">Chiudi il turno</button>`);
    f.querySelector("button").onclick = () => { if (a <= da) return toast("La fine deve venire dopo l'inizio"); haptic(); const r = { ...S, da, a }; delete r.i; store.set("ln_giri", [r, ...store.get("ln_giri", [])].slice(0, 60)); segna(r); if (NAV) stopNav(); S = null; store.set("ln_giro", null); invia(); sig = ""; avviso = ""; sveglio(false); vista(); resoconto(r); };
  }
  function testo(r){ RG = r; const sc = scusate(r.T); const s = [`${r.nome}, ${dataBella(r.g)}`, `Barca ${r.b}, turno ${ora(r.da)}-${ora(r.a)} (${durata(r.a - r.da)})`, ""].concat(r.T.map((T, i) => { const m = T.arr ? scartoDi(T) : 0;
      return `${T.t} ${T.n}: ` + (T.saltata ? "saltata" : T.arr ? `arrivo ${ora(T.arr)}` + (T.ind ? "" : `, ${parlaScarto(m)}${m > 3 && sc[i] ? " (scusato)" : ""}`) : "non fatta") + (T.pb ? `, polybox ${Object.entries(T.pb).map(([c, n]) => `${c} ${n}`).join(", ")}` : "") + (vt(T) ? `, vuoti ${vt(T)}` : "") + (cli(T).length && T.arr && !T.saltata ? `, DDT firmati ${firmati(T)} di ${cli(T).length}` : "") + (T.pr && T.pr.length ? `. ${T.pr.map(x => x.m).join(", ")}` : "") + (T.nt ? `. Nota: ${T.nt}` : ""); })).join("\n"); RG = null; return s; }
  function resoconto(r, indietro){
    const [m, f] = apriF("Turno di " + dataBella(r.g), indietro), sc = scusate(r.T); RG = r; const C = r.T.filter(T => T.arr && !T.saltata && !T.ind), ok = C.filter(T => { const i = r.T.indexOf(T); return scartoDi(T) <= 3 || sc[i]; }).length;
    m.innerHTML = `<p>${esc(r.nome)} con ${esc(r.b)}, dalle ${ora(r.da)} alle ${ora(r.a)}.</p><dl style="margin:0 0 18px"><dt>Ore di turno</dt><dd>${durata(r.a - r.da)}</dd><dt>Tappe in orario</dt><dd>${ok} di ${C.length}</dd><dt>Polybox consegnati</dt><dd>${r.T.reduce((s, T) => s + pb(T), 0)}</dd><dt>Vuoti ritirati</dt><dd>${r.T.reduce((s, T) => s + vt(T), 0)}</dd></dl>
      <div class="li">${r.T.map((T, i) => `<div class="rg"><time>${T.t}</time><span>${esc(T.n)}${stato(T, sc[i]) || "<small>Non fatta</small>"}</span></div>`).join("")}</div>`; RG = null;
    piede(f, `<button class="go">Invia il resoconto</button>`);
    f.querySelector("button").onclick = async () => { haptic(); const t = testo(r); try{ if (navigator.share) return await navigator.share({ text: t }); }catch(e){ if (e.name === "AbortError") return; } try{ await navigator.clipboard.writeText(t); toast("Resoconto copiato: incollalo dove vuoi"); }catch(e){ toast("Non riesco a copiarlo"); } };
  }

  /* ---------- avvio ---------- */
  const dove = () => QUI && foglio ? { ...QUI, u: (io() || {}).nome } : null;
  async function vai(d){ const a = io(), F = a && a.funzioni || [], g = /^\d{4}-\d\d-\d\d$/.test(d.g) ? d.g : giorno(); if (!a || a.nome !== d.u) return;
    if (d.p === "programma" || d.p === "bozza"){ if (!F.includes("programma")) return; if (d.p === "programma" || !d.B || !d.B.g) return programma(g); programma(g); const n = nP; await leggiPr(g); if (n === nP && DT) giroP(d.B, g); return; }
    if (d.p === "diretta") return F.includes("giri") ? diretta(g) : null;
    if (window.CV_PAGE || !F.includes("giro")) return; mioTurno(); if (!S) return scegli(); if (d.p === "tappa" && S.T[d.i]) tappa(d.i); else riepilogo(); }
  window.GIRO = { dove, vai, apri, diretta, programma: () => programma(giorno()), aperto: () => !!S };
  if (S){ S.T.forEach(T => { if (T.vuoti && !T.vc && cli(T).length) T.vc = { [cli(T)[0]]: T.vuoti }; delete T.vuoti; }); if (!S.id) S.id = nuovoId(); salva(); }   // turno iniziato con una versione prima della 11.7
  setInterval(() => { if (document.hidden) return; if (Object.keys(CO).length || nFoto) invia(); if (S && Date.now() - infoT > 300000) leggiInfo(); }, 20000); addEventListener("online", () => invia()); setTimeout(() => { invia(); if (S) leggiInfo(); }, 2500);
  if (window.CV_PAGE) return;
  setInterval(batti, 2000);
  document.addEventListener("visibilitychange", () => { if (document.hidden) invia(); else if (S) sveglio(true); });
  const vm = document.getElementById("v-map"); if (vm) new MutationObserver(vista).observe(vm, { attributes: true, attributeFilter: ["class"] });
  if (S){ disegna(); sveglio(true); if (watchId === null) startGps(); }   // app riaperta a turno in corso: si riprende da dove eri
  try{ if (sessionStorage.getItem("ln_giro_apri")){ sessionStorage.removeItem("ln_giro_apri"); if (S) riepilogo(); else scegli(); } }catch(e){}
})();
