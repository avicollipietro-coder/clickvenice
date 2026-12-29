/* ================= SAN MARCO RISTORAZIONE (dentro ClickBusiness) =================
   Accesso con l'account clickVenice; il ruolo e le funzioni di ognuno li decide il server (`smr_profili`, `smr_funzioni` in sql/ristorazione.sql).
   Nuova funzione = nome in `smr_funzioni` + voce in `FUNZ` qui sotto. Usa `api`, `store`, `esc`, `haptic`, `toast` di app.js.
   Quello che si scrive va prima in coda sul telefono (`ln_smr_coda`) e poi al server: senza rete non si perde niente. */
(function(){
  const RUOLI = { admin: "Amministratore", segreteria: "Segreteria", logistica: "Responsabile logistica", trasportatore: "Trasportatore", cameriere: "Cameriere" };
  const COSA = { admin: "Tutte le funzioni, comprese le persone", segreteria: "Giri in diretta, quantità, polybox, clienti", logistica: "Giri in diretta, programma, giro di oggi, polybox, clienti, quantità da leggere", trasportatore: "Solo il giro di oggi", cameriere: "Quantità del giorno, solo da leggere" };
  const FUNZ = { quantita: ["Quantità clienti", "Da scrivere e aggiornare ogni giorno", '<path d="M8 4h8M9 2.8h6v3H9zM8 4.3H5.5v17h13v-17H16M8.5 11h7M8.5 15h7"/>', () => apriGiorno(oggi())],
    giro: ["Giro di oggi", "Le tappe del turno sulla mappa", '<path d="M3 15.5h18l-2.2 4.5H5.2zM12 15V4l6 7h-6"/>', () => GIRO.apri()],
    giri: ["Giri in diretta", "A che punto sono le consegne, orari e DDT", '<path d="M4 12a8 8 0 0 1 16 0M7.5 12a4.5 4.5 0 0 1 9 0"/><circle cx="12" cy="12" r="1.3"/><path d="M12 14v6"/>', () => GIRO.diretta()],
    programma: ["Programma", "Crea, cambia e assegna i giri", '<path d="M4.5 6h15v14h-15zM4.5 10.5h15M8.5 3.5v4M15.5 3.5v4M8.5 15.2l2.3 2.3 4.5-4.5"/>', () => GIRO.programma()],
    vedi: ["Quantità del giorno", "Solo da leggere", '<path d="M3 12s3.3-6 9-6 9 6 9 6-3.3 6-9 6-9-6-9-6z"/><circle cx="12" cy="12" r="2.5"/>', () => apriGiorno(oggi())],
    polybox: ["Polybox dai clienti", "Quanti ne deve restituire ognuno", '<path d="M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8"/>', () => polybox()],
    clienti: ["Clienti e contatti", "Referente e telefono per gli avvisi", '<circle cx="9" cy="8" r="3.3"/><path d="M3.5 19c.6-3.5 2.7-5 5.5-5s4.9 1.5 5.5 5M16 5.2a3.3 3.3 0 0 1 0 5.6M17.5 14.4c1.7.7 2.7 2.2 3 4.6"/>', () => contatti()],
    sedi: ["Sedi", "Aggiungi, rinomina, guarda cosa c'è in ognuna", '<path d="M3.5 20.5h17M5.5 20.5V8.5l6.5-4 6.5 4v12M10 20.5v-5h4v5M9 11h1.5M13.5 11H15"/>', () => sedi()],
    persone: ["Persone e accessi", "Chi può entrare e cosa può fare", '<circle cx="8" cy="15" r="4"/><path d="M11 12l8.5-8.5M16 7l3 3"/>', () => persone()] };
  const ORD = ["giri", "programma", "giro", "quantita", "vedi", "polybox", "clienti", "persone", "sedi"];
  const ERR = { credenziali: "Nome utente o PIN sbagliati.", troppi_tentativi: "Troppi tentativi: riprova tra 15 minuti.", senza_profilo: "Questo account non è ancora attivo: dai il tuo nome utente a Pietro.",
    sede_usata: "In questa sede ci sono ancora clienti, persone o giri: prima spostali in un'altra.", doppio: "Questo nome c'è già.", ultima: "Deve restare almeno una voce.", dati: "Dato non valido.", codice: "Codice sbagliato o scaduto: fattene dare uno nuovo.", preso: "Questo nome utente esiste già. Se è tuo scrivi il suo PIN, altrimenti scegline un altro.", pin_corto: "Scegli un PIN di almeno 6 cifre.", gia_profilo: "Questo account ha già un accesso: entra normalmente.",
    nome_non_valido: "Nome utente: da 3 a 20 lettere, numeri, punto o trattino basso, senza spazi.", solo_tropss: "Solo Pietro può cambiare gli amministratori.", protetto: "Questo account non si può cambiare.", manca_account: "Non c'è nessun account clickVenice con questo nome utente: controlla come è scritto.", gia_usato: "Questo account è già nell'elenco delle persone.", telefono: "Scrivi solo il numero, per esempio 041 1234567." };
  const I = { x: '<path d="M6 6l12 12M18 6L6 18"/>', su: '<path d="M15 5l-7 7 7 7"/>', giu: '<path d="M9 5l7 7-7 7"/>' };
  const ic = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
  const CSS = `
#smr{--f:#f4f7f9;--b:#fff;--k:#edf2f5;--t:#12304a;--m:#566c80;--l:#dde5eb;--a:#087f94;--ro:#c42f2a;position:fixed;inset:0;z-index:3500;display:flex;flex-direction:column;background:var(--f);color:var(--t);font-family:"Exo2V",system-ui,sans-serif;font-size:16px}
body.night #smr{--f:#081420;--b:#0f2030;--k:#1a2f44;--t:#eaf2f7;--m:#93a9bb;--l:#1c3143;--a:#38cbdc;--ro:#ff8a7e;color-scheme:dark}
#smr *{box-sizing:border-box} #smr :is(button,input,select){font:inherit;color:inherit} #smr button{border:0;background:none;cursor:pointer;touch-action:manipulation}
#smr :is(button,input,select):focus-visible{outline:2px solid var(--a);outline-offset:1px}
#smr svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
#smr header{display:flex;align-items:center;gap:6px;padding:calc(env(safe-area-inset-top) + 8px) 10px 8px} #smr header button{display:grid;place-items:center;flex:none;width:44px;height:44px;color:var(--m)}
#smr header div{flex:1;min-width:0} #smr h2{margin:0;font-size:20px;font-weight:700;color:var(--t);line-height:1.2} #smr header small{color:var(--m);font-size:14px}
#smr main{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:6px 16px calc(env(safe-area-inset-bottom) + 24px)} #smr main>*{max-width:760px;margin-inline:auto}
#smr .log{max-width:380px;padding-top:7vh} #smr .log h3{margin:0 0 4px;font-size:26px;font-weight:700;line-height:1.15;color:var(--t)} #smr p{margin:0 0 18px;color:var(--m);line-height:1.45}
#smr label{display:block;margin:0 0 14px;font-size:14.5px;color:var(--m)} #smr label input{display:block;margin-top:5px}
#smr select{display:block;width:100%;min-height:48px;margin-top:5px;padding:0 12px;border:1px solid var(--l);border-radius:11px;background:var(--b);color:var(--t);font-size:17px}
#smr .rg{display:flex;align-items:center;gap:12px;width:100%;min-height:60px;padding:9px 14px;border-top:1px solid var(--l);text-align:left} #smr .rg:first-child{border-top:0} #smr .rg>span{flex:1;min-width:0;font-weight:600;overflow-wrap:anywhere} #smr .rg small{display:block;color:var(--m);font-size:14.5px;font-weight:400;line-height:1.35} #smr .rg>b{font-size:22px;font-weight:700;font-variant-numeric:tabular-nums} #smr .rg>svg{flex:none;color:var(--m)} #smr .cod{margin:0 0 14px;padding:16px;border:1px solid var(--l);border-radius:16px;background:var(--b);text-align:center;font-size:27px;font-weight:700;letter-spacing:.08em;user-select:all}
#smr input{width:100%;min-height:48px;padding:0 13px;border:1px solid var(--l);border-radius:11px;background:var(--b);color:var(--t);font-size:17px;outline-offset:0}
#smr .go{display:block;width:100%;min-height:50px;padding:10px 16px;border-radius:12px;background:var(--a);color:var(--b);font-weight:600} #smr .go:disabled{opacity:.55} #smr .go.g{border:1px solid var(--l);background:none;color:var(--a)}
#smr .er{min-height:22px;margin:0 0 10px;color:var(--ro);font-size:15px}
#smr .fz{display:flex;align-items:center;gap:14px;width:100%;min-height:76px;margin-bottom:10px;padding:14px 16px;border:1px solid var(--l);border-radius:16px;background:var(--b);text-align:left} #smr .fz>svg{flex:none;width:30px;height:30px;color:var(--a)} #smr .fz b{display:block;font-size:18px;font-weight:600} #smr .fz small{color:var(--m);font-size:14.5px}
#smr .gg{display:flex;align-items:center;gap:6px;margin-bottom:12px} #smr .gg button{display:grid;place-items:center;flex:none;width:48px;height:48px;border:1px solid var(--l);border-radius:12px;background:var(--b)} #smr .gg label{position:relative;flex:1;margin:0;min-height:48px;display:grid;place-items:center;text-align:center;border:1px solid var(--l);border-radius:12px;background:var(--b);color:var(--t);font-size:17px;font-weight:600} #smr .gg label input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer} #smr .gg label:focus-within{outline:2px solid var(--a)}
#smr .st{display:flex;flex-wrap:wrap;justify-content:space-between;gap:2px 12px;margin-bottom:10px;font-size:15px;color:var(--m)} #smr .st b{color:var(--t);font-weight:600} #smr .st .ko{color:var(--ro)}
#smr .az{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px} #smr .az button{flex:1 1 150px;min-height:44px;padding:8px 12px;border:1px solid var(--l);border-radius:11px;background:var(--b);color:var(--a);font-size:15px;font-weight:600}
#smr .li{border:1px solid var(--l);border-radius:16px;background:var(--b);overflow:hidden} #smr .cl{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;padding:11px 14px;border-top:1px solid var(--l)} #smr .cl:first-child{border-top:0} #smr .cl.hid{display:none}
#smr .nm{flex:1 1 130px;min-width:0} #smr .nm b{display:block;font-weight:600;overflow-wrap:anywhere} #smr .nm button{min-height:32px;padding:0;color:var(--m);font-size:14px;text-align:left;overflow-wrap:anywhere} #smr .nm button.on{color:var(--a)}
#smr .qs{display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end} #smr .qs label{width:88px;margin:0;font-size:12.5px;text-align:center;overflow:hidden;text-overflow:ellipsis;white-space:nowrap} #smr .qs input{margin-top:3px;padding:0 6px;background:var(--f);text-align:center;font-size:20px;font-weight:600;font-variant-numeric:tabular-nums} #smr .qs input.ok{border-color:var(--a)} #smr .qs input::placeholder{color:var(--m);opacity:.55;font-weight:400} #smr .qs input.bad{border-color:var(--ro)}
#smr [hidden]{display:none!important} #smr .nt{flex-basis:100%} #smr .tt h4:first-child{margin-top:4px}
#smr footer{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:center;gap:4px 22px;padding:10px 16px calc(env(safe-area-inset-bottom) + 10px);border-top:1px solid var(--l);background:var(--b);color:var(--m);font-size:15px} #smr footer b{margin-left:5px;color:var(--t);font-size:22px;font-weight:700;font-variant-numeric:tabular-nums}
#smr h4{margin:20px 0 8px;font-size:17px;font-weight:600;color:var(--t)} #smr .ri{display:flex;gap:8px;align-items:center;padding:8px 10px;border-top:1px solid var(--l)} #smr .ri:first-child{border-top:0} #smr .ri input{flex:1;min-width:0;border-color:transparent;background:none} #smr .ri input:focus{border-color:var(--l);background:var(--f)} #smr .ri button{flex:none;min-height:44px;padding:0 10px;color:var(--ro);font-size:15px} #smr .ri.nu input{border-color:var(--l);background:var(--f)} #smr .ri.nu button{color:var(--a);font-weight:600}`;

  let S = store.get("ln_smr", null);          // { token, nome, ruolo, funzioni }
  let coda = store.get("ln_smr_coda", {});    // "giorno|cliente|voce" o "giorno|cliente|nota" → { x: valore, n: numero d'ordine, u: chi }
  let D = null, G = "", box = null, pag = "", cerca = "", nSeq = Date.now(), inviando = false, tInvia = 0, tGiro = 0, stato = "", rete = true, nCar = 0;

  const oggi = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Rome" });
  const piu = (g, n) => { const d = new Date(g + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const dire = (g, corto) => { const k = g === oggi() ? "Oggi" : g === piu(oggi(), 1) ? "Domani" : g === piu(oggi(), -1) ? "Ieri" : ""; const d = new Date(g + "T12:00:00Z").toLocaleDateString("it-IT", { weekday: corto ? "short" : "long", day: "numeric", month: corto ? "short" : "long", timeZone: "UTC" }); return k && !corto ? k + ", " + d : d; };
  const num = n => Number(n).toLocaleString("it-IT", { maximumFractionDigits: 2 });
  const q$ = s => box && box.querySelector(s);
  const chiama = (fn, b) => api("rpc/" + fn, { method: "POST", ret: true, body: b });
  const mia = r => S && r.u === S.nome;
  const inCoda = () => Object.values(coda).filter(mia).length;
  const salvaCoda = () => store.set("ln_smr_coda", coda);

  /* ---------- sedi (11.93) ---------- chi è di una sede (`S.sede`) vede solo quella: lo decide il server. Gli altri scelgono quale guardare (`ln_smr_sede`), null = tutte */
  const SEDI = () => S && S.sedi || [], nomeSede = id => (SEDI().find(x => x.id === id) || {}).n || "Senza sede";
  const sede = () => { if (!S) return null; if (S.sede != null) return S.sede; const k = store.get("ln_smr_sede", null); return SEDI().some(x => x.id === k) ? k : null; };
  const inSede = id => sede() == null || id === sede();
  const barraSede = () => S && S.sede == null && SEDI().length > 1 ? `<label class="c" style="margin-bottom:14px">Sede<select data-sede><option value="">Tutte le sedi</option>${SEDI().map(x => `<option value="${x.id}"${x.id === sede() ? " selected" : ""}>${esc(x.n)}</option>`).join("")}</select></label>` : "";
  const legaSede = (m, f) => { const s = m.querySelector("[data-sede]"); if (s) s.onchange = e => { e.stopPropagation(); haptic(); store.set("ln_smr_sede", s.value ? Number(s.value) : null); f(); }; };
  const sceltaSede = (id, vuoto) => `<option value="">${vuoto}</option>${SEDI().map(x => `<option value="${x.id}"${x.id === id ? " selected" : ""}>${esc(x.n)}</option>`).join("")}`;
  function telaio(titolo, sotto, indietro){
    box.innerHTML = `<header>${indietro ? `<button id="smI" aria-label="Indietro">${ic(I.su)}</button>` : ""}<div style="${indietro ? "" : "padding-left:8px"}"><h2>${titolo}</h2>${sotto ? `<small>${sotto}</small>` : ""}</div><button id="smX" aria-label="Chiudi">${ic(I.x)}</button></header><main></main>`;
    q$("#smX").onclick = chiudi; if (indietro) q$("#smI").onclick = () => { haptic(); indietro(); };
    return q$("main");
  }
  function apri(){
    if (!document.getElementById("smrCss")){ const s = document.createElement("style"); s.id = "smrCss"; s.textContent = CSS; document.head.appendChild(s); }
    if (!box){ box = document.createElement("div"); box.id = "smr"; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "San Marco Ristorazione"); document.body.appendChild(box); }
    clearInterval(tGiro); tGiro = setInterval(giro, 20000);
    if (S && !stesso()){ S = null; store.set("ln_smr", null); }
    if (S) { home(); verifica(); } else entra();
  }
  function chiudi(){ haptic(); invia(); clearInterval(tGiro); if (box) box.remove(); box = null; pag = ""; D = null; }
  function fuori(msg){ S = null; D = null; store.set("ln_smr", null); if (box) login(msg); }
  // il ruolo può essere cambiato o tolto: si ricontrolla a ogni apertura
  async function verifica(){ const t = S.token; try{ const j = await chiama("smr_io", { p_token: t }); if (!S || S.token !== t) return;
    if (!j || !j.ok) return fuori("Accesso scaduto o profilo tolto: entra di nuovo."); const cambia = JSON.stringify(j.funzioni) !== JSON.stringify(S.funzioni) || j.ruolo !== S.ruolo || j.persona !== S.persona || j.capo !== S.capo || (j.sede == null ? null : j.sede) !== (S.sede == null ? null : S.sede) || JSON.stringify(j.sedi || []) !== JSON.stringify(S.sedi || []);
    S = { ...sess(j, t), ...(S.altro != null ? { altro: S.altro } : {}) }; store.set("ln_smr", S); if (cambia && pag === "home") home(); invia(); }catch(e){} }

  // l'accesso segue l'account di clickVenice: cambiato quello, cambia anche questo. `altro` = scelto apposta un account diverso («Entra con un altro account»), vale finché quello di clickVenice non cambia
  const appIo = () => String(typeof PROFILE !== "undefined" && PROFILE && PROFILE.clickname || "").toLowerCase();
  const stesso = () => { const a = appIo(); return S.altro != null ? S.altro === a : a ? String(S.nome).toLowerCase() === a : true; };
  // chi è già dentro clickVenice col suo account non rifà l'accesso
  async function entra(){
    const io = typeof PROFILE !== "undefined" && PROFILE && PROFILE.clickname; if (!io) return login();
    pag = "entra"; const m = telaio("ClickBusiness", "", null); m.innerHTML = "<p>Accesso…</p>"; let j = null; try{ j = await chiama("smr_io", { p_token: TOKEN }); }catch(e){} if (!box || pag !== "entra") return;
    if (j && j.ok){ S = sess(j, TOKEN); store.set("ln_smr", S); home(); invia(); return; }
    m.innerHTML = `<div class="log"><h3>San Marco Ristorazione</h3><p>${j ? `Il tuo account <b style="color:var(--t)">@${esc(io)}</b> non è ancora attivo. Dai questo nome utente a Pietro: appena ti attiva, entri da qui.` : "Non riesco a collegarmi: controlla la connessione."}</p><button class="go" id="smR">Riprova</button><button class="go g" id="smA" style="margin-top:10px">Entra con un altro account</button></div>`;
    q$("#smR").onclick = () => { haptic(); entra(); }; q$("#smA").onclick = () => { haptic(); login("", 1); }; }
  const sess = (j, token) => ({ token, nome: j.nome, ruolo: j.ruolo, funzioni: j.funzioni, persona: j.persona, titolo: j.titolo, capo: j.capo, sede: j.sede == null ? null : j.sede, sedi: j.sedi || [] }), puo = f => (S && S.funzioni || []).includes(f);
  function login(msg, altro){
    pag = "login"; const m = telaio("ClickBusiness", "", null), io = typeof PROFILE !== "undefined" && !altro && PROFILE && PROFILE.clickname || "";
    m.innerHTML = `<form class="log"><h3>San Marco Ristorazione</h3><p>Entra col tuo account clickVenice. Se è nuovo, dai il nome utente a Pietro: ti attiva lui.</p>
      <label>Nome utente<input id="smU" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="20" value="${esc(io)}"></label>
      <label>PIN<input id="smP" type="password" inputmode="numeric" autocomplete="current-password" maxlength="72"></label>
      <div class="er" role="alert">${msg ? esc(msg) : ""}</div><button class="go">Entra</button>${io || typeof regOpen !== "function" || !document.getElementById("regPop") ? "" : `<button type="button" class="go g" id="smC" style="margin-top:10px">Crea un account clickVenice</button>`}</form>`;
    if (q$("#smC")) q$("#smC").onclick = () => { haptic(); regOpen("reg", { over: true, done: () => setTimeout(() => { if (box) entra(); }, 400) }); };
    q$("form").onsubmit = async e => { e.preventDefault(); const u = q$("#smU").value.trim(), p = q$("#smP").value, er = q$(".er"), b = q$("form .go");
      if (!u || !p){ er.textContent = "Scrivi nome utente e PIN."; return; }
      b.disabled = true; b.textContent = "Accesso…"; er.textContent = ""; let j = null, giu = false;
      try{ j = await chiama("smr_login", { p_clickname: u, p_password: p }); }catch(x){ giu = true; }
      if (!box || pag !== "login") return;
      if (!j || !j.ok){ b.disabled = false; b.textContent = "Entra"; er.textContent = giu ? "Non riesco a collegarmi: controlla la connessione." : ERR[j && j.errore] || "Qualcosa è andato storto, riprova."; q$("#smP").value = ""; return; }
      S = sess(j, j.token); if (altro || (appIo() && appIo() !== String(j.nome).toLowerCase())) S.altro = appIo(); store.set("ln_smr", S); haptic(); home(); invia(); };
  }
  // (inviti col codice mandati prima della 11.9: il link vale ancora) chi ha un codice sceglie da sé nome utente e PIN (o usa il suo account clickVenice): il tipo lo decide l'invito
  function invito(cod){
    pag = "invito"; const m = telaio("Codice d'invito", "", () => S ? home() : login());
    m.innerHTML = `<form class="log" style="padding-top:2vh"><p>Scegli il nome utente e il PIN con cui entrerai. Se hai già un account clickVenice, scrivi quello.</p>
      <label>Codice<input id="smK" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" maxlength="14" value="${esc(cod || "")}"></label>
      <label>Nome utente<input id="smU" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="20"></label>
      <label>PIN, almeno 6 cifre se è nuovo<input id="smP" type="password" autocomplete="new-password" maxlength="72"></label><div class="er" role="alert"></div><button class="go">Attiva l'accesso</button></form>`;
    q$("form").onsubmit = async e => { e.preventDefault(); const er = q$(".er"), b = q$(".go"), k = q$("#smK").value.trim(), u = q$("#smU").value.trim(), p = q$("#smP").value; if (!k || !u || !p){ er.textContent = "Scrivi codice, nome utente e PIN."; return; }
      b.disabled = true; er.textContent = ""; let j = null, giu = false; try{ j = await chiama("smr_invito_usa", { p_codice: k, p_clickname: u, p_password: p }); }catch(x){ giu = true; } if (!box || pag !== "invito") return;
      if (!j || !j.ok){ b.disabled = false; er.textContent = giu ? "Non riesco a collegarmi: controlla la connessione." : ERR[j && j.errore] || (j && j.errore === "password_corta" ? ERR.pin_corto : "Qualcosa è andato storto, riprova."); return; }
      S = sess(j, j.token); S.altro = appIo(); store.set("ln_smr", S); haptic(); toast("Accesso attivato"); home(); }; }
  function home(){
    pag = "home"; D = null; const m = telaio("San Marco Ristorazione", `${esc(S.persona || S.nome)} · ${RUOLI[S.ruolo] || esc(S.ruolo)}${S.titolo ? ", " + esc(S.titolo.toLowerCase()) : ""}${S.sede != null ? " · " + esc(nomeSede(S.sede)) : ""}`, null), F = ORD.filter(f => puo(f) && FUNZ[f] && (f !== "vedi" || !puo("quantita")) && (!/^(gir|programma)/.test(f) || window.GIRO));
    m.innerHTML = `<div style="padding-top:8px">${barraSede()}${F.map(f => `<button class="fz" data-f="${f}">${ic(FUNZ[f][2])}<span><b>${FUNZ[f][0]}</b><small>${FUNZ[f][1]}</small></span></button>`).join("") || "<p>Per il tuo profilo non ci sono ancora funzioni.</p>"}
      <button class="go g" id="smE" style="margin-top:14px">Esci dall'account</button></div>`;
    m.querySelectorAll("[data-f]").forEach(b => b.onclick = () => { haptic(); FUNZ[b.dataset.f][3](); });
    legaSede(m, home);
    q$("#smE").onclick = async () => { haptic(); await invia(); if (inCoda() && !confirm("Ci sono quantità non ancora inviate. Restano su questo dispositivo e partono quando rientri. Esci lo stesso?")) return; fuori(); };
  }

  /* ---------- quantità del giorno ---------- */
  const chiave = (c, v) => G + "|" + c + "|" + v;
  const attesa = k => coda[k] && mia(coda[k]) ? coda[k] : null;
  const val = (c, v) => { const k = attesa(chiave(c, v)); return k ? k.x : D.Q[c + "|" + v] == null ? null : D.Q[c + "|" + v]; };
  const nota = c => { const k = attesa(chiave(c, "nota")); return k ? k.x : D.N[c] || ""; };
  const fatto = c => D.voci.some(v => val(c.id, v.id) != null);
  function leggi(j){ const Q = {}, P = {}, N = {}; let ult = null; j.q.forEach(r => { Q[r.c + "|" + r.v] = r.q; }); j.pq.forEach(r => P[r.c + "|" + r.v] = r.q); j.note.forEach(r => N[r.c] = r.t); const k = sede(), C = j.clienti.filter(c => inSede(c.s)), id = new Set(C.map(c => c.id)); j.q.forEach(r => { if (id.has(r.c) && (!ult || r.at > ult.at)) ult = r; });
    if (k == null && SEDI().length > 1){ const o = s => { const i = SEDI().findIndex(x => x.id === s); return i < 0 ? 999 : i; }; C.sort((a, b) => o(a.s) - o(b.s)); }   // tutte: raccolti per sede
    const PS = j.precs || {}, prec = k == null ? j.prec : PS[k] || null; if (j.precs) j.clienti.forEach(c => { if (PS[c.s || 0] !== prec) j.voci.forEach(v => { delete P[c.id + "|" + v.id]; }); });   // solo i numeri di quel giorno
    return { voci: j.voci, clienti: C, prec, Q, P, N, ult }; }
  async function apriGiorno(g, zitto){
    const n = ++nCar; if (!zitto){ invia(); G = g; D = null; pag = "giorno"; cerca = ""; disegna(); }
    let j = null; try{ j = await chiama("smr_giorno", { p_token: S.token, p_giorno: g }); rete = true; }catch(e){ rete = false; }
    if (n !== nCar || !box || pag !== "giorno" || G !== g) return;
    if (j && j.errore === "non_autorizzato") return fuori("Accesso scaduto o profilo tolto: entra di nuovo.");
    if (!j || !j.ok){ if (!zitto){ q$("#smC").innerHTML = `<p>Non riesco a leggere le quantità: controlla la connessione.</p><button class="go">Riprova</button>`; q$("#smC .go").onclick = () => apriGiorno(g); } else riga(); return; }
    // mentre si scrive non si ridisegna: il campo perderebbe il cursore
    const f = document.activeElement; if (zitto && box.contains(f) && /INPUT/.test(f.tagName)) return;
    const y = q$("main").scrollTop; D = leggi(j); elenco(); if (zitto) q$("main").scrollTop = y;
  }
  function disegna(){
    const m = telaio(puo("quantita") ? "Quantità clienti" : "Quantità del giorno", "", home);
    m.innerHTML = `${barraSede()}<div class="gg"><button id="smA" aria-label="Giorno prima">${ic(I.su)}</button><label><span>${dire(G)}</span><input type="date" id="smD" value="${G}" aria-label="Scegli il giorno"></label><button id="smB" aria-label="Giorno dopo">${ic(I.giu)}</button></div><div id="smC"><p>Leggo le quantità…</p></div>`;
    legaSede(m, () => apriGiorno(G)); q$("#smA").onclick = () => { haptic(); apriGiorno(piu(G, -1)); }; q$("#smB").onclick = () => { haptic(); apriGiorno(piu(G, 1)); };
    q$("#smD").onclick = e => { try{ e.target.showPicker(); }catch(x){} }; q$("#smD").onchange = e => { if (e.target.value) apriGiorno(e.target.value); };
  }
  // guardando tutte le sedi i clienti stanno sotto il nome della loro
  const gruppi = C => sede() != null || SEDI().length < 2 ? [["", C]] : [...new Set(C.map(c => c.s))].map(s => [nomeSede(s), C.filter(c => c.s === s)]);
  function elenco(){
    const C = D.clienti, V = D.voci, el = puo("elenchi"), RO = !puo("quantita"), piuv = V.length > 1;
    const vuoti = D.prec && !RO ? C.filter(c => c.on && !fatto(c) && V.some(v => v.on && D.P[c.id + "|" + v.id] != null)).length : 0;
    const f0 = q$("footer"); if (f0) f0.remove();
    if (!C.length){ q$("#smC").innerHTML = `<p>${sede() == null ? "Non c'è ancora nessun cliente." : `A ${esc(nomeSede(sede()))} non c'è ancora nessun cliente.`} Aggiungili una volta sola: li ritrovi ogni giorno, con la quantità da scrivere.</p>${el ? `<button class="go">Aggiungi i clienti</button>` : ""}`; if (el) q$("#smC .go").onclick = () => { haptic(); elenchi(); }; return; }
    q$("#smC").innerHTML = `<div class="st" aria-live="polite"></div>
      <div class="az">${vuoti ? `<button id="smCp">Copia i vuoti da ${dire(D.prec, 1)}</button>` : ""}${el ? `<button id="smEl">Clienti e voci</button>` : ""}</div>
      ${C.length > 8 ? `<label style="margin-bottom:10px"><input id="smS" type="search" placeholder="Cerca un cliente" aria-label="Cerca un cliente" value="${esc(cerca)}" style="margin:0"></label>` : ""}
      <div class="tt">${gruppi(C).map(([h, L]) => `${h ? `<h4>${esc(h)}</h4>` : ""}<div class="li">${L.map(c => { const t = nota(c.id); return `<div class="cl" data-c="${c.id}"><div class="nm"><b>${esc(c.n)}</b>${RO ? (t ? `<small>${esc(t)}</small>` : "") : `<button class="${t ? "on" : ""}" data-n>${t ? esc(t) : "Aggiungi nota"}</button>`}</div>
        <div class="qs">${V.map(v => { const x = val(c.id, v.id), p = D.P[c.id + "|" + v.id]; return `<label>${piuv ? esc(v.n) : ""}<input data-v="${v.id}"${RO ? " readonly" : ""} inputmode="decimal" autocomplete="off" maxlength="10" enterkeyhint="next" aria-label="${esc(v.n)}, ${esc(c.n)}" class="${x != null ? "ok" : ""}" value="${x != null ? num(x).replace(/\./g, "") : ""}" placeholder="${p != null && !RO ? num(p) : "–"}"></label>`; }).join("")}</div></div>`; }).join("")}</div>`).join("")}</div>
      ${D.prec && !RO ? `<p style="margin-top:12px;font-size:14.5px">I numeri in grigio sono quelli di ${dire(D.prec)}: solo un promemoria, non contano finché non li scrivi o li copi.</p>` : ""}`;
    const f = document.createElement("footer"); box.appendChild(f); riga(); filtra();
    if (vuoti) q$("#smCp").onclick = copia; if (el) q$("#smEl").onclick = () => { haptic(); elenchi(); };
    if (q$("#smS")) q$("#smS").oninput = e => { cerca = e.target.value; filtra(); };
    const li = q$(".tt");
    li.oninput = e => { const i = e.target; if (!i.dataset.v || RO) return; const s = i.value.trim().replace(",", "."), ok = s === "" || /^\d{1,6}(\.\d{0,2})?$/.test(s); i.classList.toggle("bad", !ok); if (!ok) return;
      const x = s === "" ? null : Number(s); i.classList.toggle("ok", x != null); metti(i.closest(".cl").dataset.c, i.dataset.v, x); };
    li.addEventListener("focusin", e => { if (e.target.dataset.v) e.target.select(); });
    li.onkeydown = e => { if (e.key !== "Enter") return; if (e.target.dataset.v){ e.preventDefault(); const L = [...li.querySelectorAll(".cl:not(.hid) [data-v]")], k = L[L.indexOf(e.target) + 1]; if (k) k.focus(); else e.target.blur(); } };
    li.addEventListener("focusout", e => { if (e.target.classList.contains("bad")){ const i = e.target, x = val(i.closest(".cl").dataset.c, i.dataset.v); i.value = x == null ? "" : num(x).replace(/\./g, ""); i.classList.remove("bad"); i.classList.toggle("ok", x != null); toast("Scrivi solo un numero, per esempio 25"); } });
    li.onclick = e => { const b = e.target.closest("[data-n]"); if (b) scriviNota(b); };
  }
  function filtra(){ const k = cerca.trim().toLowerCase(); D.clienti.forEach(c => { const r = q$(`.cl[data-c="${c.id}"]`); if (r) r.classList.toggle("hid", !!k && !c.n.toLowerCase().includes(k)); }); box.querySelectorAll(".tt h4").forEach(h => { const v = !h.nextElementSibling.querySelector(".cl:not(.hid)"); h.hidden = h.nextElementSibling.hidden = v; }); }
  function scriviNota(b){ const r = b.closest(".cl"), c = r.dataset.c; if (r.querySelector(".nt")) return; const i = document.createElement("input"); i.className = "nt"; i.maxLength = 300; i.value = nota(c); i.placeholder = "Nota per questo giorno"; i.setAttribute("aria-label", "Nota"); r.appendChild(i); i.focus();
    i.oninput = () => metti(c, "nota", i.value); i.onkeydown = e => { if (e.key === "Enter") i.blur(); };
    i.onblur = () => { const t = i.value.trim(); b.textContent = t || "Aggiungi nota"; b.className = t ? "on" : ""; i.remove(); }; }
  function copia(){ haptic(); let n = 0; D.clienti.filter(c => c.on && !fatto(c)).forEach(c => { let s = 0; D.voci.filter(v => v.on).forEach(v => { const p = D.P[c.id + "|" + v.id]; if (p != null){ metti(c.id, v.id, p); s = 1; } }); n += s; }); elenco(); toast(n === 1 ? "Copiato 1 cliente: controlla la quantità" : `Copiati ${n} clienti: controlla le quantità`); }
  // riga di stato e totali
  function riga(){
    if (!D || pag !== "giorno") return; const s = q$(".st"), f = q$("footer"); if (!s || !f) return; const n = D.clienti.filter(fatto).length, a = inCoda();
    s.innerHTML = `<span><b>${n} di ${D.clienti.length}</b> clienti scritti</span>` + (a ? (rete ? "<span>Salvo…</span>" : `<span class="ko">Senza rete: ${a} da inviare</span>`) : stato ? `<span>${stato}</span>` : D.ult ? `<span>Ultima modifica ${new Date(D.ult.at).toLocaleString("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Rome" })} · ${esc(D.ult.da)}</span>` : "");
    f.innerHTML = D.voci.map(v => `<span>${D.voci.length > 1 ? esc(v.n) : "Totale " + esc(v.n)}<b>${num(D.clienti.reduce((t, c) => t + Number(val(c.id, v.id) || 0), 0))}</b></span>`).join("");
  }

  /* ---------- coda verso il server ---------- */
  function metti(c, v, x){ coda[chiave(c, v)] = { x, n: ++nSeq, u: S.nome }; salvaCoda(); riga(); clearTimeout(tInvia); tInvia = setTimeout(invia, 700); }
  async function invia(){
    clearTimeout(tInvia); if (inviando || !S) return; const L = Object.entries(coda).filter(([, r]) => mia(r)).slice(0, 500); if (!L.length) return;
    inviando = true; let j = null; const tok = S.token;
    try{ j = await chiama("smr_salva", { p_token: tok, p_righe: L.map(([k, r]) => { const [g, c, v] = k.split("|"); return v === "nota" ? { g, c, nota: r.x } : { g, c, v, q: r.x }; }) }); rete = true; }catch(e){ rete = false; }
    inviando = false;
    if (j && j.ok){
      L.forEach(([k, r]) => { const [g, c, v] = k.split("|"); if (D && g === G){ if (v === "nota") D.N[c] = r.x; else D.Q[c + "|" + v] = r.x; } if (coda[k] && coda[k].n === r.n) delete coda[k]; });   // cambiato nel frattempo = resta in coda
      salvaCoda(); stato = "Salvato alle " + new Date().toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" }); riga(); if (inCoda()) invia(); }
    else { riga(); if (j && j.errore === "non_autorizzato") fuori("Accesso scaduto o profilo tolto: entra di nuovo."); else if (j) toast("Non salvato: " + (ERR[j.errore] || "riprova")); }
  }
  // ogni 20 s: rimanda quello che manca e legge le modifiche degli altri
  function giro(){ if (!box || document.hidden || !S) return; if (inCoda()) invia(); else if (pag === "giorno" && D) apriGiorno(G, true); }
  addEventListener("online", () => invia());
  document.addEventListener("visibilitychange", () => { if (document.hidden) invia(); else giro(); });

  /* ---------- clienti e voci ---------- */
  async function elenchi(){
    invia(); pag = "elenchi"; const f = q$("footer"); if (f) f.remove(); const m = telaio("Clienti e voci", "", () => apriGiorno(G));
    const blocco = (tipo, tit, L, ph, sd) => `<h4>${tit}</h4><div class="li" data-t="${tipo}"${sd ? ` data-s="${sd}"` : ""}>${L.map(x => `<div class="ri" data-id="${x.id}"><input value="${esc(x.n)}" maxlength="${tipo === "voce" ? 40 : 80}" aria-label="Nome"><button>Togli</button></div>`).join("")}<form class="ri nu"><input maxlength="${tipo === "voce" ? 40 : 80}" placeholder="${ph}" aria-label="${ph}"><button>Aggiungi</button></form></div>`;
    // un elenco per sede; quello dei clienti senza sede c'è solo se serve
    const SC = () => SEDI().length < 2 ? [["", "Clienti"]] : sede() != null ? [[sede(), "Clienti di " + esc(nomeSede(sede()))]] : SEDI().map(x => [x.id, esc(x.n)]).concat(D.clienti.some(c => c.on && c.s == null) ? [[0, "Senza sede"]] : []);
    const pinta = () => { m.innerHTML = `<div>${SC().map(([s, t]) => blocco("cliente", t, D.clienti.filter(c => c.on && (s === "" || (c.s == null ? 0 : c.s) === s)), "Nuovo cliente", s)).join("")}${blocco("voce", "Voci da contare", D.voci.filter(v => v.on), "Nuova voce, per esempio Colazioni")}
        <p style="margin-top:14px;font-size:14.5px">Per cambiare un nome toccalo e riscrivilo. Togliendo un cliente o una voce, i giorni già scritti restano.</p></div>`;
      m.querySelectorAll(".li").forEach(li => { const tipo = li.dataset.t, L = tipo === "cliente" ? D.clienti : D.voci;
        li.querySelector("form").onsubmit = async e => { e.preventDefault(); const i = e.target.querySelector("input"), n = i.value.trim(); if (!n) return i.focus(); if (await manda(tipo, null, n, true, false, Number(li.dataset.s) || null)){ const k = m.querySelector(`[data-t="${tipo}"]${li.dataset.s ? `[data-s="${li.dataset.s}"]` : ""} form input`); if (k) k.focus(); } };
        li.querySelectorAll("[data-id]").forEach(r => { const x = L.find(o => o.id === Number(r.dataset.id)), i = r.querySelector("input");
          i.onkeydown = e => { if (e.key === "Enter") i.blur(); };
          i.onchange = async () => { const n = i.value.trim(); if (!n || !(await manda(tipo, x.id, n, true, true))) i.value = x.n; else x.n = n; };
          r.querySelector("button").onclick = () => { if (confirm(`Togliere «${x.n}» dall'elenco? I giorni già scritti restano.`)) manda(tipo, x.id, x.n, false); }; }); }); };
    const manda = async (tipo, id, n, on, fermo, sd) => { let j = null; try{ j = await chiama("smr_elenco_set", { p_token: S.token, p_tipo: tipo, p_id: id, p_nome: n, p_attivo: on }); }catch(e){}
      if (!j || !j.ok){ if (j && j.errore === "non_autorizzato") fuori("Accesso scaduto o profilo tolto: entra di nuovo."); else toast(j ? ERR[j.errore] || "Non salvato, riprova." : "Non salvato: controlla la connessione."); return false; }
      if (sd && S.sede == null) await fai("smr_cliente_sede", { p_id: j.id, p_sede: sd });
      haptic(); if (!fermo) await rileggi(); return true; };
    const rileggi = async () => { try{ const j = await chiama("smr_giorno", { p_token: S.token, p_giorno: G }); if (pag !== "elenchi" || !box || !j.ok) return; const y = m.scrollTop; D = leggi(j); pinta(); m.scrollTop = y; }catch(e){ toast("Salvato, ma non riesco a rileggere l'elenco."); } };
    pinta();
  }
  /* ---------- persone e accessi ---------- */
  const nega = j => { if (j && j.errore === "non_autorizzato"){ fuori("Accesso scaduto o profilo tolto: entra di nuovo."); return true; } return false; };
  // legge dal server e disegna; senza rete spiega e offre di riprovare
  async function pagina(nome, tit, fn, b, disegna){ pag = nome; const f = q$("footer"); if (f) f.remove(); const m = telaio(tit, "", home); m.innerHTML = "<p>Un momento…</p>"; let j = null; try{ j = await chiama(fn, { p_token: S.token, ...b }); }catch(e){} if (!box || pag !== nome || !m.isConnected || nega(j)) return;
    if (!j || !j.ok){ m.innerHTML = `<p>Non riesco a leggere i dati: controlla la connessione.</p><button class="go">Riprova</button>`; m.querySelector("button").onclick = () => pagina(nome, tit, fn, b, disegna); return; } disegna(m, j); }
  async function fai(fn, b){ let j = null; try{ j = await chiama(fn, { p_token: S.token, ...b }); }catch(e){} if (nega(j)) return null; if (!j || !j.ok){ toast(j ? ERR[j.errore] || "Non salvato, riprova." : "Non salvato: controlla la connessione."); return null; } haptic(); return j; }
  function persone(){ pagina("persone", "Persone e accessi", "smr_persone", {}, (m, j) => {
    const L = j.persone.map(p => ({ ...p, tipo: "profilo" })).concat(j.inviti.map(p => ({ ...p, tipo: "invito" }))), gr = Object.keys(RUOLI).map(k => [k, L.filter(p => p.r === k && (p.s == null || p.r === "admin" || inSede(p.s)))]);
    m.innerHTML = `<div>${barraSede()}<button class="go" id="smN">Aggiungi una persona</button>${gr.map(([k, G]) => `<h4>${RUOLI[k]}</h4><p style="margin-bottom:8px;font-size:14.5px">${COSA[k]}</p>${G.length ? `<div class="li">${G.map(p => `<button class="rg" data-i="${L.indexOf(p)}"><span>${esc(p.n)}<small>${p.tipo === "profilo" ? `@${esc(p.id)}${p.ti ? " · " + esc(p.ti) : ""}` : "Da attivare: manca il nome utente"}${p.r === "admin" || SEDI().length < 2 ? "" : " · " + (p.s == null ? "tutte le sedi" : esc(nomeSede(p.s)))}</small></span>${ic(I.giu)}</button>`).join("")}</div>` : `<p style="font-size:14.5px">Nessuno per ora.</p>`}`).join("")}</div>`;
    legaSede(m, persone); m.querySelector("#smN").onclick = () => { haptic(); persona(null, j.capo); }; m.querySelectorAll("[data-i]").forEach(b => b.onclick = () => { haptic(); persona(L[b.dataset.i], j.capo); }); }); }
  function persona(p, capo){
    pag = "persona"; const m = telaio(p ? esc(p.n) : "Nuova persona", "", persone), chiusa = p && (p.id === "tropss" || (p.r === "admin" && !capo)), R = Object.keys(RUOLI).filter(k => capo || k !== "admin");
    if (chiusa){ m.innerHTML = `<p>${RUOLI[p.r]}. ${p.id === "tropss" ? "Questo account ha sempre tutte le funzioni." : ERR.solo_tropss}</p>`; return; }
    const att = !p || p.tipo === "invito";   // non ancora attiva: si attiva scrivendo il suo nome utente clickVenice
    m.innerHTML = `<div><label>Nome<input id="smU" maxlength="60" autocomplete="off" value="${esc(p ? p.n : "")}"></label><label>Tipo<select id="smR">${R.map(k => `<option value="${k}"${(p ? p.r : "trasportatore") === k ? " selected" : ""}>${RUOLI[k]}</option>`).join("")}</select></label><p id="smCo"></p>${SEDI().length ? `<label id="smSl">Sede<select id="smSd">${p ? "" : `<option value="x">Scegli</option>`}${sceltaSede(p ? p.s : sede(), "Tutte le sedi")}</select></label>` : ""}
      ${att ? `<label>Nome utente clickVenice<input id="smK" maxlength="21" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="@nomeutente"></label><p style="font-size:14.5px">La persona crea il suo account su clickVenice e ti dice il nome utente. Se non ce l'hai ancora lascia vuoto: resta in elenco, da attivare.</p>` : `<p>Entra con l'account clickVenice @${esc(p.id)}.</p>`}
      <button class="go" id="smOk"></button>${p ? `<button class="go g" id="smT" style="margin-top:10px;color:var(--ro)">${att ? "Togli dall'elenco" : "Togli l'accesso"}</button>` : ""}</div>`;
    const sel = q$("#smR"), k = q$("#smK"), ok = q$("#smOk"), nomeU = () => k ? k.value.trim().replace(/^@+/, "") : "", co = () => { q$("#smCo").textContent = COSA[sel.value] + "."; if (q$("#smSl")) q$("#smSl").hidden = sel.value === "admin"; ok.textContent = nomeU() ? "Attiva" : p ? "Salva" : "Aggiungi"; }; co(); sel.onchange = co; if (k) k.oninput = co;
    // prima la sede, poi il resto: così nessuno diventa attivo vedendo più del dovuto
    const vs = () => { const s = q$("#smSd"); return !s || sel.value === "admin" ? null : s.value === "x" ? "x" : s.value ? Number(s.value) : null; };
    const conSede = (tipo, id, s) => !SEDI().length ? true : fai("smr_persona_sede", { p_tipo: tipo, p_id: String(id), p_sede: s });
    const manda = on => fai("smr_persona_set", { p_tipo: p ? p.tipo : "invito", p_id: p ? String(p.id) : null, p_nome: q$("#smU").value.trim(), p_ruolo: sel.value, p_attivo: on });
    ok.onclick = async () => { const n = q$("#smU").value.trim(), u = nomeU(); if (!n) return q$("#smU").focus(); if (vs() === "x"){ toast("Scegli la sede"); return q$("#smSd").focus(); } if (u && !confirm(`Attivare @${u} per ${n}, ${RUOLI[sel.value].toLowerCase()}? Chi usa quell'account potrà entrare.`)) return;
      ok.disabled = true; const s = vs(); let j = null, id = p && p.id;
      if (p ? await conSede(p.tipo, id, s) : (j = await manda(true)) && await conSede("invito", id = j.id, s)) j = u ? await fai("smr_persona_attiva", { p_invito: Number(id), p_nome: n, p_ruolo: sel.value, p_clickname: u }) : p ? await manda(true) : j;
      else if (j) { toast("Aggiunta, ma senza sede: riaprila e riprova."); j = null; }
      if (!j && !p && id){ persone(); return; } if (pag !== "persona") return; ok.disabled = false; if (j){ toast(u ? `${n} è attivo` : "Salvato"); persone(); } };
    if (q$("#smT")) q$("#smT").onclick = async () => { haptic(); if (!confirm(att ? `Togliere ${p.n} dall'elenco?` : `Togliere l'accesso a ${p.n}? Il suo account clickVenice resta.`)) return; q$("#smU").value = p.n; sel.value = p.r; if (await manda(false)) persone(); }; }

  /* ---------- clienti e contatti ---------- */
  function contatti(){ pagina("contatti", "Clienti e contatti", "smr_giro_info", { p_giorno: oggi() }, (m, j) => {
    const C = j.clienti.filter(c => S.sede != null ? c.s === S.sede : inSede(c.s));
    m.innerHTML = `<div>${barraSede()}${j.mancano.length ? `<p>Nei giri ci sono clienti che qui mancano: ${j.mancano.map(esc).join(", ")}.</p><button class="go" id="smN" style="margin-bottom:16px">Aggiungili</button>` : ""}<p>Referente e telefono servono a chi guida per avvisare di un ritardo.</p>${C.length ? `<div class="li">${C.map((c, i) => `<button class="rg" data-i="${i}"><span>${esc(c.n)}${sede() == null && SEDI().length > 1 ? `<small>${esc(nomeSede(c.s))}</small>` : ""}<small>${[c.ref, c.tel].filter(Boolean).map(esc).join(" · ") || "Manca il telefono"}</small></span>${ic(I.giu)}</button>`).join("")}</div>` : "<p>Non c'è ancora nessun cliente.</p>"}</div>`;
    legaSede(m, contatti); if (q$("#smN")) q$("#smN").onclick = async () => { if (await fai("smr_clienti_dai_giri", {})) contatti(); }; m.querySelectorAll("[data-i]").forEach(b => b.onclick = () => { haptic(); contatto(C[b.dataset.i]); }); }); }
  function contatto(c){ pag = "contatto"; const m = telaio(esc(c.n), "", contatti);
    m.innerHTML = `<div><label>Referente<input id="smU" maxlength="60" autocomplete="off" value="${esc(c.ref || "")}"></label><label>Telefono<input id="smP" type="tel" maxlength="20" autocomplete="off" value="${esc(c.tel || "")}"></label><label>Nome nei giri<input id="smK" maxlength="80" autocomplete="off" value="${esc(c.g || "")}"></label><p style="font-size:14.5px">Il nome nei giri collega questo cliente alle tappe e alle quantità: cambialo solo se nel programma è scritto in un altro modo.</p>${S.sede == null && SEDI().length > 1 ? `<label>Sede<select id="smSd">${c.s == null ? `<option value="">Scegli</option>` : ""}${SEDI().map(x => `<option value="${x.id}"${x.id === c.s ? " selected" : ""}>${esc(x.n)}</option>`).join("")}</select></label>` : ""}<button class="go">Salva</button></div>`;
    m.querySelector(".go").onclick = async () => { const sd = q$("#smSd") && Number(q$("#smSd").value); if (sd && sd !== c.s && !(await fai("smr_cliente_sede", { p_id: c.id, p_sede: sd }))) return; if (await fai("smr_contatto_set", { p_id: c.id, p_referente: q$("#smU").value, p_tel: q$("#smP").value, p_giro: q$("#smK").value })){ toast("Salvato"); contatti(); } }; }

  /* ---------- polybox dai clienti ---------- */
  function polybox(){ pagina("polybox", "Polybox dai clienti", "smr_polybox", {}, (m, j) => {
    const L = j.clienti.filter(c => inSede(c.s)).sort((a, b) => b.saldo - a.saldo || a.c.localeCompare(b.c)), tot = L.reduce((s, c) => s + Math.max(0, c.saldo), 0), nomi = new Set(L.map(c => c.c.toLowerCase())); j.giorni = j.giorni.filter(x => nomi.has(x.c.toLowerCase())); const G = [...new Set(j.giorni.map(x => x.g))];
    m.innerHTML = `<div>${barraSede()}<p><b style="color:var(--t)">${num(tot)} polybox dai clienti.</b> Consegnati meno ritirati, partendo dall'ultimo conteggio. Tocca un cliente per scrivere quanti ne ha davvero.</p><div class="li">${L.map((c, i) => `<button class="rg" data-i="${i}"><span>${esc(c.c)}<small>${c.saldo < 0 ? "Ne ha resi più di quelli segnati: conta i suoi e correggi" : c.conta == null ? "Mai contati" : `Contati ${num(c.conta)} il ${new Date(c.conta_at).toLocaleDateString("it-IT", { day: "numeric", month: "long", timeZone: "Europe/Rome" })}`}</small></span><b${c.saldo < 0 ? ` style="color:var(--ro)"` : ""}>${num(c.saldo)}</b></button>`).join("")}</div>
      ${G.length ? G.map(g => `<h4>${dire(g)}</h4><div class="li">${j.giorni.filter(x => x.g === g).map(x => `<div class="rg"><span>${esc(x.c)}<small>${num(x.d)} consegnati, ${num(x.r)} ritirati</small></span></div>`).join("")}</div>`).join("") : ""}</div>`;
    legaSede(m, polybox); m.querySelectorAll("[data-i]").forEach(b => b.onclick = () => { haptic(); contaBox(L[b.dataset.i]); }); }); }
  function contaBox(c){ pag = "conta"; const m = telaio(esc(c.c), "", polybox); m.innerHTML = `<form><p>Quanti polybox ha adesso questo cliente? Da qui in poi si contano le consegne e i ritiri.</p><label>Polybox<input id="smU" inputmode="numeric" maxlength="4" autocomplete="off" value="${Math.max(0, Math.round(c.saldo))}"></label><button class="go">Salva il conteggio</button></form>`;
    m.querySelector("form").onsubmit = async e => { e.preventDefault(); const v = q$("#smU").value.trim(); if (!/^\d{1,4}$/.test(v)) return toast("Scrivi solo un numero, per esempio 12"); if (await fai("smr_polybox_conta_set", { p_cliente: c.c, p_n: Number(v) })){ toast("Salvato"); polybox(); } }; }
  /* ---------- sedi: i nomi stanno solo nel database ---------- */
  function sedi(){ pagina("sedi", "Sedi", "smr_sedi_lista", {}, (m, j) => {
    const q = (n, u, p) => n === 1 ? "1 " + u : n + " " + p; S.sedi = j.sedi.map(x => ({ id: x.id, n: x.n })); store.set("ln_smr", S);
    m.innerHTML = `<div><p>Ogni sede ha i suoi clienti, le sue persone e i suoi giri. Chi è di una sede vede solo quella; gli amministratori le vedono tutte.</p><div class="li">${j.sedi.map((x, i) => `<button class="rg" data-i="${i}"><span>${esc(x.n)}<small>${[q(x.c, "cliente", "clienti"), q(x.p, "persona", "persone"), q(x.g, "giro normale", "giri normali")].join(" · ")}</small></span>${ic(I.giu)}</button>`).join("")}<form class="ri nu"><input maxlength="60" placeholder="Nuova sede" aria-label="Nuova sede"><button>Aggiungi</button></form></div></div>`;
    m.querySelector("form").onsubmit = async e => { e.preventDefault(); const n = e.target.querySelector("input").value.trim(); if (n && await fai("smr_sede_set", { p_id: null, p_nome: n, p_attivo: true })) sedi(); };
    m.querySelectorAll("[data-i]").forEach(b => b.onclick = () => { haptic(); unaSede(j.sedi[b.dataset.i]); }); }); }
  function unaSede(x){ pag = "sede"; const m = telaio(esc(x.n), "", sedi), va = f => { haptic(); store.set("ln_smr_sede", x.id); f(); };
    m.innerHTML = `<div><form><label>Nome<input id="smU" maxlength="60" autocomplete="off" value="${esc(x.n)}"></label><button class="go">Salva il nome</button></form><h4>In questa sede</h4><div class="li"><button class="rg" data-v="q"><span>Quantità clienti</span>${ic(I.giu)}</button><button class="rg" data-v="c"><span>Clienti e contatti<small>${x.c}</small></span>${ic(I.giu)}</button><button class="rg" data-v="p"><span>Persone<small>${x.p}</small></span>${ic(I.giu)}</button>${window.GIRO ? `<button class="rg" data-v="g"><span>Programma dei giri</span>${ic(I.giu)}</button>` : ""}</div><button class="go g" id="smT" style="margin-top:24px;color:var(--ro)">Togli la sede</button></div>`;
    const V = { q: () => apriGiorno(oggi()), c: contatti, p: persone, g: () => GIRO.programma() }; m.querySelectorAll("[data-v]").forEach(b => b.onclick = () => va(V[b.dataset.v]));
    m.querySelector("form").onsubmit = async e => { e.preventDefault(); const n = q$("#smU").value.trim(); if (n && await fai("smr_sede_set", { p_id: x.id, p_nome: n, p_attivo: true })){ toast("Salvato"); sedi(); } };
    q$("#smT").onclick = async () => { haptic(); if (confirm(`Togliere la sede «${x.n}»?`) && await fai("smr_sede_set", { p_id: x.id, p_nome: x.n, p_attivo: false })){ toast("Sede tolta"); sedi(); } }; }
  // link d'invito: …/#smr=CODICE (dopo il #, così il codice non finisce nei registri del sito)
  { const k = /[#&]smr=([A-Z0-9]{10})\b/i.exec(location.hash || ""); if (k){ history.replaceState(null, "", location.pathname + location.search); setTimeout(() => { apri(); invito(k[1].toUpperCase()); }, 600); } }
  // dopo una ricarica (dove.js): la pagina aperta, o l'elenco da cui si era partiti; solo se è lo stesso account e può ancora vederla
  const PAG = { giorno: ["giorno"], elenchi: ["giorno"], persone: ["persone", "persone"], persona: ["persone", "persone"], codice: ["persone", "persone"], polybox: ["polybox", "polybox"], conta: ["polybox", "polybox"], contatti: ["contatti", "clienti"], contatto: ["contatti", "clienti"], sedi: ["sedi", "sedi"], sede: ["sedi", "sedi"] };
  const dove = () => box ? { p: (PAG[pag] || ["home"])[0], g: G, u: S && S.nome } : null;
  function vai(d){ apri(); if (!S || S.nome !== d.u) return; const f = (Object.values(PAG).find(x => x[0] === d.p) || [])[1]; if (f && !puo(f)) return;
    if (d.p === "giorno" && /^\d{4}-\d\d-\d\d$/.test(d.g) && (puo("quantita") || puo("vedi"))) apriGiorno(d.g); else if (d.p === "persone") persone(); else if (d.p === "polybox") polybox(); else if (d.p === "contatti") contatti(); else if (d.p === "sedi") sedi(); }
  window.SMR = { apri, dove, vai, sede, SEDI, nomeSede, barraSede, legaSede };   // le sedi servono anche a giro.js
})();
