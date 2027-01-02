#!/usr/bin/env python3
"""venicegame.com: il gioco da solo, senza le altre parti di clickVenice (richiesta di Pietro del 29/12/2026).
  python3 strumenti/venicegame.py <cartella>   prepara la cartella da pubblicare nel repo del dominio.
Non si modifica mai niente là: si cambia qui, si lancia pagine.py, poi questo. La pagina e' gtvenice.html con window.CV_SOLO = 1 (app.js: «Accedi» al posto di «clickVenice», niente notifiche)."""
import json, pathlib, re, shutil, sys
R = pathlib.Path(__file__).resolve().parent.parent; O = pathlib.Path(sys.argv[1]).resolve(); DOM = "venicegame.com"
assert R not in O.parents and O != R
import impronte
assert impronte.controlla(R), "impronte vecchie: lanciare prima strumenti/pagine.py"
VIA = {".git", ".github", "generavideo", "strumenti", "sql", "supabase", "funzioni", "eventi", "CLAUDE.md", "CNAME", "index.html", "gtvenice.html", "servizi.html", "food.html", "barketplace.html", "battle.html", "myclick.html", "installa.html",
  "manutenzione.html", "strumenti-ble.html", "prova-stili-case.html", "giro.js", "riprendi.js", "facciate.webp", "ristorazione.js", "dove.js", "manifest.webmanifest", "beta.webmanifest", "v-192.png", "v-512.png", "v-favicon.png", "v-apple.png", "v-logo.webp", "officina.webmanifest", "gtvenice.webmanifest", "food-logo.png", "food-smoke.png", "food-tab.png",
  "barketplace.png", "barketplace.webp", "officina-192.png", "officina-512.png", "officina-apple.png", "officina-maskable.png", "splash.jpg", "rotte-lavoro.json"}
O.mkdir(parents=True, exist_ok=True)
for f in O.iterdir():
    if f.name != ".git": shutil.rmtree(f) if f.is_dir() else f.unlink()
for f in R.iterdir():
    if f.name in VIA or f.name.startswith("."): continue
    shutil.copytree(f, O / f.name) if f.is_dir() else shutil.copy2(f, O / f.name)
def cambia(s, a, b, n=1):
    assert s.count(a) >= 1, a; return s.replace(a, b, n)
s = (R / "gtvenice.html").read_text()
s = cambia(s, "<head>", "<head>\n<script>window.CV_SOLO=1;</script>")
s = cambia(s, 'href="gtvenice.webmanifest"', 'href="manifest.webmanifest"')
s = re.sub(r'<script src="(giro|ristorazione|dove)\.js[^>]*></script>\n?', "", s)
s = re.sub(r"<script>/\* Beta: .*?</script>\n?", "", s, flags=re.S)
s = re.sub(r'<meta name="description"[^>]*>\n?', "", s)
s = re.sub(r'(<meta name="apple-mobile-web-app-title" content=")[^"]*', r"\1Venice Game", s)
d = "Venezia in 3D da girare a piedi, in barca e in skate. Storia, Battle Royale e partite con gli amici, dal telefono e senza installare niente."
s = cambia(s, "</head>", f'''<meta name="description" content="{d}"><link rel="canonical" href="https://{DOM}/"><meta property="og:title" content="The Venice Game"><meta property="og:description" content="{d}"><meta property="og:type" content="website"><meta property="og:url" content="https://{DOM}/"><meta property="og:image" content="https://{DOM}/gtvenice/menu-aria.webp">
<style>html.gtvMenu #regPop.over{{z-index:2147483100}}</style>
</head>''')
s = cambia(s, 'class="rpLogo" src="logo-mark.webp"', 'class="rpLogo" src="gtvenice-192.png?v=2"')
s = cambia(s, '<div id="rpS1">', '<p class="hint" style="margin:0 0 8px">Vale lo stesso account di clickVenice.</p><div id="rpS1">')
s = re.sub(r'<(p|small|div)([^>]*)>\s*La parte nautica è indicativa[^<]*</\1>', '', s)
(O / "index.html").write_text(s)
(O / "404.html").write_text('<!DOCTYPE html><html lang="it"><meta charset="utf-8"><title>The Venice Game</title><script>location.replace("/"+location.search)</script><a href="/">The Venice Game</a></html>\n')
m = json.loads((R / "gtvenice.webmanifest").read_text()); m.update(id="./", start_url="./?modo=gtv", scope="./", description="Il gioco di Venezia: Storia e Battle Royale in laguna.")
for q in m.get("shortcuts", []): q["url"] = "./?modo=gtv&br=1"
(O / "manifest.webmanifest").write_text(json.dumps(m, ensure_ascii=False, indent=1))
# pagina per installare il gioco (12.6): installa.html di clickVenice con nome, logo e testo del gioco; la mostra lo script in cima alla pagina
p = (R / "installa.html").read_text(); p = re.sub(r"<script>/\* Beta: .*?</script>\n?", "", p, flags=re.S)
for a, b in [("<title>Installa clickVenice", "<title>Installa The Venice Game"), ('content="Installa clickVenice sul telefono: navigatore della laguna, mezzi pubblici, meteo e marea di Venezia."', f'content="{d}"'), ('href="favicon.png?v=2"', 'href="gtvenice-192.png?v=2"'), ('href="apple-touch-icon.png?v=2"', 'href="gtvenice-apple.png?v=2"'),
  ('app-title" content="clickVenice"', 'app-title" content="Venice Game"'), ('src="logo-mark.webp" alt=""><h1 id="nome">clickVenice', 'src="app-game.webp" alt="" style="object-fit:contain"><h1 id="nome">The Venice Game'), ("Mappe, barca, mezzi e meteo di Venezia. Gratis.", "Gira Venezia in 3D, a piedi e in barca. Gratis. Vale il tuo account di VeniceMaps e clickVenice."),
  ('window.CV_NOME || "clickVenice"', '"The Venice Game"')]: p = cambia(p, a, b)
(O / "installa.html").write_text(p)
m["related_applications"] = [{"platform": "webapp", "url": f"https://{DOM}/manifest.webmanifest"}]; (O / "manifest.webmanifest").write_text(json.dumps(m, ensure_ascii=False, indent=1))
w = (R / "sw.js").read_text(); q = re.search(r"const SHELL = (\[.*?\]);", w, re.S); L = [f for f in json.loads(q[1]) if (O / f.split("?")[0]).is_file()]
w = w.replace(q[1], json.dumps(L, ensure_ascii=False)); w = cambia(w, '["servizi", "food", "barketplace", "manutenzione", "installa", "gtvenice", "battle"]', '["installa"]')
(O / "sw.js").write_text(w); impronte.scrivi(O)
(O / "CNAME").write_text(DOM + "\n"); (O / ".nojekyll").write_text("")
(O / "README.md").write_text("The Venice Game. Cartella generata da strumenti/venicegame.py del repo clickvenice: non modificare qui.\n")
f = [x for x in O.rglob("*") if x.is_file() and ".git" not in x.parts]; print(len(f), "file,", round(sum(x.stat().st_size for x in f) / 1e6), "MB,", len(L), "in SHELL")
