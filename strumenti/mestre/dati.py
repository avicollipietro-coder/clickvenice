#!/usr/bin/env python3
"""tram/verde/alberi.osm.json.gz (OpenStreetMap, © contributors, ODbL; 02/01/2027, riquadro 45.445-45.525 / 12.185-12.30) →
   ../../gtvenice/tram.json        giri delle due linee del tram: punti, tempi, soste, tratto in galleria
   ../../dati/verde-mestre.json    prati, parchi, campi e alberi di terraferma (stesso formato di verde.json)
Binari, sensi e fermate sono quelli veri; velocità, soste e numero dei tram li ha scelti Claude. Il T1 qui gira a San Giuliano: il ponte della Libertà non si fa."""
import json,gzip,math,heapq,os
from shapely.geometry import Polygon,Point,LineString
from shapely.ops import unary_union
Q=os.path.dirname(os.path.abspath(__file__))+'/'; leggi=lambda n:json.load(gzip.open(Q+n+'.osm.json.gz','rt'))
LA,LO=45.485,12.245; KY=111320; KX=KY*math.cos(math.radians(LA)); xy=lambda la,lo:((lo-LO)*KX,(la-LA)*KY); ll=lambda p:(LA+p[1]/KY,LO+p[0]/KX)
# ---------------- tram
E=leggi('tram'); G={}; TUN=set()
for e in E:
    if e.get('tags',{}).get('railway')!='tram': continue
    g=[(q['lat'],q['lon']) for q in e['geometry']]; yard=3 if e['tags'].get('service') else 1
    for a,b in zip(g,g[1:]):
        d=math.dist(xy(*a),xy(*b)); G.setdefault(a,[]).append((b,d*yard)); G.setdefault(b,[])
        if e['tags'].get('oneway')!='yes': G[b].append((a,d*12))      # contromano solo dove non c'è altro
        if e['tags'].get('tunnel'): TUN|={(a,b),(b,a)}
def strada(A,B):
    D={A:0}; P={}; h=[(0,A)]
    while h:
        d,n=heapq.heappop(h)
        if n==B: break
        if d>D[n]: continue
        for m,w in G[n]:
            if d+w<D.get(m,1e18): D[m]=d+w; P[m]=n; heapq.heappush(h,(d+w,m))
    L=[B]
    while L[-1]!=A: L.append(P[L[-1]])
    return L[::-1]
vic=lambda la,lo:min(G,key=lambda n:math.dist(xy(*n),xy(la,lo)))
NOMI={'Triestina Monte Cimon':'Monte Cimon','Monte Celo Favaro':'Favaro','Piazzale Giovanacci':'Giovannacci','Cappuccina Villa ErizzoM9':'Villa Erizzo M9','Mestre Centro A1':'Mestre Centro','Mestre Centro A2':'Mestre Centro','Mestre Centro A4':'Mestre Centro','Rinascita Emmer':'Emmer','Rinascita Beccaria':'Beccaria','Cafasso Bottenigo':'Bottenigo','Salamonio Marghera':'Salamonio','Orlanda San Giuliano':'San Giuliano','Lavelli Paolucci':'Paolucci',"Sant'Antonio Municipio":'Municipio Marghera','San Marco Forte Marghera':'Forte Marghera','Pastrello':'Pastrello'}
def nome(n):
    if n in NOMI: return NOMI[n]
    for p in("San Dona' ","San Donà ","Ca' Rossa ","Cappuccina ","San Marco "):
        if n.startswith(p): return n[len(p):]
    return n
ST=[(nome(e['tags'].get('name') or 'Giovannacci'),xy(e['lat'],e['lon'])) for e in E if e.get('tags',{}).get('railway')=='tram_stop']
def fitta(P,passo=4):
    out=[P[0]]
    for a,b in zip(P,P[1:]):
        d=math.dist(a[:2],b[:2]); n=max(1,round(d/passo))
        for i in range(1,n+1): out.append((a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n,a[2]))
    return out
