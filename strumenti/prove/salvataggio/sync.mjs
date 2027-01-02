// due dispositivi, stesso account, codice vero di app.js, server finto come utente_sync_set
import fs from "fs"; import vm from "vm";
const src = fs.readFileSync(new URL("../../../app.js", import.meta.url),"utf8"), a = src.indexOf("const SYNC_KEYS ="), b = src.indexOf("})();", a) + 5, code = src.slice(a,b);
let srv = null, T = 1000;
const rpc = async (n,x) => n.endsWith("get") ? (srv ? {ok:true,at:srv.at,data:srv.data} : {ok:true,at:0}) : (srv = {at: ++T, data: x.p_data}, {ok:true, at: T});
function dev(nome, init){ const m = new Map(Object.entries(init)), st = o => ({getItem:k=>o.has(k)?o.get(k):null,setItem:(k,v)=>o.set(k,String(v)),removeItem:k=>o.delete(k)});
  const c = {PROFILE:{clickname:"prova"},rpc,localStorage:st(m),sessionStorage:st(new Map()),store:{set(k,v){m.set(k,JSON.stringify(v))}},setTimeout:()=>0,clearTimeout(){},setInterval(){},document:{addEventListener(){}},location:{reload(){}},Date,console};
  vm.createContext(c); vm.runInContext(code+";this.pull=syncPull;this.push=syncPush;",c); return {c, schei:()=>m.get("ln_gtv_schei")}; }
const A = dev("telefono",{ln_gtv_schei:"1000"}); await A.c.pull();
const B = dev("altro sito",{}); await B.c.pull(); await A.c.pull();
console.log("inizio", A.schei(), B.schei());
A.c.store.set("ln_gtv_schei", 6000); await A.c.push(); console.log("A guadagna 5000, server:", srv.data.ln_gtv_schei);
B.c.store.set("ln_night", 1); await B.c.push(); console.log("B (rimasto aperto) cambia solo giorno/notte, server:", srv.data.ln_gtv_schei);
await A.c.pull(); console.log("A riapre il gioco:", A.schei());
