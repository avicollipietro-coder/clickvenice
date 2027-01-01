import sys; sys.path.insert(0,'/home/claude/lab'); from gv import *
with sync_playwright() as p:
    b,g=avvia(p,'index.html?notte=0',vp=(800,560)); g.wait_for_timeout(9000)
    for n,la,lo,z,pi,be in (('a',45.43335,12.3398,18.6,65,-30),('b',45.4388,12.3349,18.3,58,-60),('c',45.4297,12.3558,18,55,40),('d',45.439204,12.341363,19.4,65,20)):
        g.evaluate(f"map.jumpTo({{center:[{lo},{la}],zoom:{z},pitch:{pi},bearing:{be}}})"); g.wait_for_timeout(13000); g.screenshot(path=f'/home/claude/lab/m_{n}.png')
    print(g.evaluate("({im:Object.entries(STA.im).filter(x=>x[1].count).length,l:STA.L.length,pont:[...SAL.pont.keys()].filter(k=>/^sta/.test(k)).length})"),set(g.E)); b.close()
