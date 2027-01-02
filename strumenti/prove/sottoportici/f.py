import sys,json
exec(open('gv.py').read())
# foto: lat lng rotta nome
F=json.loads(sys.argv[1]);q=sys.argv[2] if len(sys.argv)>2 else ''
with sync_playwright() as p:
    b,g=avvia(p,'?modo=gtv&dbg=1&alt=30&az=200&notte=0&nonpc=1&animali=0'+q,pos=F[0][:2])
    g.wait_for_function("GTV_DBG.S.moored",timeout=90000);g.evaluate("GTV_DBG.croLeave()")
    for la,lo,h,n in F:
        g.evaluate(f"(()=>{{const D=GTV_DBG;D.croLeave();D.CRO.on=false;D.S.boat=null;D.S.lat={la};D.S.lng={lo};D.S.fl=0;D.S.hdg=D.S.yaw={h};if(D.S.cam){{D.S.cam.lat={la};D.S.cam.lng={lo}}}}})()");g.wait_for_timeout(16000)
        g.evaluate(f"(()=>{{const S=GTV_DBG.S;S.lat={la};S.lng={lo};S.hdg=S.yaw={h}}})()");g.wait_for_timeout(2500)
        print(n,g.evaluate("[GTV_DBG.S.lat,GTV_DBG.S.lng,GTV_DBG.S.yaw,GTV_DBG.SOTB.on,SOT.bits(GTV_DBG.S),GTV_DBG.OCC.key]"));g.screenshot(path=f'sot/{n}.png',timeout=120000)
    b.close()
