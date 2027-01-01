from lb import *
with sync_playwright() as p:
    b,x,U=avvia(p,vp=(640,320));x.route('**/rpc/gtv_amici*',amici);cod='ABCDEFGHJKMNPQRS'
    A=pagina(x,U,'?modo=gtv&dbg=1&q=0&nonpc=1&lobby='+cod,'Pietro');A.wait_for_function("window.GTV_AMICI&&GTV_AMICI.con().lob",timeout=90000);print(A.url[-25:],A.evaluate("GTV_AMICI.con().lob.cod"));A.wait_for_timeout(1500);print('foglio aperto',A.evaluate("!!document.querySelector('#amP')"))
    C=x.new_page();C.goto(U+'/sw.js');C.evaluate(WS)
    for k in range(6):
        C.evaluate("([c,d])=>finto(c,d)",[cod,dict(i='AAAAAAAA2%d'%k if k<2 else 'AAAAAAAB2%d'%k,n=int(time.time()*1000),nm='G%d'%k,sq=k%4,e=9e6,k=1 if k==0 else 0,u=0,L=dict(m='st',go=0,v=0,c=''))]);A.wait_for_timeout(150);print(k+1,A.evaluate("(GTV_AMICI.con().lob||{p:'uscito'}).p.length"),A.evaluate("!!GTV_AMICI.con().lob"))
    b.close()
