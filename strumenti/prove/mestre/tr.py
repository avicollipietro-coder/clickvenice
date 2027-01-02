# tram, verde, Piazza Ferretto e luoghi nel gioco: python3 tr.py <cartella foto> ['&notte=1&alt=-20'] [foto,foto]
import sys,os,json,gzip
QUI=os.path.dirname(os.path.abspath(__file__)); D=sys.argv[1]; EX=sys.argv[2] if len(sys.argv)>2 else ''; SOLO=sys.argv[3].split(',') if len(sys.argv)>3 else None; os.makedirs(D,exist_ok=True)
s0=open(QUI+'/../strade/gs.py').read().split("def loc(la,lo)")[0].replace("os.path.dirname(__file__)","'"+QUI+"/../strade'").replace("os.path.dirname(os.path.abspath(__file__))","'"+QUI+"/../strade'"); exec(s0)
T[:]=[t for t in T if not any(abs(c[0]-f((45.4939,12.2414))[0])<.08 and abs(c[1]-f((45.4939,12.2414))[1])<.08 for c in t[0].coords)]   # la piazza è pedonale
try:    # piante vere con nome (se ci sono) e case finte lungo le vie
    LU=json.load(open('/home/claude/mestre/dati/luoghi.json')); LU=LU.get('elements',LU) if isinstance(LU,dict) else LU
    for e in LU:
        if e.get('geometry') and ('building' in e.get('tags',{}) or e['tags'].get('man_made')=='water_tower') and len(e['geometry'])>3:
            P=Polygon([f((q['lat'],q['lon'])) for q in e['geometry']])
            if P.is_valid: B.append((P,dict(render_height=float(e['tags'].get('building:levels',3))*3.66,render_min_height=0)))
