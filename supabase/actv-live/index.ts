// deno-lint-ignore-file
/* Posizioni VERE dei battelli ACTV (14.3): legge il flusso ufficiale GTFS-Realtime di ACTV e lo dà all'app in JSON.
   Il telefono non può leggerlo da solo (il server ACTV non accetta richieste da altri siti). Nessun calcolo: solo quello che manda ACTV.
   battelli = [lat, lng, direzione, null, linea, null, id mezzo, età in secondi, id fermata, numero corsa, posto nella corsa (1 = capolinea), nome del mezzo] */
const FONTE = "https://tpl.actv.it/nav/GTFSRT/vehiclePositions", OGNI = 8000;
const td = new TextDecoder();
function leggi(b: Uint8Array): [number, any][] {   // protobuf: elenco [campo, valore]
  const o: [number, any][] = []; let i = 0; const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const vi = () => { let r = 0, m = 1; for (;;) { if (i >= b.length) throw new Error("dati tagliati"); const x = b[i++]; r += (x & 127) * m; if (!(x & 128)) return r; m *= 128; } };
  while (i < b.length) { const k = vi(), f = Math.floor(k / 8), w = k & 7;
    if (w === 0) o.push([f, vi()]);
    else if (w === 1) { o.push([f, dv.getFloat64(i, true)]); i += 8; }
    else if (w === 5) { o.push([f, dv.getFloat32(i, true)]); i += 4; }
    else if (w === 2) { const n = vi(); o.push([f, b.subarray(i, i + n)]); i += n; }
    else throw new Error("formato"); }
  return o;
}
const val = (m: [number, any][], f: number) => { const x = m.find((a) => a[0] === f); return x ? x[1] : null; };
const sub = (m: [number, any][], f: number) => { const x = val(m, f); return x ? leggi(x) : []; };
const txt = (m: [number, any][], f: number) => { const x = val(m, f); return x ? td.decode(x) : ""; };

let ultimo: { t: number; j: string } | null = null, corsa: Promise<void> | null = null;
async function aggiorna() {
  const r = await fetch(FONTE, { signal: AbortSignal.timeout(9000), headers: { "user-agent": "VeniceMaps (venicemaps.it)" } });
  if (!r.ok) throw new Error("ACTV " + r.status);
  const m = leggi(new Uint8Array(await r.arrayBuffer())), ora = Date.now() / 1000, L: unknown[] = [];
  for (const [f, e] of m) { if (f !== 2) continue;
    const ve = sub(leggi(e), 4), t = sub(ve, 1), p = sub(ve, 2), d = sub(ve, 8), la = val(p, 1), lo = val(p, 2);
    if (!(la > 45 && la < 46 && lo > 12 && lo < 13)) continue;
    const at = Number(val(ve, 5)) || ora, eta = Math.max(0, Math.round(ora - at)); if (eta > 300) continue;   // mezzo spento
    const br = val(p, 3);
    L.push([+la.toFixed(5), +lo.toFixed(5), br == null ? null : Math.round(br), null, txt(t, 5).replace(/_UN$/, ""), null, txt(d, 1), eta, txt(ve, 7), (txt(t, 1).match(/_(\d+_\d+)$/) || [])[1] || "", val(ve, 3) || null, txt(d, 2)]);
  }
  ultimo = { t: Date.now(), j: JSON.stringify({ at: Math.round(ora), fonte: "ACTV", battelli: L }) };
}
Deno.serve(async (req: Request) => {
  const h = { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": "*", "access-control-allow-headers": "*", "cache-control": "public, max-age=4" };
  if (req.method === "OPTIONS") return new Response("ok", { headers: h });
  if (!ultimo || Date.now() - ultimo.t > OGNI) {
    corsa ??= aggiorna().finally(() => { corsa = null; });
    try { await corsa; } catch (e) { console.error(String(e)); if (!ultimo || Date.now() - ultimo.t > 60000) return new Response(JSON.stringify({ errore: "ACTV non risponde" }), { status: 502, headers: h }); }
  }
  return new Response(ultimo!.j, { headers: h });
});
