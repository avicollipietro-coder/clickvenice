#!/usr/bin/env python3
"""Sottoportici di Rialto: dalle piante di OpenStreetMap (osm.json, © OpenStreetMap, ODbL) alle piante di piano terra di portici.js.
  python3 strumenti/portici/portici.py     riscrive la riga «const POR_D» di portici.js (vuole shapely)
Metri da O (x est, y nord). Un sottoportico = striscia `(da, a, profondità)`: il lato da→a sta sul muro di facciata, la profondità va a sinistra di chi cammina da→a."""
import json, math, pathlib, re
from shapely.geometry import Polygon, LineString, Point, MultiPolygon
from shapely.ops import unary_union, polygonize, linemerge
Q = pathlib.Path(__file__).resolve().parent; D = json.loads((Q / "osm.json").read_text()); O = (45.4389, 12.3345)
KX, KY = 111320 * math.cos(math.radians(O[0])), 111320
L = lambda p: ((p[1] - O[1]) * KX, (p[0] - O[0]) * KY)
def forma(k):
    out = unary_union(list(polygonize(unary_union([LineString([L(p) for p in g]) for r, g in D[k]["g"] if r == "outer"]))))
    for r, g in D[k]["g"]:
        if r == "inner": out = out.difference(Polygon([L(p) for p in g]))
    return out
def striscia(a, b, d, sx=1):
    l = math.hypot(b[0] - a[0], b[1] - a[1]); n = (-(b[1] - a[1]) / l * d * sx, (b[0] - a[0]) / l * d * sx)
    return Polygon([a, b, (b[0] + n[0], b[1] + n[1]), (a[0] + n[0], a[1] + n[1])])
def larga(a, b, d, sx=1):   # la stessa striscia, 60 cm oltre il muro e oltre i capi: così il bordo della pianta ci cade sempre dentro
    l = math.hypot(b[0] - a[0], b[1] - a[1]); t = ((b[0] - a[0]) / l * .6, (b[1] - a[1]) / l * .6); n = (t[1] * sx, -t[0] * sx)
    return striscia((a[0] - t[0] + n[0], a[1] - t[1] + n[1]), (b[0] + t[0] + n[0], b[1] + t[1] + n[1]), d + .6, sx)
def via(a, b, w):   # passaggio largo w attorno alla linea a→b
    l = math.hypot(b[0] - a[0], b[1] - a[1]); n = (-(b[1] - a[1]) / l * w / 2, (b[0] - a[0]) / l * w / 2)
    return striscia((a[0] - n[0], a[1] - n[1]), (b[0] - n[0], b[1] - n[1]), w)
def piu(a, b, t): l = math.hypot(b[0] - a[0], b[1] - a[1]); return (b[0] + (b[0] - a[0]) / l * t, b[1] + (b[1] - a[1]) / l * t)
A, N, S, M = forma("A"), forma("N"), forma("S"), forma("molo")
# l'ala bassa tra l'Erbaria e Campo Battisti ha la facciata unica con la testata delle Fabbriche Nuove (foto 1): sta con loro
ala = Polygon([(61.9, 10.5), (65.8, 6.6), (72.5, 13.25), (68.8, 17.35)]).buffer(.06, join_style=2)
ala = ala.intersection(A.buffer(.05, join_style=2)); A = A.difference(ala); S = Polygon(S.exterior); N = unary_union([N.buffer(.03, join_style=2), ala])
A = max(A.geoms, key=lambda g: g.area) if A.geom_type != "Polygon" else A
W = (39.3, -22); E1, E2 = (65.8, 6.6), (98.7, -23.6); B1, B2 = (54.5, -5.7), (87.2, -35.8); NE, NF = (80.5, 20.6), (42.6, 63.5)
u = lambda a, b, m: (a[0] + (b[0] - a[0]) * m / math.dist(a, b), a[1] + (b[1] - a[1]) * m / math.dist(a, b))
muro = lambda *k: (striscia(*k), larga(*k))
# strisce lungo le facciate (con la profondità: servono anche per gli archi trasversali) e passaggi
ST = {"A": [muro(E1, E2, 4.3, -1), muro(B1, B2, 4.3, 1), muro(W, E1, 4.5, 1), muro(W, (11, 5.8), 4, -1), via((84.6, -9.2), (72.2, -23.5), 3.2), via((45.6, 7.4), (56, -3), 3), via((26.6, 9.3), (30.6, 5.4), 2.6), via((40, -3.8), (50, -12.1), 2.8)],
  "N": [muro(piu(NE, E1, .2), piu(E1, NE, .2), 5.75, 1), muro(NE, u(NE, NF, 43), 3.7, 1), via((43.9, 43), (54, 52.9), 3.2)],
  "S": [muro((89.4, -79.5), (7.1, 1.7), 4.5, 1), via((31.5, -21.4), (22, -30.8), 3), via((55.4, -40.2), (43.6, -53.3), 3), via((75, -66), (64.9, -75), 2.3), via((66, -75.3), (61.4, -70.6), 2.3)]}
