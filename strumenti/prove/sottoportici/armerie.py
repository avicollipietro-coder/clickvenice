import sys
exec(open('gv.py').read())
POS={'can':(45.44445,12.32945),'mar':(45.4343,12.33205),'dor':(45.43435,12.32395),'pol':(45.43745,12.3296),'cro':(45.4397,12.3275)}
with sync_playwright() as p:
    b,g=avvia(p,'?modo=gtv&dbg=1&alt=30&az=200&notte=0&animali=0&nonpc=1',pos=[45.4381,12.3359]);g.set_default_timeout(60000)
    er=[];g.on('pageerror',lambda e:er.append(str(e)))
    g.wait_for_function("GTV_DBG.S.moored",timeout=90000);g.evaluate("GTV_DBG.croLeave()")
    for n in sys.argv[1:]:
        la,ln=POS[n]
        g.evaluate(f"(()=>{{const D=GTV_DBG,S=D.S;D.CRO.on=false;S.boat=null;S.lat={la};S.lng={ln};S.fl=0;S.y=0;if(S.cam){{S.cam.lat=S.lat;S.cam.lng=S.lng}}}})()")
        r=None
        for i in range(14):
            g.wait_for_timeout(4000);r=g.evaluate(f"(()=>{{const t=(GTV_DBG.SOL.L||[]).find(t=>t.k=='armi'&&Math.abs(t.lat-{la})<1e-6);return t&&t.f?{{C:t.f.C,out:t.f.out,s:t.f.s,d:GTV_DBG.distOf(t,t.f.C)}}:null}})()")
            if r:break
        print(n,r,flush=True)
        if not r: continue
        g.evaluate("(r)=>{const D=GTV_DBG,S=D.S,p=D.gmOff(r.C,r.out,5);S.lat=p.lat;S.lng=p.lng;S.hdg=S.yaw=(r.out+180)%360;S.camT=performance.now()+9e4;if(S.cam){S.cam.lat=S.lat;S.cam.lng=S.lng}}",r);g.wait_for_timeout(5000)
        g.screenshot(path=f'sot/ar_{n}.png',timeout=60000)
        W="(()=>{const W=GTV_DBG.WLOOT,c={};for(const w of W.list){const k=w.t+(w.y>1?' tetto':' terra');c[k]=(c[k]||0)+1}return [W.cells.size,c]})()"
        print(g.evaluate(W),flush=True)
        if n==sys.argv[2]:
            g.evaluate("(r)=>{const D=GTV_DBG,S=D.S,p=D.gmOff(r.C,r.out,.9);S.lat=p.lat;S.lng=p.lng}",r);g.wait_for_timeout(2000)
            print(g.evaluate("document.querySelector('#bTalk').textContent+getComputedStyle(document.querySelector('#bTalk')).display"))
            g.evaluate("GTV_DBG.negEnter('armi')");g.wait_for_timeout(7000);print('dentro',g.evaluate("[GTV_DBG.TAB.in,GTV_DBG.TAB.neg,GTV_DBG.NEG.armi.tit]"));g.evaluate("GTV_DBG.negExit()");g.wait_for_timeout(2000);print('uscito a',g.evaluate("(r)=>GTV_DBG.distOf(GTV_DBG.S,r.C)",r),flush=True)
    print(er[:5]);b.close()
