exec(open('gv.py').read())
with sync_playwright() as p:
    b,g=avvia(p,'?modo=gtv&dbg=1&alt=30&az=200&notte=0&animali=0',pos=[45.4381,12.3359])
    er=[];g.on('pageerror',lambda e:er.append(str(e)));g.on('console',lambda m:er.append(m.text) if m.type in('warning','error') and 'GL' not in m.text else None)
    g.wait_for_function("GTV_DBG.S.moored",timeout=90000);g.evaluate("GTV_DBG.croLeave()")
    g.evaluate("(()=>{const D=GTV_DBG,S=D.S;D.CRO.on=false;S.boat=null;S.lat=45.43395;S.lng=12.33835;S.fl=0;S.hdg=S.yaw=20;if(S.cam){S.cam.lat=S.lat;S.cam.lng=S.lng}})()");g.wait_for_timeout(15000)
    print(g.evaluate("(()=>{const D=GTV_DBG,W=D.WLOOT;if(!W)return 'no W';const c={};for(const w of W.list){const k=w.t+(w.y>1?' tetto':' terra');c[k]=(c[k]||0)+1}return [W.cells.size,c]})()"),flush=True)
    # skate in testa
    print(g.evaluate("""(async()=>{const D=GTV_DBG,S=D.S,out=[];for(const h of [.3,1.6]){const n=D.NPC.peds.find(n=>n.placed&&n.alive&&n.kind!=='cop');if(!n)return 'nessuno';D.skSet(true);S.lat=n.lat;S.lng=n.lng;S.fl=n.y||0;S.y=h/.8;S.vy=-.1;S.v=0;const t=performance.now();while(performance.now()-t<2500&&n.alive)await new Promise(r=>setTimeout(r,20));out.push([h,n.alive,+S.vy.toFixed(2)])}D.skSet(false);return out})()"""),flush=True)
    # elicottero
    g.evaluate("GTV_DBG.armTake('fucile',5,true);GTV_DBG.wpnSet('fucile')")
    print(g.evaluate("(()=>{const D=GTV_DBG;D.eliSali();const E=D.ELI;E.terra=false;E.nave=false;E.lat=45.4341;E.lng=12.3384;E.alt=35;E.h=20;E.rot=1;return E.on})()"));g.wait_for_timeout(9000)
    for a in(75,45,28):
        g.evaluate(f"(()=>{{const S=GTV_DBG.S;S.pitch={a};S.camT=performance.now()+20000}})()");g.wait_for_timeout(2500)
        g.evaluate("GTV_DBG.shoot&&GTV_DBG.shoot()")
        print(a,g.evaluate("(()=>{const D=GTV_DBG,S=D.S,t=D.GUN.tr;return {drv:S.drv,p:S.pitch,tr:t&&{o:t.o.toArray().map(x=>+x.toFixed(1)),d:t.d.toArray().map(x=>+x.toFixed(2)),len:+t.len.toFixed(1)},x:getComputedStyle(document.querySelector('#xhair')).display,w:getComputedStyle(document.querySelector('#wbar')).display}})()"),flush=True)
        g.screenshot(path=f'sot/el{a}.png',timeout=120000)
    print(er[:8]);b.close()
