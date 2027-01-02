#!/usr/bin/env python3
"""sottoportici.js: dove le calli passano sotto le case (© OpenStreetMap contributors, ODbL).
Uso: sottoportici.py <osm.json> <cartella tessere z14 .pbf «x_y.pbf»>
osm.json = [[id, highway, tunnel, covered, nome, layer, level, indoor, access, area, width, maxheight, "lat lng lat lng …"], …] (Overpass, domanda nel CLAUDE.md).
Case = le stesse piante delle tessere che disegnano mappa e gioco. Passaggio = pezzo di strada a piedi che sta dentro una casa: segnato tunnel/covered, oppure non segnato
ma con la strada che continua da tutte e due le parti. Larghezza = quella della calle misurata alle due bocche."""
import sys, json, math, glob, gzip, os, re
from collections import Counter, defaultdict
import mapbox_vector_tile as mvt
from shapely.geometry import Polygon, LineString, Point, box, MultiPolygon
from shapely.ops import unary_union, substring, linemerge
from shapely.strtree import STRtree
O = (45.437, 12.335); KX = 111320 * math.cos(math.radians(O[0])); KY = 111320; N = 2 ** 14
xy = lambda la, lo: ((lo - O[1]) * KX, (la - O[0]) * KY)
# --- case
G, Z = [], []
for f in glob.glob(sys.argv[2] + "/*.pbf"):
    tx, ty = map(int, os.path.basename(f)[:-4].split("_")); r = open(f, "rb").read(); r = gzip.decompress(r) if r[:2] == b"\x1f\x8b" else r
    d = mvt.decode(r, default_options={"y_coord_down": True})
    if "transportation" not in d or "building" not in d: continue
    e = d["building"]["extent"]; P = lambda p: xy(math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * (ty + p[1] / e) / N)))), (tx + p[0] / e) / N * 360 - 180)
    a, b = P((0, e)), P((e, 0)); Z.append(box(*a, *b))
    for x in d["building"]["features"]:
        g = x["geometry"]
        for q in [g["coordinates"]] if g["type"] == "Polygon" else g["coordinates"]:
            p = Polygon([P(v) for v in q[0]], [[P(v) for v in h] for h in q[1:]]).buffer(0)
            if p.area > 4: G.append(p)
ZONA = unary_union(Z); tr = STRtree(G); vic = lambda g: unary_union([G[i] for i in tr.query(g)]) if len(tr.query(g)) else Polygon()
# --- strade a piedi
NO = [xy(45.4389, 12.3351) + (75,), xy(45.4413, 12.3209) + (150,), xy(45.43805, 12.33593) + (40,)]   # Rialto (portici.js e ponte), stazione: hanno i loro modelli
W = []; nodi = Counter()
for w in json.load(open(sys.argv[1])):
    i, hw, tu, co, nome, lay, lev, ind, acc, area, wd, mh, g = w
    if not g or ind == "yes" or area == "yes" or hw in ("corridor", "elevator") or (lev and lev not in ("0", "0;1")): continue
    v = list(map(float, g.split())); L = [xy(a, b) for a, b in zip(v[::2], v[1::2])]
    if len(L) < 2 or not ZONA.contains(Point(L[0])): continue
    try: la = float(lay or 0)
    except ValueError: la = 0
    if la >= 1 and not tu: continue
    segn = (tu and tu != "no") or (co and co not in ("no", "arcade", "colonnade", "partial")); nom = bool(nome and re.match(r"so[t]+op", nome, re.I))
    if co in ("arcade", "colonnade") and not nom: continue
    if acc in ("private", "no") and not segn: continue
    W.append((i, LineString(L), bool(segn), nom, hw, nome)); nodi.update({(round(p[0], 2), round(p[1], 2)) for p in L})
nd = lambda p: (round(p[0], 2), round(p[1], 2))
def raggio(p, n, B):   # distanza dal muro in direzione n
    h = LineString([p, (p[0] + n[0] * 3, p[1] + n[1] * 3)]).intersection(B)
    return Point(p).distance(h) if not h.is_empty else None