LUN=30
def linea(nm,capo,fondo,q):
    """capo, fondo = (punto dove finisce l'andata/ritorno che arriva, punto da cui riparte)"""
    def gamba(A,B):
        L=strada(vic(*A),vic(*B)); return [xy(*a)+((a,b) in TUN,) for a,b in zip(L,L[1:])]+[xy(*L[-1])+(False,)]
    a=gamba(capo[1],fondo[0]); b=gamba(fondo[1],capo[0])
    def coda(P,m):      # ultimi m metri al contrario: il tram riparte dalla parte opposta
        R=[P[-1]]; s=0
        for p in P[-2::-1]:
            s+=math.dist(R[-1][:2],p[:2]); R.append(p)
            if s>m: break
        return [(x,y,False) for x,y,_ in R]
    def attacca(R,P):   # scambio: dal fondo della coda al binario opposto, 18 m più avanti
        e=R[-1]; i=min(range(len(P)),key=lambda i:math.dist(P[i][:2],e[:2])); s=0
        while i<len(P)-1 and s<18: s+=math.dist(P[i][:2],P[i+1][:2]); i+=1
        return R+P[i:]
    A=fitta(a); B=fitta(b); A2=attacca(coda(B,LUN+4),A); B2=attacca(coda(A,LUN+4),B)
    out=[]; t=0; T=[]; F=[]; VA=[]
    for k,P in enumerate((A2,B2)):
        s=[0]
        for u,v in zip(P,P[1:]): s.append(s[-1]+math.dist(u[:2],v[:2]))
        n=len(P); vm=[]
        for i in range(n):       # curva: raggio da tre punti a ~10 m
            a0,c0=P[max(0,i-3)],P[min(n-1,i+3)]; x1,y1=P[i][0]-a0[0],P[i][1]-a0[1]; x2,y2=c0[0]-P[i][0],c0[1]-P[i][1]; an=abs(math.atan2(x1*y2-y1*x2,x1*x2+y1*y2)) if (x1 or y1) and (x2 or y2) else 0; l=(math.hypot(x1,y1)+math.hypot(x2,y2))/2; r=l/an if an>.01 else 1e9
            vm.append(max(2.6,min(12.5,math.sqrt(.75*r))))
        fer={}
        altra=(B2,A2)[k]
        for N,p in ST:           # il punto della fermata è la banchina: vale per il binario più vicino, e dice da che parte sta
            i=min(range(n),key=lambda i:math.dist(P[i][:2],p)); d=math.dist(P[i][:2],p)
            if d<5.1 and s[i]>LUN+2 and d<=min(math.dist(q[:2],p) for q in altra)+.01:
                a0,c0=P[max(0,i-2)],P[min(n-1,i+2)]; z=(c0[0]-a0[0])*(p[1]-P[i][1])-(c0[1]-a0[1])*(p[0]-P[i][0]); fer[i]=(N,1 if z<=0 or d<1 else -1)   # 1 = a destra
        K=sorted(fer); K=[i for j,i in enumerate(K) if not j or s[i]-s[K[j-1]]>60]
        for i in K: vm[i]=0
        vm[0]=0; vm[-1]=0
        for i in range(1,n): vm[i]=min(vm[i],math.sqrt(vm[i-1]**2+2*.95*(s[i]-s[i-1])))
        for i in range(n-2,-1,-1): vm[i]=min(vm[i],math.sqrt(vm[i+1]**2+2*.95*(s[i+1]-s[i])))
        i0=next(i for i in range(n) if s[i]>=LUN)      # la testa parte da qui
        base=len(out); tt=[0]*n
        for i in range(i0,n):
            if i>i0:
                v=(vm[i]+vm[i-1])/2; t+=(s[i]-s[i-1])/max(v,.35)
            tt[i]=t
            if i in K and i!=n-1: F.append([k,round(s[i],1),round(t,1),*fer[i]]); T.append((k,s[i],t)); t+=16; T.append((k,s[i],t)); continue
            T.append((k,s[i],t))
        t+=14; T.append((k,s[-1],t)); VA.append(s[-1]); out.append((P,s))
    if os.environ.get('V'):
        for N,p in ST: print('   ',N,*[round(min(math.dist(q[:2],p) for q in P),1) for P in (A2,B2)])
    # semplifica il tempo: un campione ogni ~12 m più soste
    R=[]; 
    for i,(k,s,t0) in enumerate(T):
        if not R or i==len(T)-1 or k!=R[-1][0] or T[i+1][0]!=k or s-R[-1][1]>12 or T[i+1][1]==s or T[i-1][1]==s: R.append((k,s,t0))
    gal=[]
    for k,(P,s) in enumerate(out):
        z=[s[i] for i in range(len(P)) if P[i][2]]
        if z: gal.append([k,round(min(z),1),round(max(z)+4,1)])
    print(nm,'andata',round(VA[0]),'ritorno',round(VA[1]),'giro min',round(t/60,1),'tram',q,'ogni min',round(t/60/q,1),'galleria',gal); print('  ',[f[3] for f in F if f[0]==0]); print('  ',[f[3] for f in F if f[0]==1])
    # semplificazione della linea a 4 cm
    gb=[]
    for P,s in out:
        g=LineString([p[:2] for p in P]).simplify(.04); flat=[]; u=[0,0]
        for x,y in g.coords:
            la,lo=ll((x,y)); q0=[round(la*1e6),round(lo*1e6)]; flat+=[q0[0]-u[0],q0[1]-u[1]]; u=q0
        gb.append(flat)
    return dict(n=nm,q=q,T=round(t,1),g=gb,t=[x for r in R for x in(r[0],round(r[1],1),round(r[2],1))],f=F,gal=gal),out
