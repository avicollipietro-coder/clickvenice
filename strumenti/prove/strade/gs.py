# strade di Mestre nel simulatore: vie vere con nome (gtvenice/calli.json), rotonde e case finte. python3 gs.py <cartella foto> [parametri]
import json,math,re,sys,os
sys.path.insert(0,os.path.dirname(__file__)+'/../portici')
s=open(os.path.dirname(os.path.abspath(__file__))+'/../portici/gv.py').read()
s=s.replace("d=json.load(open('/home/claude/lab/osm.json'))","d=[]"); exec(s)
from shapely.affinity import rotate
C=json.load(open(R+'/gtvenice/calli.json')); T.clear(); B.clear()
KM=111320*math.cos(math.radians(45.485))
for n,t,g in C['l']:
    la,lo=g[0],g[1]; P=[(la/1e5,lo/1e5)]
    for i in range(2,len(g)-1,2): la+=g[i]; lo+=g[i+1]; P.append((la/1e5,lo/1e5))
    if P[0][1]<12.302 and P[0][0]>45.45 and len(P)>1:
        nm=C['n'][n]; T.append((LineString([f(p) for p in P]),{'class':'tertiary' if re.match('Corso|Viale|Piazzale',nm) else 'minor'}))
def loc(la,lo): return lambda e,n:(la+n/111320,lo+e/KM)
ROT=[(45.4860,12.2625,14,'tertiary',4),(45.4875,12.2640,22,'secondary',4),(45.4848,12.2640,4,'minor',3)]
for la,lo,r,cl,br in ROT:
    L=loc(la,lo); A=[2*math.pi*i/br+.3 for i in range(br)]
    for i in range(br):
        a0,a1=A[i],A[(i+1)%br]+(2*math.pi if i==br-1 else 0); k=6
        T.append((LineString([f(L(r*math.cos(a0+(a1-a0)*j/k),r*math.sin(a0+(a1-a0)*j/k))) for j in range(k+1)]),{'class':cl,'oneway':1}))
        T.append((LineString([f(L(q*math.cos(a0),q*math.sin(a0))) for q in (r,r+60,r+130)]),{'class':cl}))
        T.append((LineString([f(L(70*math.cos(a0)-q*math.sin(a0),70*math.sin(a0)+q*math.cos(a0))) for q in (0,80)]),{'class':'minor'}))
        for q in (1,-1):
            c=L((r+45)*math.cos(a0)-q*18*math.sin(a0),(r+45)*math.sin(a0)+q*18*math.cos(a0)); x,y=f(c); h=8/1715; B.append((rotate(BX(x-h,y-h,x+h,y+h),-math.degrees(a0)),dict(render_height=11,render_min_height=0)))
FOTO=[('a',45.4860-.00026,12.2625-.00012,25),('rot14',45.4860-.00030,12.2625-.00020,25),('incrocio',45.48655,12.26310,215),('vera',45.4875-.00040+353/111320+.0002,12.2640+.0001-221/KM,180),('lido',45.4183,12.3702,90)]
if __name__=='__main__':
    D=sys.argv[1]; os.makedirs(D,exist_ok=True)
    with sync_playwright() as p:
        b,g=avvia(p,'gtvenice.html?modo=gtv&dbg=1&alt=40&az=200&notte=0&nonpc=1&animali=0'+(sys.argv[2] if len(sys.argv)>2 else ''))
        g.wait_for_timeout(5000); g.evaluate('window.GTV_DBG||gtvStart()'); g.wait_for_function("window.GTV_DBG",timeout=120000); g.wait_for_timeout(15000); g.evaluate("try{GTV_DBG.croLeave()}catch(e){}")
        for n,la,lo,h in FOTO:
            g.evaluate(f"(()=>{{const D=GTV_DBG;D.croLeave();D.CROD.on=false;D.S.boat=null;D.S.lat={la};D.S.lng={lo};D.S.fl=0;D.S.hdg=D.S.yaw={h};if(D.S.cam){{D.S.cam.lat={la};D.S.cam.lng={lo}}}}})()"); g.wait_for_timeout(20000)
            g.evaluate(f"(()=>{{const S=GTV_DBG.S;S.lat={la};S.lng={lo};S.hdg=S.yaw={h}}})()"); g.wait_for_timeout(2500)
            print(n,g.evaluate("(()=>{const R=GTV_DBG.ROADD;return [R.dyn&&R.dyn.length,R.g&&R.g.userData.conta,!!R.fa,GTV_DBG.S.fpsLast]})()"),flush=True); g.screenshot(path=f'{D}/{n}.png',timeout=120000)
        print('\n'.join(dict.fromkeys(g.E)) [:3000]); b.close()
