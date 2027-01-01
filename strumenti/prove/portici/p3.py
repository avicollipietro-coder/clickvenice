import sys; sys.path.insert(0,'/home/claude/lab'); from gv import *
with sync_playwright() as p:
    b,g=avvia(p,'index.html?notte=0',vp=(800,560),js="localStorage.setItem('ln_gtv_x','1')"); g.wait_for_timeout(9000)
    la,lo=M(70,-5)
    for n,z,pi,be in (('a',18,60,-60),('b',17.6,65,40),('c',18.5,62,215)):
        g.evaluate(f"map.jumpTo({{center:[{lo},{la}],zoom:{z},pitch:{pi},bearing:{be}}})"); g.wait_for_timeout(14000); g.screenshot(path=f'v_n{n}.png')
    print(g.evaluate("({s:Object.keys(SAL.site||{}).filter(k=>!/^actv/.test(k)),f:SAL.site&&SAL.site.portici&&SAL.site.portici.fail,fac:FAC.n})")); print(set(g.E)); b.close()