t1,o1=linea('T1',((45.50593,12.29088),(45.50589,12.29091)),((45.47143,12.26948),(45.4714,12.26953)),9)
t2,o2=linea('T2',((45.49318,12.24543),(45.49323,12.24555)),((45.46580,12.21440),(45.46576,12.21445)),6)
json.dump(dict(fonte='© OpenStreetMap contributors, ODbL',l=[t1,t2]),open(Q+'../../gtvenice/tram.json','w'),separators=(',',':'),ensure_ascii=False)
binari=unary_union([LineString([p[:2] for p in P]) for o in(o1,o2) for P,s in o])
# ---------------- verde
V=leggi('verde'); old=json.load(open(Q+'../../dati/verde.json')); dentro=lambda la,lo:45.33<la<45.50 and 12.28<lo<12.43
TIP={'park':'p','garden':'p','nature_reserve':'g','golf_course':'g','pitch':'s','grass':'g','forest':'w','meadow':'g','recreation_ground':'g','cemetery':'m','orchard':'v','vineyard':'v','farmland':'c','village_green':'g','flowerbed':'b','wood':'w','scrub':'b','grassland':'g','heath':'g','tree_row':'t'}
A=[]; n0=0
def anello(g): return [(q['lat'],q['lon']) for q in g]
def r5(r): return [[round(a,5),round(b,5)] for a,b in r]
for e in V:
    t=e.get('tags',{}); k=next((TIP[t[c]] for c in('leisure','natural','landuse') if t.get(c) in TIP),None)
    if not k: continue
    if k=='s' and t.get('surface') in('asphalt','concrete','acrylic','paved','artificial_turf','clay','tartan') or t.get('sport') in('tennis','basketball','skateboard','padel'): continue
    if k=='t': 
        g=anello(e['geometry']); 
        if not dentro(*g[0]): A.append(['t',r5(g)])
        continue
    if e['type']=='way': outs,ins=[anello(e['geometry'])],[]
    else:
        from shapely.ops import polygonize
        gl=lambda r:list(polygonize(unary_union([LineString(anello(m['geometry'])) for m in e.get('members',[]) if m.get('role')==r and m.get('geometry')]))) if any(m.get('role')==r for m in e.get('members',[])) else []
        outs=[list(p.exterior.coords) for p in gl('outer')]; ins=[list(p.exterior.coords) for p in gl('inner')]
    for o in outs:
        if len(o)<4 or dentro(sum(p[0] for p in o)/len(o),sum(p[1] for p in o)/len(o)): continue
        P=Polygon([xy(*p) for p in o],[[xy(*p) for p in i] for i in ins if Polygon(o).contains(Point(i[0]))]).buffer(0)
        if k!='c': P=P.difference(binari.buffer(1.9))
        for p in (P.geoms if P.geom_type=='MultiPolygon' else [P]):
            p=p.simplify(2.5 if k=='c' else .7)
            if p.is_empty or p.area<(2500 if k=='c' else 25) or p.geom_type!='Polygon': continue
            A.append([k]+[r5([ll(q) for q in r.coords]) for r in [p.exterior]+list(p.interiors)])
T=[t for t in leggi('alberi') if not dentro(*t) and binari.distance(Point(xy(*t)))>2.6]
d=dict(fonte=old['fonte'],a=A,t=T); f=Q+'../../dati/verde-mestre.json'; json.dump(d,open(f,'w'),separators=(',',':'),ensure_ascii=False)
import collections; print('verde',collections.Counter(a[0] for a in A),'alberi',len(T),os.path.getsize(f)//1024,'KB; tram.json',os.path.getsize(Q+'../../gtvenice/tram.json')//1024,'KB')
