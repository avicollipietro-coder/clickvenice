import sys; sys.path.insert(0,'/home/claude/lab'); from gv import *
with sync_playwright() as p:
    b,g=avvia(p,'gtvenice.html?modo=gtv&dbg=1&nonpc=1&notte=0&alt=30&az=200',vp=(640,400)); g.wait_for_timeout(5000)
    g.evaluate('window.GTV_DBG||gtvStart()'); g.wait_for_function("window.GTV_DBG&&GTV_DBG.S.moored",timeout=120000); g.evaluate("try{GTV_DBG.croLeave()}catch(e){}")
    def vai(e,n,h): la,lo=M(e,n); g.evaluate(f"(()=>{{const S=GTV_DBG.S;S.boat=null;S.lat={la};S.lng={lo};S.fl=0;S.y=0;S.v=0;S.cl=null;S.yaw=S.hdg={h}}})()")
    def dove(): s=g.evaluate("(()=>{const S=GTV_DBG.S;return [S.lng,S.lat,S.fl,S.swim,S.cl&&S.cl.st]})()"); return [round((s[0]-O[1])*KX,1),round((s[1]-O[0])*111320,1),round(s[2],2),s[3],s[4]]
    vai(75,-25,0); g.wait_for_timeout(14000)
    for n,e,y,h,t in [('lungo Banco Giro',86,-32,313,9),('dal campo a muro nucleo',66,-22,43,6),('dal campo verso Erbaria per passaggio',69,-27,40,9),('Erbaria->ala->campo Battisti',72,5,315,7),('Fabbriche',79,17,319,9),('da fuori contro muro',46,-60,45,4),('molo',76,14,47,8),('molo lungo',86,21.5,141,9),('ruga->S',46,-33,225,6)]:
        vai(e,y,h); g.wait_for_timeout(1500); g.keyboard.down('w'); g.wait_for_timeout(t*1000); g.keyboard.up('w'); g.wait_for_timeout(300); print(n,(e,y),'->',dove(),flush=True); g.screenshot(path=f'w_{n[:5].strip()}.png')
    # lastre e acqua da sole
    print(g.evaluate("""([P])=>P.map(([n,la,lo])=>{const D=GTV_DBG,p={lat:la,lng:lo};return [n,'fl0',D.floorAt(p,0),'flAlto',D.floorAt(p,30),'acqua',D.inWater(p)]})""",[[[n,*M(*q)] for n,q in [('portico',(73,-20)),('nucleo',(78,-15)),('campo',(60,-25)),('molo',(90,15)),('ala',(70,10.5))]]]))
    vai(73,-20,313); g.wait_for_timeout(5000); g.screenshot(path='w_pav.png')
    vai(60,-14,90); g.wait_for_timeout(5000); g.screenshot(path='w_angolo.png')
    vai(38,-27,45); g.wait_for_timeout(5000); g.screenshot(path='w_oresi.png')
    print(set(g.E)); b.close()
