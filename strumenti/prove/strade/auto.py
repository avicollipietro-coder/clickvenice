# condomini e macchine parcheggiate di Mestre: foto, furto, guida, posto che resta vuoto. python3 auto.py <cartella foto>
import sys,os,json
D=sys.argv[1]; EX=sys.argv[2] if len(sys.argv)>2 else ''; os.makedirs(D,exist_ok=True)
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'gs.py')).read().split("FOTO=")[0])
VA="""([la,lo,h])=>{const D=GTV_DBG;D.croLeave();D.CROD.on=false;D.S.boat=null;D.S.lat=la;D.S.lng=lo;D.S.fl=0;D.S.v=0;D.S.hdg=D.S.yaw=h;if(D.S.cam){D.S.cam.lat=la;D.S.cam.lng=lo}}"""
with sync_playwright() as p:
    b,g=avvia(p,'gtvenice.html?modo=gtv&dbg=1&nonpc=1&animali=0'+(EX or '&alt=40&az=200&notte=0'))
    g.wait_for_timeout(5000); g.evaluate('window.GTV_DBG||gtvStart()'); g.wait_for_function("window.GTV_DBG",timeout=120000); g.wait_for_timeout(15000); g.evaluate("try{GTV_DBG.croLeave()}catch(e){}")
    def va(la,lo,h,ms=2500): g.evaluate(VA,[la,lo,h]); g.wait_for_timeout(ms)
    def foto(n): g.screenshot(path=f'{D}/{n}.png',timeout=120000)
    P0=(45.4860-.0003,12.2625-.0002); va(*P0,25,20000); va(*P0,25,20000)
    print('conta',g.evaluate("GTV_DBG.ROADD.g&&GTV_DBG.ROADD.g.userData.conta"))
    L=g.evaluate("GTV_DBG.PKV.L"); print('posti',len(L),'copie',g.evaluate("Object.fromEntries(Object.entries(GTV_DBG.PKV.im).map(([k,m])=>[k,m.count]))"))
    KX=111320*math.cos(math.radians(45.486)); dd=lambda q,r=P0: math.hypot((q['lat']-r[0])*111320,(q['lng']-r[1])*KX); L.sort(key=dd)
    import itertools
    print('sovrapposte',sum(dd(q,(r['lat'],r['lng']))<4.4 for q,r in itertools.combinations(L,2)))
    def lato(q,m,av=0): a=math.radians(q['h']); return q['lat']+(math.cos(a)*av+math.cos(a-math.pi/2)*m)/111320, q['lng']+(math.sin(a)*av+math.sin(a-math.pi/2)*m)/KX
    for i,q in enumerate(L[:3]): va(*lato(q,4,-9),(q['h']+15)%360,9000); va(*lato(q,4,-9),(q['h']+15)%360); foto(f'park{i}')
    k1={q['key'] for q in g.evaluate("GTV_DBG.PKV.L")}; print('posti fermi dopo lo spostamento',len(k1&{q['key'] for q in L[:60]}),'su',len(L[:60]))
    q=L[0]; va(*lato(q,1.9),q['h'],5000); foto('tasto'); print('tasto',g.evaluate("[document.querySelector('#bBoard').textContent.trim(),document.querySelector('#bBoard').style.display,GTV_DBG.PKV.re.size]"))
    g.evaluate("GTV_DBG.boardToggle()"); g.wait_for_timeout(700); print('dentro',g.evaluate("[!!GTV_DBG.S.car,GTV_DBG.S.car&&GTV_DBG.S.car.name,GTV_DBG.S.car&&GTV_DBG.S.car.pk]"),q['key'])
    a=g.evaluate("[GTV_DBG.S.lat,GTV_DBG.S.lng]"); g.keyboard.down('a'); g.keyboard.down('w'); g.wait_for_timeout(1500); g.keyboard.up('a'); g.wait_for_timeout(5000); foto('guida'); g.keyboard.up('w'); c=g.evaluate("[GTV_DBG.S.lat,GTV_DBG.S.lng]"); print('metri guidati',round(math.hypot((c[0]-a[0])*111320,(c[1]-a[1])*KX),1))
    g.keyboard.down('s'); g.wait_for_timeout(600); g.keyboard.up('s'); g.wait_for_timeout(4000); g.evaluate("GTV_DBG.S.car&&(GTV_DBG.S.car.v=0)"); g.evaluate("GTV_DBG.boardToggle()"); g.wait_for_timeout(600); print('sceso',g.evaluate("!GTV_DBG.S.car"))
    va(*lato(q,5),q['h'],6000); print('posto vuoto',g.evaluate("k=>[GTV_DBG.PKV.via.has(k),GTV_DBG.PKV.re.has(k)]",q['key']),'vere',g.evaluate("GTV_DBG.PKV.re.size"))
    n0=g.evaluate("GTV_DBG.CARS.list.length"); va(45.4183,12.3702,90,12000); print('al Lido: vere',g.evaluate("[GTV_DBG.PKV.re.size,GTV_DBG.PKV.g&&GTV_DBG.PKV.g.visible,GTV_DBG.CARS.list.length]"),n0)
    c=(45.4860-(14+22)*math.cos(0)/111320,12.2625); va(*P0,25,20000); va(45.48645,12.2623,215); foto('casa'); va(45.48645,12.2623,330); foto('casa2')
    print('\n'.join(dict.fromkeys(g.E))[:2500]); b.close()
