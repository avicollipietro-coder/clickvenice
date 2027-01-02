import sys,json
exec(open('gv.py').read())
GIRI={'atrio-ovest':[(27,14),(27,2),(27,-6),(27,-44),(-8,-44),(-16.2,-44)],'est':[(52.5,14),(52.5,-8),(53,-32),(53,-42),(110,-41),(118,-40),(121.5,-40)],'marciapiede':[(52.5,-8),(49.8,-45),(51,-70),(55,-180),(60.5,-320)]}
with sync_playwright() as p:
    b,g=avvia(p,'?modo=gtv&dbg=1&alt=30&az=200&notte=0&nonpc=1&animali=0',pos=[45.4409,12.3213])
    g.wait_for_function("GTV_DBG.S.moored",timeout=90000);g.evaluate("GTV_DBG.croLeave()")
    def put(x,z,fl,h): g.evaluate(f"(()=>{{const D=GTV_DBG,S=D.S;D.croLeave();D.CRO.on=false;S.boat=null;S.cl=null;S.y=0;S.vy=0;const q=STAZ.ll({x},{z});S.lat=q[1];S.lng=q[0];S.fl={fl};S.hdg=S.yaw={h};if(S.cam){{S.cam.lat=S.lat;S.cam.lng=S.lng}}}})()")
    put(30,10,0,308);g.wait_for_timeout(12000)
    for n,W in [(k,v) for k,v in GIRI.items() if k in sys.argv[1:]]:
        put(*W[0],1.9 if W[0][1]<0 else 0,308);g.wait_for_timeout(1500);esito=[]
        for i,w in enumerate(W[1:]):
            r=g.evaluate("""([x,z])=>new Promise(ok=>{const S=GTV_DBG.S,t0=performance.now();const f=()=>{const [a,b]=STAZ.loc(S.lng,S.lat),d=Math.hypot(a-x,b-z);if(d<.9||performance.now()-t0>25000){S.jx=S.jy=0;return ok([+a.toFixed(1),+b.toFixed(1),+(S.fl).toFixed(2),+d.toFixed(1)])}const dx=x-a,dz=z-b,e=dx*STAZ.u[0]+dz*STAZ.n[0],m=dx*STAZ.u[1]+dz*STAZ.n[1];S.yaw=Math.atan2(e,m)*180/Math.PI;S.jx=0;S.jy=1;setTimeout(f,30)};f()})""",list(w))
            esito.append(r)
            if n=='atrio-ovest' and i==1 or n=='est' and i==3 or n=='marciapiede' and i==1: g.wait_for_timeout(900);g.screenshot(path=f'sot/w_{n}.png',timeout=120000)
        print(n,esito,flush=True)
    b.close()
