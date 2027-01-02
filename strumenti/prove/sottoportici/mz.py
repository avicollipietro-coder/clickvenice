exec(open('gv.py').read())
with sync_playwright() as p:
    b,g=avvia(p,'?modo=gtv&dbg=1&alt=30&az=200&notte=0&nonpc=1&animali=0',pos=[45.4381,12.3359])
    g.wait_for_function("GTV_DBG.S.moored",timeout=90000);g.evaluate("GTV_DBG.croLeave()")
    g.evaluate("(()=>{const D=GTV_DBG,S=D.S;D.CRO.on=false;S.boat=null;S.lat=45.43395;S.lng=12.33835;S.fl=0;S.hdg=S.yaw=20;if(S.cam){S.cam.lat=S.lat;S.cam.lng=S.lng}})()");g.wait_for_timeout(13000)
    print(g.evaluate("(()=>{const D=GTV_DBG;D.armTake('fucile',5,true);D.wpnSet('fucile');return Object.entries(D.MIRINI).map(([k,v])=>[k,v.n,v.w.join()])})()"))
    def prova(nome):
        g.evaluate("document.querySelector('#bAds').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true}))");g.wait_for_timeout(2500)
        for a in (-20,-5,0,5,12,22):
            g.evaluate(f"GTV_DBG.FP.aim={a}");g.wait_for_timeout(900)
            r=g.evaluate("(()=>{const D=GTV_DBG,T=map.transform;return {on:D.FP.on,fov:+D.FP.fov.toFixed(1),yS:+D.FP.yS.toFixed(3),alt:+D.FP.alt.toFixed(2),h:+T.getCameraPosition().altitude.toFixed(2),ads:+D.GUN.ads.toFixed(2),case:D.BLD.list.length,tess:T.coveringTiles({tileSize:512,minzoom:0,maxzoom:14}).length}})()")
            print(nome,a,r,flush=True)
            if a in(0,12,22): g.screenshot(path=f'sot/z_{nome}_{a}.png',timeout=120000)
        g.evaluate("document.querySelector('#bAds').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true}))");g.wait_for_timeout(1500)
    g.evaluate("(()=>{const D=GTV_DBG;const k=Object.keys(D.MIRINI).find(k=>/4/.test(D.MIRINI[k].n));D.mirPrendi(k);D.MIR.m.fucile=k;D.mirUpd()})()")
    prova('x4')
    g.evaluate("GTV_DBG.armTake('cecchino',5,true);GTV_DBG.wpnSet('cecchino');GTV_DBG.SNIPE.zoom=6");prova('cec')
    b.close()
