import mapbox_vector_tile as M,glob,math,os
from shapely.geometry import shape,Polygon,MultiPolygon
from shapely.ops import unary_union
from shapely import make_valid
from p import KX,KY
n=2**14;A=[];T=[]
def ll(X,Y,x,y): 
    lo=(X+x/4096)/n*360-180; la=math.degrees(math.atan(math.sinh(math.pi*(1-2*(Y+y/4096)/n)))); return ((lo-12.33)*KX,(la-45.437)*KY)
B=[]
for f in glob.glob(os.path.dirname(__file__)+'/../tz/*.pbf'):
    X,Y=map(int,os.path.basename(f)[:-4].split('_'));b=open(f,'rb').read()
    if b[:2]==b'\x1f\x8b': import gzip;b=gzip.decompress(b)
    d=M.decode(b,default_options={'y_coord_down':True}) if len(b)>50 else {}
    q=Polygon([ll(X,Y,0,0),ll(X,Y,4096,0),ll(X,Y,4096,4096),ll(X,Y,0,4096)]);T.append(q)
    for lay,O in(('water',A),('building',B)):
      for ft in d.get(lay,{}).get('features',[]):
        g=ft['geometry']
        if 'Polygon' not in g['type']: continue
        P=[g['coordinates']] if g['type']=='Polygon' else g['coordinates']
        for R in P: O.append(make_valid(Polygon([ll(X,Y,*c) for c in R[0]],[[ll(X,Y,*c) for c in r] for r in R[1:] if len(r)>3])).intersection(q))
AC=unary_union(A);COP=unary_union(T)
