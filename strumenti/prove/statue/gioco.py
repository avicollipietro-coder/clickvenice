import sys; sys.path.insert(0,'/home/claude/lab'); from gv import *
# nome, lat, lng del posto, rotta della visuale
V=[('gobbo',45.43872,12.33522,300),('colleoni',45.43905,12.34155,305),('re',45.43375,12.34315,55),('marco',45.43350,12.33955,135),('goldoni',45.43765,12.33682,10),('pozzo',0,0,0)]
with sync_playwright() as p:
    b,g=avvia(p,'gtvenice.html?modo=gtv&dbg=1&nonpc=1&notte=0&alt=30&az=200'); g.wait_for_timeout(5000)
    g.evaluate('window.GTV_DBG||gtvStart()'); g.wait_for_function("window.GTV_DBG&&GTV_DBG.S.moored",timeout=120000); g.evaluate("try{GTV_DBG.croLeave()}catch(e){}")
    def vai(la,lo,h): g.evaluate(f"(()=>{{const S=GTV_DBG.S;S.boat=null;S.lat={la};S.lng={lo};S.fl=0;S.y=0;S.yaw=S.hdg={h}}})()")
    for v in V:
        if len(sys.argv)>1 and v[0] not in sys.argv[1:]: continue
        if v[0]=='pozzo':
            w=min((w for w in json.load(open(R+'/dati/statue.json'))['w']),key=lambda w:abs(w[0]-45.4389)+abs(w[1]-12.3340)); v=('pozzo',w[0]-3.5/111320,w[1],0); print(w)
        vai(*v[1:4]); g.wait_for_timeout(11000); print(v[0],g.evaluate("({la:GTV_DBG.S.lat,lo:GTV_DBG.S.lng,fl:GTV_DBG.S.fl,sta:(window.SAL_SLABS||[]).filter(x=>x.sta).length,im:Object.entries(STA.im).filter(x=>x[1].count).map(x=>x[0]+x[1].count).join(' ')})")); g.screenshot(path=f'/home/claude/lab/s_{v[0]}.png')
    print(set(g.E)); b.close()
