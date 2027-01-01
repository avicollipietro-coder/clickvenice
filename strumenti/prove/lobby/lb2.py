from lb import *
import sys
def P(*a): print(*a,flush=True)
with sync_playwright() as p:
    b,x,U=avvia(p,vp=(640,320));x.route('**/rpc/gtv_amici*',amici)
    Q='?modo=gtv&dbg=1&q=0&nonpc=1&notte=0';R="window.GTV_DBG&&GTV_DBG.S.moored&&window.AMICI&&document.querySelector('#amB')";L="GTV_AMICI.con().lob"
    A=pagina(x,U,Q,'Pietro');A.evaluate('gtvStart()');A.wait_for_function(R,timeout=120000)
    B=pagina(x,U,Q,'Elia');B.evaluate('gtvStart()');B.wait_for_function(R,timeout=120000);P('pronti')
    A.click('#amB');A.wait_for_selector('[data-i]',timeout=20000);A.click('[data-k=crea]');A.click('[data-m=st]');A.wait_for_timeout(1500);A.click('[data-i]')
    B.wait_for_selector('#amI',timeout=30000);B.click('#amI .p');B.wait_for_function(L+"&&"+L+".p.length==1",timeout=30000);A.wait_for_function(L+".p.length==1",timeout=30000);B.wait_for_timeout(2500)
    P('B',B.evaluate(L));P('A',A.evaluate(L));B.screenshot(path='lb2_b.png')
    for g,h in((A,0),(B,8)):  # a terra, vicini, fuori dallo yacht
        g.evaluate("(h)=>{const D=GTV_DBG,S=D.S;if(D.CRO.on)D.croLeave();S.lat=45.44545+h/111320;S.lng=12.33445;S.fl=0;S.y=0;S.hdg=S.yaw=h?180:0;}",h)
    for g in(A,B): g.wait_for_timeout(6000)
    P('vede',A.evaluate("[...GTV_DBG.ONG.P.values()].map(g=>[g.col,g.n&&g.n.placed])"),B.evaluate("[...GTV_DBG.ONG.P.values()].map(g=>[g.col,g.n&&g.n.placed])"))
    idB=B.evaluate(L+".io.id")
    C="async([id,w,d])=>{const m=await import('./online.js?v=10');const q=m.ON.colpisci(id,w,d,0);return [q,m.ON.coda.length]}"
    P('prima del via',A.evaluate(C,[idB,'pistola',26]))
    A.evaluate("document.querySelector('#amP')||document.querySelector('#amB').click()");A.click('[data-k=go]');B.wait_for_function(L+".go",timeout=15000);P('via, B:',B.evaluate(L+".go"));B.wait_for_timeout(5500)
    P('squadre diverse',A.evaluate(C,[idB,'pistola',26]));B.wait_for_timeout(2500);P('vita B',B.evaluate("GTV_DBG.VITA.hp"))
    sq=A.evaluate(L+".sq");B.evaluate("GTV_AMICI.lobby().squadra(%d)"%sq);A.wait_for_function(L+".p[0].sq==%d"%sq,timeout=15000);A.wait_for_timeout(500);P('stessa squadra',A.evaluate(C,[idB,'pistola',26]),A.evaluate("[...GTV_DBG.ONG.P.values()].map(g=>g.col)"))
    # ricarica di B: rientra nella stessa lobby con la stessa squadra
    B.reload();B.wait_for_timeout(2500);B.evaluate("window.GTV_DBG||gtvStart()");B.wait_for_function("window.GTV_AMICI&&"+L+"&&"+L+".p.length==1",timeout=120000);P('ricaricata',B.evaluate(L))
    A.evaluate("GTV_AMICI.lobby().via(false)");A.wait_for_timeout(600);A.evaluate("GTV_AMICI.lobby().modo('br')");B.wait_for_function(L+".m=='br'",timeout=15000);B.evaluate("document.querySelector('#amP')||document.querySelector('#amB').click()");B.wait_for_timeout(500);B.screenshot(path='lb2_c.png')
    A.evaluate("GTV_AMICI.lobby().via(true)");A.wait_for_url('**squadra=*',timeout=20000);B.wait_for_url('**squadra=*',timeout=20000);P(A.url[-14:],B.url[-14:])
    A.wait_for_function("document.querySelectorAll('#sqdPo>div').length==2",timeout=90000);P('sala',A.evaluate("document.querySelector('#sqdPo').innerText"));A.screenshot(path='lb2_d.png')
    b.close()
