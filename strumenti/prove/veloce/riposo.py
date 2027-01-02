import sys; from gv import *
from PIL import Image, ImageChops
import numpy as np
V=[('rialto',45.4389,12.3358,17.6,60,-30),('alto',45.4385,12.335,15.2,0,0),('vicino',45.4393,12.3349,18.6,65,40)]
with sync_playwright() as p:
    for r in ('s1','s2'):
        b,g=avvia(p,'index.html?notte=0',vp=(700,520),root='/home/claude/lab/'+r); g.wait_for_timeout(9000)
        for n,la,lo,z,pi,be in V:
            g.evaluate(f"map.jumpTo({{center:[{lo},{la}],zoom:{z},pitch:{pi},bearing:{be}}})"); g.wait_for_timeout(22000)
            k=g.evaluate("async()=>{let n=0;const f=()=>n++;map.on('render',f);await new Promise(r=>setTimeout(r,8000));map.off('render',f);return n}")
            g.screenshot(path=f'c_{r}_{n}.png'); print(r,n,'ridisegni in 8 s',k,flush=True)
        # comandi che cambiano i livelli
        print(r,g.evaluate("async()=>{const o={};const w=ms=>new Promise(r=>setTimeout(r,ms));const c=()=>map.getStyle().layers.filter(l=>map.getLayoutProperty(l.id,'visibility')!=='none').map(l=>l.id).sort().join();map.jumpTo({zoom:14});await w(3000);o.a=c();try{LY.velox=false;layerVis();await w(1500);o.senzaVelox=c();LY.velox=true;layerVis();await w(1500);o.uguale=c()===o.a;o.cambia=o.senzaVelox!==o.a}catch(e){o.e=String(e)}delete o.senzaVelox;o.a=o.a.length;return o}"),set(g.E),flush=True)
        b.close()
for n,*_ in V:
    a,c=[np.asarray(Image.open(f'c_{r}_{n}.png').convert('RGB')).astype(int) for r in('s1','s2')]; print(n,'pixel diversi %.2f%%'%(100*(abs(a-c).max(2)>24).mean()))
