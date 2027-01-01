import sys;sys.path.insert(0,'/home/claude/lab/pt')
from p import *;from acqua import *
import matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as plt,re,json
T=json.loads('['+','.join(re.findall(r'(\[4\d\.\d+,1\d\.\d+,[^\]]+\])',open('/home/claude/clickvenice/ponti-veri.js').read()))+']')
P=[(45.436494,12.338588),(45.435409,12.340417),(45.435898,12.341864),(45.438273,12.32803),(45.442153,12.337917),(45.441316,12.330974),(45.439941,12.333777),(45.438203,12.331798),(45.438436,12.330526),(45.43431,12.331377),(45.434762,12.330299),(45.438828,12.339847)]
fig,ax=plt.subplots(3,4,figsize=(16,12))
def dr(a,g,**k):
    for G in getattr(g,'geoms',[g]):
        if G.geom_type=='Polygon': a.fill(*G.exterior.xy,**k)
for a,(la,lo) in zip(ax.flat,P):
    c=xy([[la,lo]])[0] if True else 0
    q=Point(c).buffer(17) if 'Point' in globals() else None
    from shapely.geometry import box
    q=box(c[0]-16,c[1]-16,c[0]+16,c[1]+16)
    dr(a,AC.intersection(q),color='#8cf');[dr(a,b.intersection(q),color='#999',alpha=.6,ec='k') for b in B if b.intersects(q)]
    for w in FP:
        g=Polygon(xy(w['g'])); 
        if g.intersects(q): dr(a,g,fill=False,ec='g',lw=2)
    for h in HW:
        s=xy(h['g']);
        if any(abs(x-c[0])<30 and abs(y-c[1])<30 for x,y in s): a.plot(*zip(*s),'m',lw=1)
    for t in T:
        m=xy([[t[0],t[1]]])[0]
        if math.hypot(m[0]-c[0],m[1]-c[1])<20:
            r=math.radians(t[2]);u=(math.sin(r),math.cos(r));v=(u[1],-u[0]);K=[(m[0]+u[0]*s*t[3]/2+v[0]*z*t[4]/2,m[1]+u[1]*s*t[3]/2+v[1]*z*t[4]/2) for s,z in((-1,-1),(1,-1),(1,1),(-1,1),(-1,-1))];a.plot(*zip(*K),'r',lw=2)
    a.set_xlim(c[0]-16,c[0]+16);a.set_ylim(c[1]-16,c[1]+16);a.set_aspect('equal');a.set_title(str(la))
plt.tight_layout();plt.savefig('/home/claude/lab/pt/bl.png',dpi=70)
