import sys;sys.path.insert(0,'/home/claude/lab/pt')
from p import *; from acqua import *
from shapely.geometry import LineString,Point
from shapely import affinity
import numpy as np
PTG=set(map(int,re.findall(r'\[(\d{9,10}), "',open('/home/claude/clickvenice/ponti-grandi.js').read())))
def segs(g):
    for G in getattr(g,'geoms',[g]):
        if G.geom_type=='LineString':
            c=list(G.coords)
            for a,b in zip(c,c[1:]): yield a,b
def asse(w):
    p=make_valid(Polygon(xy(w['g'])));dentro=COP.contains(p);i=p.intersection(AC) if dentro else p
    if i.area<3: return None
    i=unary_union([x for x in getattr(i,'geoms',[i]) if x.geom_type=='Polygon' and x.area>.4])
    if i.is_empty: return None
    # direzione: i parapetti sono i lati della pianta che stanno sull'acqua
    bd=p.boundary.intersection(i.buffer(.6)) if dentro else p.boundary
    S=[(math.hypot(b[0]-a[0],b[1]-a[1]),math.atan2(b[0]-a[0],b[1]-a[1])) for a,b in segs(bd)]
    # vie sopra: aiuto per i ponti corti e larghi
    V=[(l,t,LineString([a,b])) for h in HW for a,b in segs(LineString(xy(h['g']))) if Point(a).distance(i)<12 for l,t in [(math.hypot(b[0]-a[0],b[1]-a[1]),math.atan2(b[0]-a[0],b[1]-a[1]))] if LineString([a,b]).intersection(i).length>.5]
    AL=AC.intersection(p.buffer(35)) if dentro else None
    best=None;c0=i.centroid
    def corsa(t):   # quanta acqua c'è lungo l'asse, da riva a riva
        L=LineString([(c0.x-math.sin(t)*30,c0.y-math.cos(t)*30),(c0.x+math.sin(t)*30,c0.y+math.cos(t)*30)]).intersection(AL)
        return max([g.length for g in getattr(L,'geoms',[L]) if g.distance(c0)<1.5] or [1])
    cm=min(corsa(math.radians(k*5)) for k in range(36)) if dentro else 1
    for k in range(180):
        t=math.radians(k);s=sum(l*max(0,1-abs(math.sin(x-t))/math.sin(math.radians(6))) for l,x in S);s+=sum(.8*min(l,g.intersection(i).length)*abs(math.cos(x-t))**8 for l,x,g in V)
        if dentro and w['id'] not in (1232484227,556252339,556014033): s/=1+(max(0,corsa(t)/cm-1.7)*1.5)**2
        if best is None or s>best[0]: best=(s,t)
    t=best[1]
    # media fine attorno alla direzione migliore
    sx=sum(l*math.sin(2*x) for l,x in S if abs(math.sin(x-t))<math.sin(math.radians(6)));cx=sum(l*math.cos(2*x) for l,x in S if abs(math.sin(x-t))<math.sin(math.radians(6)))
    if sx or cx: t=math.atan2(sx,cx)/2
    u=(math.sin(t),math.cos(t));v=(u[1],-u[0])
    c=i.centroid
    def est(g,d): 
        q=[x*d[0]+y*d[1] for G in getattr(g,'geoms',[g]) for x,y in (G.exterior.coords if G.geom_type=='Polygon' else [])];return min(q),max(q)
    a0,a1=est(i,u);f0,f1=est(p,u);W=i.area/max(.5,(a1-a0)) if dentro else p.area/(f1-f0)
    # larghezza = corda media di traverso nel tratto sull'acqua
    Ws=[];off=[]
    for s in np.linspace(a0+.15*(a1-a0),a1-.15*(a1-a0),9):
        L=LineString([(u[0]*s+v[0]*q,u[1]*s+v[1]*q) for q in (c.x*v[0]+c.y*v[1]-20,c.x*v[0]+c.y*v[1]+20)]).intersection(p)
        if L.geom_type=='MultiLineString': L=max(L.geoms,key=lambda x:x.length)
        if L.is_empty or L.geom_type!='LineString': continue
        m=L.interpolate(.5,True);Ws.append(L.length);off.append(m.x*v[0]+m.y*v[1])
    if Ws: W=float(np.median(Ws));o=float(np.median(off))
    else: o=c.x*v[0]+c.y*v[1]
    m=((a0+a1)/2*u[0]+o*v[0],(a0+a1)/2*u[1]+o*v[1])
    # i capi devono arrivare a terra: si allunga finché sotto c'è acqua (rive della mappa un po' semplificate)
    C0=(a0+a1)/2;e0,e1=a0,a1
    if dentro:
        for z in (-.38,0,.38):
            at=lambda s:AL.contains(Point(u[0]*s+v[0]*(o+z*W),u[1]*s+v[1]*(o+z*W)))
            s=a0
            while at(s-.15) and s>a0-4: s-=.25
            if s>a0-4: e0=min(e0,s)
            s=a1
            while at(s+.15) and s<a1+4: s+=.25
            if s<a1+4: e1=max(e1,s)
    else:
        q=(f1-f0)*.12;e0,e1=f0+q,f1-q
    m=((e0+e1)/2*u[0]+o*v[0],(e0+e1)/2*u[1]+o*v[1])
    return dict(L=e1-e0+1.8,id=w['id'],n=w['t'].get('name'),m=m,b=math.degrees(t)%180,wat=a1-a0,foot=f1-f0,W=W,dentro=dentro,p=p,st=w['t'].get('bridge:structure'),
      sup=Counter(h['t'].get('surface') for h in HW if LineString(xy(h['g'])).intersection(p).length>1),acc=w['t'].get('access'))
from collections import Counter
import pickle
_f=os.path.dirname(__file__)+'/R.pkl';_s=str(os.path.getmtime(__file__))
R=None
if os.path.exists(_f):
    _a,_b=pickle.load(open(_f,'rb'))
    if _a==_s: R=_b
if R is None: R=[a for w in FP if w['id'] not in PTG for a in [asse(w)] if a];pickle.dump((_s,R),open(_f,'wb'))
