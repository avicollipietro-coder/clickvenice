#!/usr/bin/env python3
"""gtvenice/calli.json: nomi di calli, campi, fondamente e strade (© OpenStreetMap contributors, ODbL).
Uso: calli.py <file>: [[nome, highway, area 0/1, "lat lng lat lng …" in 1e-5 gradi], …] (domanda Overpass: highway con name, place=square con name).
Uscita: n = nomi, l = [indice del nome, area 0/1, differenze di lat, lng in 1e-5 gradi]."""
import sys, json, re, os, math
from collections import Counter
t = open(sys.argv[1]).read()
if t.startswith('{"result"'):
    t = json.loads(t)["result"]; t = t[t.index('[{"j":') if '[{"j":' in t else t.index('['):]; t = json.JSONDecoder().raw_decode(t)[0]; t = t[0]["j"]
else: t = json.loads(t)
def dp(P, e):
    if len(P) < 3: return P
    (ay, ax), (by, bx) = P[0], P[-1]; ky, kx = 1.11, .78; dx, dy = (bx-ax)*kx, (by-ay)*ky; L = dx*dx+dy*dy; m, k = 0, 0
    for i in range(1, len(P)-1):
        x, y = (P[i][1]-ax)*kx, (P[i][0]-ay)*ky; s = max(0, min(1, (x*dx+y*dy)/L)) if L else 0; d = math.hypot(x-dx*s, y-dy*s)
        if d > m: m, k = d, i
    return dp(P[:k+1], e)[:-1] + dp(P[k:], e) if m > e else [P[0], P[-1]]
VIA = re.compile(r"^(autostrada|raccordo|svincolo|tangenziale|A\d|SS|SP|linea|ACTV|\d+$)", re.I)
N, L, seen = {}, [], set()
for n, h, a, g in t:
    n = re.sub(r"\s+", " ", (n or "").strip())
    if not n or not g or h in ("platform", "proposed", "construction", "bus_stop", "elevator") or VIA.match(n): continue
    v = list(map(int, g.split())); P = list(zip(v[::2], v[1::2]))
    if len(P) < 2: continue
    chiusa = P[0] == P[-1] and len(P) > 3
    area = int(chiusa and (a or h == "sq" or (h in ("pedestrian", "footway") and re.match(r"(camp|corte|piazz|cortile|sotoportego e corte)", n, re.I) is not None)))
    P = dp(P, 1.0) if not chiusa else dp(P[:len(P)//2+1], 1.0)[:-1] + dp(P[len(P)//2:], 1.0)
    k = (n, tuple(P))
    if k in seen: continue
    seen.add(k); d, y, x = [], 0, 0
    for p in P: d += [p[0]-y, p[1]-x]; y, x = p
    L.append([N.setdefault(n, len(N)), area, d])
out = os.path.join(os.path.dirname(__file__), "../../gtvenice/calli.json")
json.dump({"n": list(N), "l": L}, open(out, "w"), ensure_ascii=False, separators=(",", ":"))
print(len(N), "nomi", len(L), "tratti", sum(a for _, a, _ in L), "campi", os.path.getsize(out)//1024, "KB"); print(Counter(n.split()[0] for n in N).most_common(45))
