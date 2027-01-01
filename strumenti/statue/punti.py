#!/usr/bin/env python3
"""osm.json + edifici.txt (OpenStreetMap, © contributors, ODbL; 01/01/2027) → ../../dati/statue.json
w = pozzi [lat, lng, rotta, forma 0-3]; s = statue [lat, lng, rotta verso cui guardano, modello, nome]; via = punti degli «edifici» della mappa che in realtà sono monumenti.
Scartati: lapidi, stele, pietre d'inciampo, opere dentro gli edifici o di artisti moderni. L'orientamento vero non è su OpenStreetMap: dove non è scritto a mano in S si guarda verso lo spazio più aperto."""
import json,math,os,zlib
from shapely.geometry import Polygon,Point,LineString
from shapely.strtree import STRtree
Q=os.path.dirname(os.path.abspath(__file__))+'/';KY=111320;KX=KY*math.cos(math.radians(45.4365));xy=lambda la,lo:((lo-12.335)*KX,(la-45.4365)*KY)
B=[]
for l in open(Q+'edifici.txt'):
    i,g=l.strip().split('|');p=[xy(45+int(a.split()[0])/1e6,12+int(a.split()[1])/1e6) for a in g.split(',')]
    if len(p)>3:
        q=Polygon(p).buffer(0)
        if q.area>1:B.append((i,q))
MON={'555624958','555645445','430963095','431003750','555724904','560265189'};B=[b for b in B if b[0] not in MON];T=STRtree([b[1] for b in B])
vic=lambda p,r:[B[i][1] for i in T.query(p.buffer(r))]
def libero(x,y,r=34):
    """distanza libera nelle 72 direzioni, smussata; ritorna (rotta migliore, metri)"""
    P=Point(x,y);V=vic(P,r);d=[]
    for k in range(72):
        a=math.radians(k*5);s=LineString([(x,y),(x+math.sin(a)*r,y+math.cos(a)*r)]);d.append(min([r]+[P.distance(s.intersection(v)) for v in V if s.intersects(v)]))
    m=[sum(d[(k+j)%72]*(7-abs(j)) for j in range(-6,7))/49 for k in range(72)];k=max(range(72),key=lambda k:m[k])
    if m[k]<33:return k*5,m[k]
    vx,vy=(sum(q*f(math.radians(k*5)) for k,q in enumerate(d)) for f in(math.sin,math.cos))
    if math.hypot(vx,vy)<40:return 215,r          # tutto aperto (Giardini): verso il Bacino
    return round(math.degrees(math.atan2(vx,vy))%360),math.hypot(vx,vy)/72
def muro(x,y):
    """rotta del lato di casa più vicino, per mettere dritti i pozzi"""
    P=Point(x,y);b=None
    for v in vic(P,30):
        c=list(v.exterior.coords)
        for a,e in zip(c,c[1:]):
            l=math.dist(a,e)
            if l>3:
                d=P.distance(LineString([a,e]))
                if b is None or d<b[0]:b=(d,math.degrees(math.atan2(e[0]-a[0],e[1]-a[1]))%90)
    return b[1] if b else 0
O=json.load(open(Q+'osm.json'));W=[];S=[];fuori=0
GIA=[(45.4345125,12.35908,9),(45.4341,12.3270,14)]   # vere già fatte nei 3D di San Pietro di Castello e di Ca' Foscari
for i,la,lo,t in O:
    if t.get('man_made')!='water_well' and t.get('historic') not in('well','water_well'):continue
    x,y=xy(la,lo);p=Point(x,y)
    if any(math.dist((x,y),xy(a,b))<r for a,b,r in GIA) or any(v.contains(p) and v.exterior.distance(p)>.6 for v in vic(p,3)) or any(math.dist((x,y),xy(*w[:2]))<1.8 for w in W):fuori+=1;continue
    h=zlib.crc32(i.encode())
    W.append([la,lo,round(muro(x,y)),[0,0,1,1,1,2,3,3][h%8]])
# statue: id OpenStreetMap → (modello, rotta o None, nome). Rotte a mano: pianta di OpenStreetMap + come le ricorda Claude, da confermare
M={'w138802520':('goldoni',204),'w138802347':('manin',248),'w586685853':('tommaseo',208),'n1627393284':('sarpi',None),'w555645445':('colleoni',288),'w555624958':('re',257),'n5366418394':('garibaldi',None),'n2190650736':('gobbo',133),'n13078398238':('moro',None),
 'n5365628149':('uomoM',None),'n10079286694':('uomoM',None),'n10296914134':('uomoB',None),'n10081576409':('uomoM',None),'n10079365063':('uomoB',None),'n10081576411':('uomoM',None),'n3337135504':('antico',None),'n1738026531':('allegoria',None),'n11377813860':('antico',None),
 'n6400790885':('bustoP',None),'n10081576407':('bustoB',None),'n10081665567':('bustoB',None),'n10216917603':('bustoB',None),'n10216917604':('bustoP',None),'n10296917116':('bustoB',None),'n5564763686':('donna',None),'n5360634642':('donna',None),
 'n1867916176':('obelisco',None),'w555724904':('colonna',0),'n11302126280':('leonecol',None),'n9237251221':('antico',None),'n5368599310':('donna',None),'n4919658951':('antico',None)}
GEN=['donna','antico','allegoria','bambino']
for i,la,lo,t in O:
    if i in M:m,r=M[i]
    elif t.get('artwork_type')=='statue' and 45.4278<la<45.4302 and 12.3552<lo<12.3580:m,r=GEN[zlib.crc32(i.encode())%4],None   # statue senza nome dei Giardini
    else:continue
    x,y=xy(la,lo);p=Point(x,y);b=[v for v in vic(p,4) if v.distance(p)<1.5];nota=''
    if any(v.contains(p) for v in b):
        v=next(v for v in b if v.contains(p));d=v.exterior.distance(p);nota=f'DENTRO una casa di {d:.1f} m, {v.area:.0f} m2'
    a,l=libero(x,y)
    if m=='gobbo':x,y=x+math.sin(math.radians(r))*1.9,y+math.cos(math.radians(r))*1.9;la,lo=round(45.4365+y/KY,6),round(12.335+x/KX,6)   # la scaletta gli sta dietro: staccato dai portici
    if b and m in('moro','donna','antico'):   # contro il muro: davanti = via dal muro
        v=min(b,key=lambda v:v.exterior.distance(p));q=v.exterior.interpolate(v.exterior.project(p));s=-1 if v.contains(p) else 1;ux,uy=(x-q.x)*s,(y-q.y)*s;n=math.hypot(ux,uy)
        if n>.05:a=round(math.degrees(math.atan2(ux,uy))%360);k=.62;x,y=q.x+ux/n*k,q.y+uy/n*k;la,lo=round(45.4365+y/KY,6),round(12.335+x/KX,6);nota+=' spostata'
    S.append([la,lo,a if r is None else r,m,t.get('name','')]);print(i,m,S[-1][:3],t.get('name','')[:34],'libero %.0f'%l,nota)
for c,m,r,n in(((45.4333491,12.3399094),'marco',90,'Colonna di San Marco'),((45.4332846,12.3396561),'todaro',180,'Colonna di San Todaro')):S.append([*c,r,m,n])
json.dump(dict(w=W,s=S,via=[[45.439204,12.341363],[45.433896,12.343344],[45.4333491,12.3399094],[45.4332846,12.3396561],[45.43697,12.336243]]),open(Q+'../../dati/statue.json','w'),ensure_ascii=False,separators=(',',':'))
print('pozzi',len(W),'scartati',fuori,'statue',len(S))