FER = [Point(xy(f[2], f[3])) for f in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../fermate.json')))['p']]
st = Counter(); R = []
for i, L, segn, nom, hw, nome in W:
    if any(L.distance(Point(x, y)) < r for x, y, r in NO): st["zona rifatta"] += 1; continue
    B = vic(L.buffer(5));
    if B.is_empty: continue
    Bc = B.buffer(.2, join_style=2).buffer(-.2, join_style=2); I = L.intersection(Bc); T = L.length
    for s in [I] if I.geom_type == "LineString" else getattr(I, "geoms", []):
        if s.geom_type != "LineString" or s.length < .6: continue
        a, b = sorted((L.project(Point(s.coords[0])), L.project(Point(s.coords[-1]))))
        if b - a < .6: continue
        mid = L.interpolate((a + b) / 2); prof = max(L.interpolate(a + (b - a) * k / 8).distance(B.boundary) for k in range(1, 8))
        ca, cb = a > .01, b < T - .01   # la strada esce davvero da questa parte?
        sola = [j for j in tr.query(mid) if G[j].distance(mid) < .3]; sola = bool(sola) and all(G[j].area < 950 and not any(G[h].distance(G[j]) < .5 for h in tr.query(G[j].buffer(.6)) if h not in sola) for j in sola)
        if sola and any(f.distance(mid) < 40 for f in FER): st["imbarcadero"] += 1; continue   # pontoni coperti
        if not segn:
            if not nom and (not (ca or nodi[nd(L.coords[0])] > 1) or not (cb or nodi[nd(L.coords[-1])] > 1)): st["finisce dentro"] += 1; continue
            if not nom and max((G[j].area for j in tr.query(mid) if G[j].distance(mid) < .3), default=999) < 150 and not any(G[h].distance(G[j]) < .5 for j in tr.query(mid) if G[j].distance(mid) < .3 for h in tr.query(G[j].buffer(.6)) if h != j): st["cabina"] += 1; continue   # pontoni, edicole
            if prof < (.35 if nom else .8): st["sfiora"] += 1; continue
            if b - a > (60 if nom else 22): st["lungo non segnato"] += 1; continue
        elif prof < .25: st["sfiora"] += 1; continue
        M = []
        for s0, v in ((a, -1), (b, 1)):
            for k in (.4, 1., 1.6):
                q = s0 + v * k
                if 0 <= q <= T: p = L.interpolate(q); p2 = L.interpolate(min(T, q + .1)); p1 = L.interpolate(max(0, q - .1))
                else:   # la strada è divisa proprio alla bocca: si va avanti dritti
                    e0, e1 = (L.interpolate(.5), L.interpolate(0)) if q < 0 else (L.interpolate(T - .5), L.interpolate(T)); z = e0.distance(e1) or 1; ex = -q if q < 0 else q - T
                    p1 = e1; p2 = Point(e1.x + (e1.x - e0.x) / z * .2, e1.y + (e1.y - e0.y) / z * .2); p = Point(e1.x + (e1.x - e0.x) / z * ex, e1.y + (e1.y - e0.y) / z * ex)
                dx, dy = p2.x - p1.x, p2.y - p1.y; l = math.hypot(dx, dy)
                if l < 1e-6 or Bc.contains(p): continue
                if q < 0: dx, dy = -dx, -dy
                n = (-dy / l, dx / l); u, w = raggio((p.x, p.y), n, B), raggio((p.x, p.y), (-n[0], -n[1]), B)
                if u is not None and w is not None and u + w < 4.2: M.append((u + w, (u - w) / 2))
        lar = min(3.2, max(1.3, sorted(m[0] for m in M)[len(M) // 2] - .1)) if M else 2.0; sp = sorted(m[1] for m in M)[len(M) // 2] if M else 0; sp = max(-.9, min(.9, sp))
        # linea allungata fuori dalle due bocche, spostata al centro della calle
        A = substring(L, max(0, a - .7), min(T, b + .7)); c = list(A.coords); est = [False, False]
        for k, (j, h) in enumerate(((0, 1), (-1, -2))):
            p = c[j]; q = c[h]; l = math.hypot(p[0] - q[0], p[1] - q[1]) or 1; manca = .7 - (a if k == 0 else T - b)
            if manca > .01 and nodi[nd(L.coords[0 if k == 0 else -1])] < 2 or manca > .01 and not Bc.buffer(-.3).contains(Point(p)): c[j] = (p[0] + (p[0] - q[0]) / l * manca, p[1] + (p[1] - q[1]) / l * manca)
        A = LineString(c).simplify(.12)
        if abs(sp) > .08:
            o = A.offset_curve(sp, join_style=2)
            if o.geom_type == "LineString" and abs(o.length - A.length) < 2: A = o
        g = A.buffer(lar / 2, cap_style=2, join_style=2, mitre_limit=2)
        for k, p in ((0, L.coords[0]), (1, L.coords[-1])):   # incroci dentro la casa
            if (a < .01 if k == 0 else b > T - .01) and nodi[nd(p)] > 1 and Bc.buffer(-.4).contains(Point(p)): g = g.union(Point(p).buffer(lar / 2 + .05, 4))
        R.append((g, A, s, segn, nom, nome, lar, b - a)); st["segnato" if segn else "con nome" if nom else "non segnato"] += 1
U = unary_union([r[0].buffer(.01) for r in R]); U = list(U.geoms) if U.geom_type != "Polygon" else [U]; Lt = STRtree([r[2] for r in R]); out = []; LU = []
for g in U:
    B = vic(g.buffer(1)).buffer(.2, join_style=2).buffer(-.2, join_style=2); C = g.intersection(B); As = [R[i][2] for i in Lt.query(g) if R[i][2].distance(g) < .01]
    pz = [q for q in (C.geoms if hasattr(C, "geoms") else [C]) if q.geom_type == "Polygon" and q.area > .15]; ok = [q for q in pz if any(q.distance(a) < .02 and q.buffer(.05).intersection(a).length > .3 for a in As)]; via = [q for q in pz if q not in ok]
    if via: g = g.difference(unary_union(via).buffer(.02, join_style=2))
    if not ok or g.is_empty: continue
    if g.geom_type != "Polygon": g = max(g.geoms, key=lambda q: q.area)
    fuori = g.difference(B.buffer(.05)); nb = len([q for q in (fuori.geoms if hasattr(fuori, "geoms") else [fuori]) if q.area > .12])
    if nb < 2: st["una bocca sola"] += 1; continue
    g = g.simplify(.04); C = g.intersection(B); C = [q.simplify(.03) for q in (C.geoms if hasattr(C, "geoms") else [C]) if q.geom_type == "Polygon" and q.area > .3]
    if not C: continue
    out.append((g, C)); LU.append(sum(q.area for q in C))
q = lambda v: round(v * 20)
def anello(r):   # differenze in ventesimi di metro
    d, x, y = [], 0, 0
    for p in list(r.coords)[:-1]: a, b = q(p[0]), q(p[1]); d += [a - x, b - y]; x, y = a, b
    return d
def casa(c, g):   # contorno del soffitto + per ogni lato 1 = muro del passaggio (sta sul bordo della striscia), 0 = bocca
    F = []
    for r in [c.exterior, *c.interiors]:
        p = list(r.coords); F.append([anello(r), "".join("1" if LineString([p[i], p[i + 1]]).interpolate(.5, normalized=True).distance(g.boundary) < .06 else "0" for i in range(len(p) - 1))])
    return F
D = [[[anello(r) for r in [g.exterior, *g.interiors]], [casa(c, g) for c in C]] for g, C in out]
base = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../..")
js = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "testa.js")).read().replace("__DATI__", json.dumps(D, separators=(",", ":")))
open(os.path.join(base, "sottoportici.js"), "w").write(js)
import pickle; pickle.dump((out, R, G), open("/tmp/sot.pkl", "wb"))
print(st, "\npassaggi", len(out), "larghezze", Counter(round(r[6], 1) for r in R).most_common(8), "KB", len(js) // 1024)