ED = {"A": (A, 12.6, 2), "N": (N, 15.6, 3), "S": (S, 14.0, 3)}
aperto = unary_union([g[1] if isinstance(g, tuple) else g for v in ST.values() for g in v]).buffer(.02, join_style=2); tutto = unary_union([A.buffer(.08, join_style=2), N.buffer(.08, join_style=2), S.buffer(.08, join_style=2)]).buffer(-.08, join_style=2)
r1 = lambda p: [round(p[0], 2), round(p[1], 2)]
polys = lambda g: [q for q in (g.geoms if hasattr(g, "geoms") else [g]) if q.geom_type == "Polygon" and q.area > .5]
def anelli(p): return [[r1(q) for q in (r.coords if (r.is_ccw) == (i == 0) else list(r.coords)[::-1])] for i, r in enumerate([p.exterior, *p.interiors])]
def lati(p):
    for r in anelli(p): yield from zip(r, r[1:])
rosso = lambda k, m, n: k == "A" and not (n[1] > .3 and n[0] > .3 and m[0] > 60) and not (n[0] > .3 and n[1] < -.3 and m[0] > 88)
out = []
for k, (P, H, pi) in ED.items():
    P = P.simplify(.12); op = aperto.intersection(P.buffer(.03, join_style=2)); nuclei = polys(P.difference(aperto).buffer(-.05, join_style=2).buffer(.05, join_style=2)); bor = tutto.boundary.buffer(.25)
    archi = []
    for a, b in lati(P):
        s = LineString([a, b]); m = s.interpolate(.5, normalized=True)
        g = s.intersection(aperto).intersection(bor); l0 = s.length
        if l0 < .3: continue
        nx, ny = (b[1] - a[1]) / l0, -(b[0] - a[0]) / l0
        for q in (g.geoms if hasattr(g, "geoms") else [g]):
            if q.geom_type != "LineString" or q.length < 1.6: continue
            t = sorted(s.project(Point(c)) for c in (q.coords[0], q.coords[-1])); c0, c1 = s.interpolate(t[0]), s.interpolate(t[1]); mm = s.interpolate(sum(t) / 2)
            dp = 0   # profondità del portico dietro questi archi, misurata
            while dp < 8 and aperto.contains(Point(mm.x - nx * (dp + .1), mm.y - ny * (dp + .1))) and P.buffer(.1).contains(Point(mm.x - nx * (dp + .1), mm.y - ny * (dp + .1))): dp += .1
            archi.append([*r1((c0.x, c0.y)), *r1((c1.x, c1.y)), round(dp, 1) if dp < 7.5 and q.length > 7 else 0])
    fac = []
    for a, b in lati(P):   # facciate in alto: 1 = intonaco rosso, 0 = chiaro
        l0 = math.dist(a, b)
        if l0 < .05: continue
        n = ((b[1] - a[1]) / l0, -(b[0] - a[0]) / l0); m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        if not bor.contains(Point(m)) and k == "A": continue   # lato contro l'ala
        fac.append([*a, *b, 1 if rosso(k, m, n) else 0])
    terra = []
    for c in nuclei:   # muri di piano terra: 0 chiaro, 1 rosso, 2 dentro il portico
        for a, b in lati(c):
            l0 = math.dist(a, b)
            if l0 < .05: continue
            n = ((b[1] - a[1]) / l0, -(b[0] - a[0]) / l0); m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
            terra.append([*a, *b, 2 if aperto.buffer(.1).contains(Point(m[0] + n[0] * .3, m[1] + n[1] * .3)) else 1 if rosso(k, m, n) else 0])
    out.append(dict(k=k, H=H, pi=pi, su=anelli(P), nu=[anelli(c) for c in nuclei], ap=[anelli(c) for c in polys(op)], ar=archi, fa=fac, te=terra, st=[[r1(c) for c in list(s.exterior.coords)[:4]] for s in [g[0] if isinstance(g, tuple) else g for g in ST[k]]]))
    print(k, "area", round(P.area), "aperta", round(op.area), "nuclei", len(nuclei), "archi", [(round(math.dist(a[:2], a[2:4]), 1), a[4]) for a in archi])
J = json.dumps(dict(ed=out, molo=anelli(M)[0], polo=[r1(c.representative_point().coords[0]) for c in (A, N, S, M)]), separators=(",", ":")).replace(".0,", ",").replace(".0]", "]")
f = Q.parent.parent / "portici.js"
if f.exists(): s = f.read_text(); s, n = re.subn(r"const POR_D = .*?;\n", lambda _: "const POR_D = " + J + ";\n", s, count=1); assert n; f.write_text(s)
print(len(J), "byte")
