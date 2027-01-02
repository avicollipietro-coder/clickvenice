#!/usr/bin/env python3
"""Impronte dei file dell'app per sw.js (16.3): il telefono riscarica solo i file cambiati.
  python3 strumenti/impronte.py [cartella]             scrive IMP e IMP_C in sw.js (lo fa già pagine.py)
  python3 strumenti/impronte.py [cartella] --controlla  esce con errore se non corrispondono ai file
Va fatto DOPO l'ultima modifica, prima del commit."""
import hashlib, json, pathlib, re, sys
def elenco(w, n): return json.loads(re.search(r"const " + n + r" = (\[.*?\]);", w, re.S)[1])
def calcola(R):
    w = (R / "sw.js").read_text(); D = {}
    for f in elenco(w, "SHELL") + elenco(w, "GIOCO"):
        p = R / f
        if p.is_file(): D[f] = hashlib.sha256(p.read_bytes()).hexdigest()[:12]
        else: print("manca", f)
    return w, 'const IMP_C = "%s", IMP = %s;' % (re.search(r'const C = "([^"]+)"', w)[1], json.dumps(D, ensure_ascii=False, separators=(",", ":")))
RIGA = re.compile(r"const IMP_C = .*?;(?=\n|   //)")
def scrivi(R):
    w, r = calcola(R); assert RIGA.search(w), "manca la riga IMP_C in sw.js"
    (R / "sw.js").write_text(RIGA.sub(lambda m: r, w, count=1)); print("impronte:", r.count(":"), "file")
def controlla(R): w, r = calcola(R); return r in w
if __name__ == "__main__":
    a = [x for x in sys.argv[1:] if not x.startswith("--")]; R = pathlib.Path(a[0] if a else pathlib.Path(__file__).resolve().parent.parent)
    if "--controlla" in sys.argv: ok = controlla(R); print("impronte a posto" if ok else "IMPRONTE VECCHIE: lanciare strumenti/pagine.py"); sys.exit(0 if ok else 1)
    scrivi(R)
