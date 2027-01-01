import sys; sys.path.insert(0,'/home/claude/lab'); from gv import *
with sync_playwright() as p:
    b,g=avvia(p,'gtvenice.html?modo=gtv&dbg=1&nonpc=1&notte=0'); g.wait_for_timeout(5000)
    g.evaluate('window.GTV_DBG||gtvStart()'); g.wait_for_function("window.GTV_DBG&&GTV_DBG.S.moored",timeout=120000); g.evaluate("try{GTV_DBG.croLeave()}catch(e){}")
    for n,la,lo,d in (('pozzo',45.43943,12.333548,4),('colleoni',45.439204,12.341363,7),('marco',45.4333491,12.3399094,6)):
        g.evaluate(f"(()=>{{const S=GTV_DBG.S;S.boat=null;S.lat={la-d/111320};S.lng={lo};S.fl=0;S.y=0;S.yaw=S.hdg=0}})()"); g.wait_for_timeout(9000)
        g.keyboard.down('w'); R=[]
        for i in range(6): g.wait_for_timeout(1000); s=g.evaluate("[GTV_DBG.S.lat,GTV_DBG.S.lng,GTV_DBG.S.fl]"); R.append([round((s[0]-la)*111320,2),round((s[1]-lo)*KX,2),round(s[2] or 0,2)])
        g.keyboard.up('w'); print(n,R)
    print(set(g.E)); b.close()
