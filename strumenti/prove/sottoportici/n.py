exec(open('vm.py').read())
la,lo=45.433976,12.3428866
with sync_playwright() as p:
    b,g=avvia(p,'?cv=1',pos=(la,lo),vp=(900,700))
    for i,(z,pi,be,a,o) in enumerate([(20.6,70,0,la,lo)]):
        g.evaluate(f"(()=>{{try{{view3d=true;map.stop()}}catch(e){{}}map.jumpTo({{center:[{o},{a}],zoom:{z},pitch:{pi},bearing:{be}}})}})()");g.wait_for_timeout(13000)
        g.screenshot(path=f'sot/n{i}.png',timeout=120000);g.evaluate('cancelAnimationFrame(window._r)')
    b.close()
