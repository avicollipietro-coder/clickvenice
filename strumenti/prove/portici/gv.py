import json,math,re,threading,http.server,functools,sys,os
import mapbox_vector_tile as mvt
from shapely.geometry import Polygon,LineString,box as BX,mapping
from shapely.ops import polygonize,unary_union
from playwright.sync_api import sync_playwright
R='/home/claude/clickvenice'; Z=14
d=json.load(open('/home/claude/lab/osm.json')); O=(45.4389,12.3345); KX=111320*math.cos(math.radians(O[0]))
M=lambda e,n:(O[0]+n/111320,O[1]+e/KX)
f=lambda p:((p[1]+180)/360*2**Z,(1-math.asinh(math.tan(math.radians(p[0])))/math.pi)/2*2**Z)
SH=[(28,75),(42.6,63.5),(53.5,52),(80.8,21),(94.5,4.5),(105,-13),(112.7,-31),(114,-50),(106,-72),(95,-95),(60,-140)]
WAT=[M(*p) for p in SH+[(170,-140),(220,-50),(190,140),(-60,140)]]
def feats():
    B=[];T=[]
    for e in d:
        t=e['t']
        if e.get('g'): rs=[e['g']];inn=[]
        else: rs=[m['g'] for m in e['m'] if m['r']=='outer'];inn=[m['g'] for m in e['m'] if m['r']=='inner']
        if 'building' in t or 'building:part' in t:
            try: P=unary_union(list(polygonize(unary_union([LineString([f(p) for p in r]) for r in rs]))))
            except Exception: continue
            for i in inn: P=P.difference(Polygon([f(p) for p in i]))
            h=float(t['height']) if 'height' in t else float(t['building:levels'])*3.66 if 'building:levels' in t else 5
            B.append((P,dict(render_height=h,render_min_height=float(t.get('min_height',0)))))
        if t.get('highway') and t.get('tunnel')=='building_passage' and e.get('g'): T.append((LineString([f(p) for p in e['g']]),{'class':'path','brunnel':'tunnel'}))
        if t.get('man_made')=='pier' and len(e.get('g') or [])>3: T.append((Polygon([f(p) for p in e['g']]),{'class':'pier'}))
    return B,T
B,T=feats(); W=Polygon([f(p) for p in WAT])
def tile(z,x,y):
    if z!=14: return b''
    c=BX(x-.02,y-.02,x+1.02,y+1.02); L=[]
    def q(G): return [{'geometry':g.intersection(c),'properties':p} for g,p in G if g.is_valid and g.intersects(c) and not g.intersection(c).is_empty]
    for n,G in(('building',B),('transportation',T),('water',[(W,{'class':'river'})])): L.append({'name':n,'features':q(G)})
    return mvt.encode(L,default_options={'quantize_bounds':(x,y,x+1,y+1),'extents':4096,'y_coord_down':True})
# y cresce verso il basso gia' nelle coordinate
STYLE={'version':8,'sources':{'openmaptiles':{'type':'vector','tiles':['https://tiles.openfreemap.org/t/{z}/{x}/{y}.pbf'],'minzoom':0,'maxzoom':14}},'glyphs':'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
 'layers':[{'id':'background','type':'background','paint':{'background-color':'#d8d2c6'}},{'id':'water','type':'fill','source':'openmaptiles','source-layer':'water','paint':{'fill-color':'#7fb0b8'}},{'id':'building','type':'fill','source':'openmaptiles','source-layer':'building','paint':{'fill-color':'#c9b9a5'}},{'id':'building-3d','type':'fill-extrusion','source':'openmaptiles','source-layer':'building','minzoom':14,'paint':{'fill-extrusion-color':'#b66','fill-extrusion-height':['get','render_height'],'fill-extrusion-base':['get','render_min_height'],'fill-extrusion-opacity':1}}]}
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
def avvia(p,url,vp=(900,520),js='',root=None):
    s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=root or R)); threading.Thread(target=s.serve_forever,daemon=True).start()
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox'])
    x=b.new_context(viewport={'width':vp[0],'height':vp[1]},service_workers='block',locale='it-IT')
    def rt(r):
        u=r.request.url
        if 'localhost' in u: return r.continue_()
        HH={'access-control-allow-origin':'*'}
        m=re.search(r'openfreemap\.org/t/(\d+)/(\d+)/(\d+)',u)
        if m: return r.fulfill(body=tile(*map(int,m.groups())),headers=HH,content_type='application/x-protobuf')
        if 'openfreemap.org/styles' in u: return r.fulfill(json=STYLE,headers=HH)
        m=re.search(r'unpkg\.com/maplibre-gl@[^/]+/(dist/.*)',u)
        if m: return r.fulfill(path='/home/claude/lab/ml/node_modules/maplibre-gl/'+m[1],headers=HH)
        r.abort()
    x.route('**/*',rt); g=x.new_page(); E=[]
    g.on('pageerror',lambda e:E.append('ERR '+str(e)[:300])); g.on('console',lambda m:E.append(m.type+' '+m.text[:250]) if m.type in('error','warning') and 'net::' not in m.text and 'GL Driver' not in m.text and 'ERR_' not in m.text else 0)
    if js: g.add_init_script(js)
    g.goto(f'http://localhost:{s.server_address[1]}/{url}'); g.E=E; return b,g
