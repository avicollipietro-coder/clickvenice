# foto dei modelli di mestre.js da vicino: python3 mo.py <cartella> [nomi]
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+'/../portici')
s=open(os.path.dirname(os.path.abspath(__file__))+'/../portici/gv.py').read().replace("d=json.load(open('/home/claude/lab/osm.json'))","d=[]"); exec(s)
V=dict(torre=[(104.6,109,12),(-26,-40,6),(20,42,8)],chiesa=[(-50,-108,9),(-52,8,2),(-60,-30,14)],museo=[(-32,-243,8),(10,75,10),(-75,-20,25)],stazione=[(-740,-1270,6),(40,80,6),(-30,70,30)],fungo=[(-1585,-1492,30),(25,-70,-10)],heritage=[(-167,-3177,26),(40,-85,-15)])
D=sys.argv[1]; os.makedirs(D,exist_ok=True)
with sync_playwright() as p:
    b,g=avvia(p,'index.html'); g.wait_for_function("window.SAL_SITES||typeof SAL!=='undefined'&&SAL.T&&typeof MST!=='undefined'",timeout=90000)
    for n in sys.argv[2:] or V:
        c,*vv=V[n]
        for i,v in enumerate(vv):
            r=g.evaluate("""([n,c,v])=>{const T=SAL.T,o=MST[n](T),s=new T.Scene();s.background=new T.Color(0xbcd0dc);s.add(new T.HemisphereLight(0xffffff,0x8a8a80,1.6));const l=new T.DirectionalLight(0xfff2dc,1.9);l.position.set(-.6,1,.9);s.add(l);const e=MST.en(c);o.group.position.set(-e[0],0,e[1]);s.add(o.group);
              const f=new T.Mesh(new T.PlaneGeometry(600,600).rotateX(-Math.PI/2),new T.MeshLambertMaterial({color:0x8e8c86}));f.position.y=-.02;s.add(f);const cam=new T.PerspectiveCamera(45,1.5,.5,900);cam.position.set(v[0],Math.max(1.7,c[2]+v[2]),-v[1]);cam.lookAt(0,c[2],0);const r=window.__r||(window.__r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true}));r.setSize(900,600);r.toneMapping=0;r.render(s,cam);let t=0;o.group.traverse(m=>{if(m.isMesh)t+=m.geometry.attributes.position.count/3});return [r.domElement.toDataURL('image/jpeg',.85),Math.round(t),r.info.render.calls]}""",[n,c,v])
            import base64; open(f'{D}/{n}{i}.jpg','wb').write(base64.b64decode(r[0].split(',')[1])); print(n,i,r[1:])
    print('\n'.join(dict.fromkeys(g.E))[:2000]); b.close()
