import sys; sys.path.insert(0,'/home/claude/lab'); from gv import *
V=[('foto1',98,-36,318,62),('foto2',90,12,215,62),('giaco',60,-25,20,0),('giacoS',62,-22,215,0),('dentroBG',73,-20,313,0),('dentroE',96,-26,313,0),('dentroS',60,-54,315,0),('molo',74,12,70,0),('foto3',79,10,300,0)]
with sync_playwright() as p:
    b,g=avvia(p,'gtvenice.html?modo=gtv&dbg=1&nonpc=1&notte=0&alt=30&az=200'); g.wait_for_timeout(5000)
    g.evaluate('window.GTV_DBG||gtvStart()'); 
    try: g.wait_for_function("window.GTV_DBG&&GTV_DBG.S.moored",timeout=120000)
    except Exception as e: print('no moored',g.evaluate("window.GTV_DBG&&Object.keys(GTV_DBG.S).slice(0,40)")); g.screenshot(path='/home/claude/lab/x.png'); print(g.E[:20]); sys.exit()
    g.evaluate("GTV_DBG.CRO&&0;try{GTV_DBG.croLeave()}catch(e){}")
    def vai(e,n,h): la,lo=M(e,n); g.evaluate(f"(()=>{{const S=GTV_DBG.S;S.boat=null;S.lat={la};S.lng={lo};S.fl=0;S.y=0;S.yaw=S.hdg={h}}})()")
    vai(75,-25,0); g.wait_for_timeout(15000)
    print(g.evaluate("({site:Object.keys(SAL.site||{}),p:SAL.site&&SAL.site.portici&&!SAL.site.portici.fail,piatto:POR.piatto,sl:(window.SAL_SLABS||[]).filter(x=>x.por).length})"))
    for v in V:
        if len(sys.argv)>1 and v[0] not in sys.argv[1:]: continue
        vai(*v[1:4]); g.wait_for_timeout(5000); s=g.evaluate("({la:GTV_DBG.S.lat,lo:GTV_DBG.S.lng,fl:GTV_DBG.S.fl,sw:GTV_DBG.S.swim})"); print(v[0],round((s['lo']-O[1])*KX,1),round((s['la']-O[0])*111320,1),s['fl'],s['sw']); g.screenshot(path=f'/home/claude/lab/v_{v[0]}.png')
    print(set(g.E)); b.close()
