# giro di posti con la memoria a ogni tappa: python3 mem.py '<parametri>' <nome> [android]
import sys,json
s=open('gv.py').read().replace("exec(s)","exec(s.replace(\"service_workers='block'\",\"service_workers='block',device_scale_factor=2\"+(\",user_agent='Mozilla/5.0 (Linux; Android 14; SM-A546B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36'\" if 'android' in sys.argv else '')))")
exec(s)
from playwright.sync_api import sync_playwright
P=[('Darsena',45.4447,12.3357),('Strada Nova',45.4410,12.3345),('Rialto',45.4382,12.3358),('San Marco',45.4340,12.3380),('Accademia',45.4316,12.3290),('Salute',45.4309,12.3345),('Arsenale',45.4345,12.3497),('Strada Nova',45.4410,12.3345)]
with sync_playwright() as p:
    b,g=avvia(p,'?modo=gtv&dbg=1&alt=30&az=200&notte=0'+sys.argv[1],pos=(45.4447,12.3357))
    g.wait_for_function("GTV_DBG.S.moored",timeout=60000);g.evaluate("GTV_DBG.croLeave()")
    for i,(n,la,lo) in enumerate(P):
        g.evaluate(f"(()=>{{const D=GTV_DBG;D.S.boat=null;D.S.lat={la};D.S.lng={lo};D.S.fl=0;D.S.yaw=D.S.hdg=60}})()")
        for k in range(9): g.wait_for_timeout(4500);g.evaluate("GTV_DBG.S.yaw+=40")
        r=g.evaluate("(()=>{GTV_DBG.MEMO.t=-1e5;const m=GTV_DBG.memStima(),d=GTV_DBG.memDove(),c=GTV_DBG.COPIE.c;return [m,d,c&&{cop:Math.round(c.mb),dor:Math.round(c.D.mb),nG:c.D.nG,err:c.D.err,sv:c.D.sv},GTV_DBG.S.fpsLast]})()")
        m,d,c,f=r;print(f"{n:12} tot {m['tot']} gpu {m['gpu']} cpu {m['cpu']} js {m['js']} fps {f} {c or ''} {d and {k:d[k] for k in ('b','t','r','sg','si','mm','mc','po','gm','z','top')}}",flush=True)
        if 'foto' in sys.argv: g.screenshot(path=f'mem_{sys.argv[2]}_{i}.png')
    b.close()
