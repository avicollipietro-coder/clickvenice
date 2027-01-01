import sys,http.server,threading,functools
from playwright.sync_api import sync_playwright
R='/home/claude/clickvenice';H=functools.partial(http.server.SimpleHTTPRequestHandler,directory=R);H.log_message=lambda *a:0
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
    def do_GET(s):
        if s.path=='/g':s.send_response(200);s.send_header('content-type','text/html');s.end_headers();s.wfile.write(P.encode())
        else:super().do_GET()
P='''<body style="margin:0"><script type="importmap">{"imports":{"three":"/vendor/three.module.min.js"}}</script><script type="module">
import * as T from "/vendor/three.module.min.js";import {GLTFLoader} from "/vendor/GLTFLoader.js";
const gl=await new GLTFLoader().loadAsync("/gtvenice/statue.glb?"+Math.random());const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});document.body.append(r.domElement);r.setClearColor(0x9fb8c8);
window.foto=(L,cols,w,h,a)=>{r.setSize(cols*w,Math.ceil(L.length/cols)*h);r.setScissorTest(true);L.forEach((n,i)=>{const s=new T.Scene();s.add(new T.HemisphereLight(0xffffff,0x8a8070,2));const q=new T.DirectionalLight(0xfff4e0,2.4);q.position.set(-40,80,60);s.add(q);const o=gl.scene.getObjectByName(n).clone();o.material=new T.MeshLambertMaterial({vertexColors:true});s.add(o);const b=new T.Box3().setFromObject(o),c=b.getCenter(new T.Vector3()),z=b.getSize(new T.Vector3());const [y0,y1]=window.Y||[b.min.y,b.max.y];c.y=(y0+y1)/2;const d=Math.max((y1-y0),window.Y?0:Math.max(z.x,z.z)*h/w*.9)*1.75,k=new T.PerspectiveCamera(35,w/h,.1,200);k.position.set(c.x+Math.sin(a)*d,c.y+d*.12,c.z+Math.cos(a)*d);k.lookAt(c);const x=i%cols*w,y=(Math.ceil(L.length/cols)-1-Math.floor(i/cols))*h;r.setViewport(x,y,w,h);r.setScissor(x,y,w,h);r.render(s,k)})};window.ok=1</script>'''
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=R));threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']);g=b.new_page(viewport={'width':1600,'height':1000});g.on('pageerror',lambda e:print(e));g.goto(f'http://127.0.0.1:{s.server_address[1]}/g');g.wait_for_function('window.ok')
    L=sys.argv[2].split(',');a=float(sys.argv[3]);c=int(sys.argv[4]);w,h=int(sys.argv[5]),int(sys.argv[6])
    if len(sys.argv)>7:g.evaluate('window.Y=['+sys.argv[7]+']')
    g.evaluate(f'foto({L!r},{c},{w},{h},{a})');g.locator('canvas').screenshot(path=sys.argv[1])
