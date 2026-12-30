#!/usr/bin/env python3
"""Icone delle armi = foto dei modelli 3D veri del gioco (più il pugno guantato del marinaio).
Uso: python3 strumenti/armi/icone.py  → gtvenice/armi-icone.webp (8 riquadri 192 × 112, ordine NOMI). Vuole playwright e pillow. Se cambia alzare ?v= in gtvenice.js e GTV_ASSETS."""
import re, base64, io, threading, http.server, functools, pathlib, os, sys
from playwright.sync_api import sync_playwright
from PIL import Image, ImageFilter
R = pathlib.Path(__file__).resolve().parents[2]; NOMI = ["pugni", "coltello", "pistola", "pompa", "mitra", "fucile", "cecchino", "razzi"]
src = (R / "gtvenice.js").read_text(); fucile = re.search(r"^function rifleModel\(\)\{.*?^  g\.userData\.bolt = bolt.*?$", src, re.S | re.M).group(0)
html = """<!doctype html><script type=module>
import * as THREE from '/vendor/three.module.min.js'; import { GLTFLoader } from '/vendor/GLTFLoader.js';
%s
const L = u => new Promise((a, b) => new GLTFLoader().load(u, g => a(g.scene), undefined, b));
const W = 960, H = 560, r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.5;
const scatta = (o, cam, luce) => { const s = new THREE.Scene(); s.add(o); s.add(new THREE.HemisphereLight(0xffffff, 0x8294ac, 2.6)); const v = cam.getWorldDirection(new THREE.Vector3()), dx = new THREE.Vector3().crossVectors(v, cam.up);
  for (const [a, b, c, f, col] of [[-.5, 1.2, -1, 4.2, 0xffffff], [1, .2, -.6, 1.6, 0xffe2bd], [0, .9, 1, 3.4, 0xbfe0ff]]){ const l = new THREE.DirectionalLight(col, f * luce); l.position.copy(dx).multiplyScalar(a).addScaledVector(cam.up, b).addScaledVector(v, c); s.add(l); } r.setClearColor(0, 0); r.render(s, cam); return r.domElement.toDataURL('image/png'); };
const profilo = (o, luce, giu) => { const g = new THREE.Group(); g.add(o); g.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(g), c = b.getCenter(new THREE.Vector3()), d = new THREE.Vector3(1, .16, .34).normalize(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -20, 20); cam.position.copy(c).add(d); cam.lookAt(c); cam.updateMatrixWorld(true);
  let k = [1e9, -1e9, 1e9, -1e9]; const q = new THREE.Vector3(), I = cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); g.traverse(m => { if (!m.isMesh) return; const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++){ q.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).applyMatrix4(I); k = [Math.min(k[0], q.x), Math.max(k[1], q.x), Math.min(k[2], q.y), Math.max(k[3], q.y)]; } });
  const w = k[1] - k[0], h = k[3] - k[2], z = Math.max(w, h * W / H) * .54, x = (k[0] + k[1]) / 2, y = (k[2] + k[3]) / 2; Object.assign(cam, { left: x - z, right: x + z, top: y + z * H / W, bottom: y - z * H / W }); cam.updateProjectionMatrix(); return scatta(g, cam, luce); };
window.vai = async () => { const A = await L('/gtvenice/armi.glb'), P = await L('/gtvenice/pistola.glb'), O = {}; for (const G of [A, P]) G.traverse(o => { if (o.isMesh){ const m = o.material; o.material = new THREE.MeshPhongMaterial({ map: m.map, color: m.map ? 0xffffff : m.color, vertexColors: m.vertexColors, specular: 0x777777, shininess: 60, side: 2 }); } });
  P.rotation.y = Math.PI / 2; O.pistola = profilo(P, .7); for (const n of ['coltello', 'pompa', 'mitra', 'fucile', 'razzi']){ const o = A.getObjectByName(n).clone(), g = new THREE.Group(); g.add(o); if (n === 'razzi'){ const t = A.getObjectByName('razzo'); if (t) g.add(t.clone()); } O[n] = profilo(g, n === 'coltello' || n === 'razzi' ? 1.15 : .75); } O.cecchino = profilo(rifleModel(), 2.2);
  const M = await L('/gtvenice/marinaio.glb'), B = {}; M.traverse(o => { if (o.isBone) B[o.name] = o; }); const f = n => B[Object.keys(B).find(k => new RegExp('CC_Base_R_' + n + '_?\\\\d*$').test(k))], h = f('Hand'); M.updateMatrixWorld(true); const pos = b => b.getWorldPosition(new THREE.Vector3());
  const D = { Index: [70, 88, 50], Mid: [74, 88, 50], Ring: [74, 88, 48], Pinky: [72, 88, 42] }, i1 = pos(f('Index1')), p1 = pos(f('Pinky1')), m1 = pos(f('Mid1')), ho = pos(h); window.oss = Object.keys(B).filter(k => /_R_(Hand|Thumb|Index)/.test(k));
  const S0 = window.SEGNO || 1; for (const n in D) D[n].forEach((a, i) => { const b = f(n + (i + 1)); if (b) b.rotateZ(a * S0 * Math.PI / 180); }); const T = window.POLLICE || [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; T.forEach((a, i) => { const b = f('Thumb' + (i + 1)); if (b){ b.rotateX(a[0] * Math.PI / 180); b.rotateY(a[1] * Math.PI / 180); b.rotateZ(a[2] * S0 * Math.PI / 180); } }); M.updateMatrixWorld(true);
  // solo i triangoli della mano (pesi sulle ossa della mano)
  const g = new THREE.Group(), mano = new Set(); M.traverse(o => { if (o.isBone && /_R_(Hand|Thumb|Index|Mid|Ring|Pinky)(?!Toe)/.test(o.name)) mano.add(o); });
  M.traverse(o => { if (!o.isSkinnedMesh) return; o.skeleton.update(); const G = o.geometry, n = G.attributes.position.count, ok = new Uint8Array(n), P2 = new Float32Array(n * 3), q = new THREE.Vector3(); for (let i = 0; i < n; i++){ let w = 0; for (let j = 0; j < 4; j++) if (mano.has(o.skeleton.bones[G.attributes.skinIndex['get' + 'XYZW'[j]](i)])) w += G.attributes.skinWeight['get' + 'XYZW'[j]](i); ok[i] = w > .35; o.getVertexPosition(i, q); q.applyMatrix4(o.matrixWorld).toArray(P2, i * 3); }
    const I = G.index, L2 = []; for (let i = 0; i < I.count; i += 3){ const t = [I.getX(i), I.getX(i + 1), I.getX(i + 2)]; if (t.every(v => ok[v])) L2.push(...t); } if (!L2.length) return; const N = new THREE.BufferGeometry(); N.setAttribute('position', new THREE.BufferAttribute(P2, 3)); if (G.attributes.uv) N.setAttribute('uv', G.attributes.uv); N.setIndex(L2); N.computeVertexNormals(); g.add(new THREE.Mesh(N, new THREE.MeshPhongMaterial({ map: o.material.map, side: 2, shininess: 25 }))); });
  const bv = []; g.traverse(m => { if (m.isMesh){ const I = m.geometry.index, P3 = m.geometry.attributes.position; for (let i = 0; i < I.count; i++) bv.push(new THREE.Vector3().fromBufferAttribute(P3, I.getX(i))); } });
  const F = m1.clone().sub(ho).normalize(), s = i1.clone().sub(p1).normalize(), n = new THREE.Vector3().crossVectors(F, s).normalize(), bx = new THREE.Box3().setFromPoints(bv), c = bx.getCenter(new THREE.Vector3()), R0 = bx.getSize(new THREE.Vector3()).length() * (window.ZZ || .36), k = window.VISTA || [.95, .25, .5], cam = new THREE.OrthographicCamera(-R0 * W / H, R0 * W / H, R0, -R0, -99, 99), d = F.clone().multiplyScalar(k[0]).addScaledVector(s, k[1]).addScaledVector(n, k[2]).normalize(); window.INFO = [g.children.length, bx, c, R0];
  cam.up.copy(s); cam.position.copy(c).add(d); cam.lookAt(c); cam.updateMatrixWorld(true); O.pugni = scatta(g, cam, 1.4); return O; };
window.pronto = 1;
</script>""" % (fucile + ("" if fucile.rstrip().endswith("}") else "}"))
class S(http.server.SimpleHTTPRequestHandler):
    def do_GET(s):
        if s.path.startswith("/_ic"):
            b = html.encode(); s.send_response(200); s.send_header("Content-Type", "text/html"); s.end_headers(); s.wfile.write(b); return
        super().do_GET()
    def log_message(s, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(S, directory=str(R))); threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]); g = b.new_page(); g.on("pageerror", lambda e: print("ERR", e)); g.on("console", lambda m: print(m.text[:200]) if m.type == "error" else 0)
    if os.environ.get("INIZIO"): g.add_init_script(os.environ["INIZIO"])
    g.goto("http://127.0.0.1:%d/_ic" % srv.server_address[1]); g.wait_for_function("window.pronto"); O = g.evaluate("vai()"); os.environ.get("INIZIO") and print(g.evaluate("JSON.stringify([INFO, oss])")); b.close()
W, H = 192, 112; F = Image.new("RGBA", (W * len(NOMI), H))
for i, n in enumerate(NOMI):
    im = Image.open(io.BytesIO(base64.b64decode(O[n].split(",")[1]))).convert("RGBA"); im = im.resize((W * 2, H * 2), Image.LANCZOS)
    a = im.getchannel("A").point(lambda v: 255 if v > 90 else 0).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(.8)); f = Image.new("RGBA", im.size, (236, 244, 255, 0)); f.putalpha(a.point(lambda v: int(v * .92))); f.alpha_composite(im)   # filo chiaro attorno: si legge anche sul blu
    F.alpha_composite(f.resize((W, H), Image.LANCZOS), (i * W, 0))
o = sys.argv[1] if len(sys.argv) > 1 else str(R / "gtvenice/armi-icone.webp"); F.save(o, quality=88, method=6)
q = Image.new("RGBA", (F.width // 2, H * 2), (27, 63, 134, 255)); [q.alpha_composite(F.crop((k * W * 4, 0, (k + 1) * W * 4, H)), (0, k * H)) for k in (0, 1)]; q.resize((q.width * 2, q.height * 2)).save("/tmp/armi-icone.png"); print(o, os.path.getsize(o))
