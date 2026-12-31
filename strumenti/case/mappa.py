"""Atlante leggero delle facciate per Naviga (facciate.js): gli stessi riquadri del gioco (stili-case.js) a 40 punti per metro.
Metà sinistra = colori, metà destra = maschera dell'intonaco; nel riquadro 70 i coppi del tetto (1,6 m).
Uso: server locale sulla cartella del sito, poi  python3 strumenti/case/mappa.py http://localhost:8124 facciate.webp  (poi alzare ?v= in facciate.js)"""
import sys, base64
from playwright.sync_api import sync_playwright
U, OUT = sys.argv[1], sys.argv[2]
JS = """async U => { const M = await import(U + '/stili-case.js?bake=1'), A = M.caseAtlante(), w = 104, h = 128, c = document.createElement('canvas'); c.width = w * 16; c.height = h * 9; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height);
 const n = A.cols * A.rows; for (let i = 0; i < n; i++){ const a = i % A.cols * A.cw, b = (i / A.cols | 0) * A.ch, X = i % 8 * w, Y = (i / 8 | 0) * h; x.drawImage(A.canvas, a, b, A.cw, A.ch, X, Y, w, h); x.drawImage(A.mask, a, b, A.cw, A.ch, X + w * 8, Y, w, h); }
 const k = M.coppiCanvas(); x.drawImage(k, 0, 0, k.width, k.height, 70 % 8 * w, (70 / 8 | 0) * h, w, h); return [A.cols, A.rows, k.width, k.height, c.toDataURL('image/webp', .86)]; }"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']); g = b.new_page(); g.goto(U + '/manifest.webmanifest'); g.set_content('<script type="importmap">{"imports":{"three":"%s/vendor/three.module.min.js"}}</script>' % U)
    r = g.evaluate(JS, U); print(r[:4]); open(OUT, 'wb').write(base64.b64decode(r[4].split(',')[1])); b.close()
