from lb import *
import sys
with sync_playwright() as p:
    b,x,U=avvia(p,vp=(844,390));x.route('**/rpc/gtv_amici*',amici)
    A=pagina(x,U,'?modo=gtv&dbg=1&q=0&nonpc=1&notte=0','Pietro');A.evaluate('gtvStart()');A.wait_for_function("window.GTV_DBG&&GTV_DBG.S.moored&&window.AMICI&&document.querySelector('#amB')",timeout=70000)
    A.click('#amB');A.wait_for_timeout(700);A.screenshot(path='lb_a.png');A.click('[data-k=crea]');A.wait_for_timeout(300);A.screenshot(path='lb_b.png');A.click('[data-m=st]');A.wait_for_timeout(1200);A.screenshot(path='lb_c.png')
    L="GTV_AMICI.con().lob";cod=A.evaluate(L+".cod");print(A.evaluate(L))
    C=x.new_page();C.goto(U+'/sw.js');C.evaluate(WS)
    def altri(L,v=None): 
        for i,n,sq,e in L: C.evaluate("([c,d])=>finto(c,d)",[cod,dict(i=i,n=int(time.time()*1000),nm=n,sq=sq,e=e,k=0,u=0,L=v or dict(m='st',go=0,v=0,c=''))])
    altri([('AAAAAAAA11','Elia',1,500),('AAAAAAAA12','Beppe',2,400),('AAAAAAAA13','Sergio',1,300),('AAAAAAAA14','Giovannibattist',3,200)]);A.wait_for_timeout(600);A.screenshot(path='lb_d.png')
    A.click('[data-q="2"]');A.wait_for_timeout(400);print('squadra',A.evaluate(L+".sq"))
    A.click('[data-m=br]');A.wait_for_timeout(200);print('br con 5:',A.evaluate(L+".m"))
    A.click('[data-k=go]');A.wait_for_timeout(600);print('via',A.evaluate(L+".go"),A.evaluate("!!document.querySelector('#amP')"));A.screenshot(path='lb_e.png')
    A.click('#amB');A.wait_for_timeout(300);A.screenshot(path='lb_f.png');print('tx',A.evaluate('_tx'))
    # portrait
    A.set_viewport_size({'width':390,'height':780});A.wait_for_timeout(500);A.screenshot(path='lb_g.png')
    b.close()