except FileNotFoundError: pass
TRA=json.load(open(R+'/gtvenice/tram.json')); W=Polygon([f(p) for p in [(45.47,12.285),(45.47,12.30),(45.50,12.30),(45.50,12.296)]])
VA="""([la,lo,h])=>{const D=GTV_DBG;D.croLeave();D.CROD.on=false;D.S.boat=null;D.S.lat=la;D.S.lng=lo;D.S.fl=0;D.S.v=0;D.S.hdg=D.S.yaw=h;if(D.S.cam){D.S.cam.lat=la;D.S.cam.lng=lo}}"""
# porta un tram della linea l alla fermata f (indice) e torna dove sta: [lat, lng, rotta]
FERMA="""([l,f,d])=>{const X=GTV_DBG.TR,Li=X.L[l],q=Li.f[f],F=X.vivi.find(v=>v.l===Li);F.off=q[2]+2+(d||0)-Date.now()/1000;F.off=((F.off%Li.T)+Li.T)%Li.T;const G=Li.g[q[0]],s=q[1]-12;let i=1;while(G.s[i]<s)i++;const a=G.P[i-1],b=G.P[i],u=(s-G.s[i-1])/(G.s[i]-G.s[i-1]);const x=a[0]+(b[0]-a[0])*u,y=a[1]+(b[1]-a[1])*u,L=Math.hypot(b[0]-a[0],b[1]-a[1]),kx=111320*Math.cos(X.O.lat*Math.PI/180);return [x,y,(b[0]-a[0])/L,(b[1]-a[1])/L,kx,X.O.lat,X.O.lng,q[3]]}"""
with sync_playwright() as p:
    b,g=avvia(p,'gtvenice.html?modo=gtv&dbg=1&nonpc=1&animali=0'+(EX or '&alt=38&az=215&notte=0'),vp=(1100,560))
    g.wait_for_timeout(5000); g.evaluate('window.GTV_DBG||gtvStart()'); g.wait_for_function("window.GTV_DBG",timeout=120000); g.wait_for_timeout(15000); g.evaluate("try{GTV_DBG.croLeave()}catch(e){}")
    def va(la,lo,h,ms=2500): g.evaluate(VA,[la,lo,h]); g.wait_for_timeout(ms)
    def foto(n): g.screenshot(path=f'{D}/{n}.png',timeout=120000)
    KM2=111320*math.cos(math.radians(45.4939)); m=lambda e,n:(45.4939+n/111320,12.2414+e/KM2)
    va(*m(20,20),50,20000)
    def tram(n,l,i,lato,av,gira,ms=22000):
        if SOLO and n not in SOLO: return
        x,y,dx,dy,kx,la0,lo0,nm=g.evaluate(FERMA,[l,i,0]); P=(la0+(y+dy*av-dx*lato)/111320,lo0+(x+dx*av+dy*lato)/kx); h=(math.degrees(math.atan2(dx,dy))+gira)%360
        va(*P,h,ms); va(*P,h,1500); g.evaluate(FERMA,[l,i,0]); g.wait_for_timeout(2500); foto(n); print(n,nm,g.evaluate("[GTV_DBG.TRM.g.userData.conta,GTV_DBG.TRM.vic.length,GTV_DBG.ROADD.g&&GTV_DBG.ROADD.g.userData.conta.tri,GTV_DBG.VERDE_N||VERDE.n]"),flush=True)
    def posto(n,P,h,ms=22000):
        if SOLO and n not in SOLO: return
        va(*P,h,ms); va(*P,h,2000); foto(n); print(n,g.evaluate("[Object.keys(SAL.site).filter(k=>/^mst/.test(k)),VERDE.n]"),flush=True)
    posto('torre',m(68,60),35); posto('piazza',m(10,10),40); posto('duomo',m(-92,-112),75); posto('m9',m(-75,-195),150); posto('staz',m(-690,-1215),215)
    tram('fermata',1,2,7,17,205); tram('tram',1,9,-5,24,200); tram('viale',0,8,-7,30,215); tram('favaro',0,1,9,20,215)
    g1=TRA['l'][1]['gal'][0]; 
    if not SOLO or 'galleria' in SOLO:
        r=g.evaluate("s=>{const X=GTV_DBG.TR,G=X.L[1].g[0];let i=1;while(G.s[i]<s)i++;const a=G.P[i-1],b=G.P[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);return [X.O.lat+a[1]/111320,X.O.lng+a[0]/(111320*Math.cos(X.O.lat*Math.PI/180)),(b[0]-a[0])/L,(b[1]-a[1])/L]}",g1[1]-22); h=math.degrees(math.atan2(r[2],r[3])); posto('galleria',(r[0]-r[2]*5/111320,r[1]+r[3]*5/KM2),h-12)
    posto('fungo',m(-1560,-1560),345); posto('heritage',m(-120,-3245),325); posto('parco',(45.4705,12.2790),90)
    if SOLO and 'muso' in SOLO:
        x,y,dx,dy,kx,la0,lo0,nm=g.evaluate(FERMA,[1,9,0]); av=17; P=(la0+(y+dy*av-dx*-1.5)/111320,lo0+(x+dx*av+dy*-1.5)/kx); h=(math.degrees(math.atan2(dx,dy))+190)%360; va(*P,h,15000); va(*P,h,500); g.evaluate(FERMA,[1,9,0]); g.wait_for_timeout(2500); foto('muso')
    if SOLO and 'imbocco' in SOLO:
        r=g.evaluate("s=>{const X=GTV_DBG.TR,G=X.L[1].g[0];let i=1;while(G.s[i]<s)i++;const a=G.P[i-1],b=G.P[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]),u=(s-G.s[i-1])/(G.s[i]-G.s[i-1]);return [X.O.lat+(a[1]+(b[1]-a[1])*u)/111320,X.O.lng+(a[0]+(b[0]-a[0])*u)/(111320*Math.cos(X.O.lat*Math.PI/180)),(b[0]-a[0])/L,(b[1]-a[1])/L]}",g1[1]-24); h=math.degrees(math.atan2(r[2],r[3])); P=(r[0]-r[2]*6/111320,r[1]+r[3]*6/KM2); va(*P,h-14,16000); va(*P,h-14,300)
        g.evaluate("()=>{const X=GTV_DBG.TR,Li=X.L[1],F=X.vivi.find(v=>v.l===Li);let i=0;while(!(Li.t[i*3]===0&&Li.t[i*3+1]>1672))i++;F.off=(((Li.t[i*3+2]-3-Date.now()/1000)%Li.T)+Li.T)%Li.T}"); g.wait_for_timeout(3600); foto('imbocco')
    if not SOLO or 'urti' in SOLO:    # a piedi davanti al tram in corsa; macchina contro il tram
        x,y,dx,dy,kx,la0,lo0,nm=g.evaluate(FERMA,[1,2,18]); P=(la0+(y+dy*22)/111320,lo0+(x+dx*22)/kx); va(*P,0,15000); va(*P,0,200); g.evaluate(FERMA,[1,2,13]); g.wait_for_timeout(7000); q=g.evaluate("[GTV_DBG.S.lat,GTV_DBG.S.lng,GTV_DBG.TRM.hit]"); print('spinto via di m',round(math.hypot((q[0]-P[0])*111320,(q[1]-P[1])*KM2),2),'urto',q[2]>0)
    print('memoria',g.evaluate("document.querySelector('#ram')&&document.querySelector('#ram').textContent")); print('\n'.join(dict.fromkeys(g.E))[:2500]); b.close()
