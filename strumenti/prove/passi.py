from om import *
import t886,base64,sys
SH="""async([casi,nome])=>{const D=GTV_DBG,T=D.THREE,S=D.S,man=D.man,rig=D.rigD();window._fermo=1;
 const cv=document.createElement('canvas'),W=210,H=260;const r=new T.WebGLRenderer({canvas:cv,antialias:true,preserveDrawingBuffer:true});r.setSize(W,H);const N=8;const out=document.createElement('canvas');out.width=W*N;out.height=H*casi.length;const x=out.getContext('2d');
 const s=new T.Scene();s.background=new T.Color(0xa9c6cf);s.add(new T.HemisphereLight(0xffffff,0x889,2.6));const l=new T.DirectionalLight(0xffffff,2);l.position.set(3,5,4);s.add(l);const fl=new T.Mesh(new T.BoxGeometry(4,.02,4),new T.MeshLambertMaterial({color:0x8d8f90}));fl.position.y=-.01;s.add(fl);
 const par=man.parent,p0=man.position.clone(),q0=man.rotation.clone(),v0=man.visible;const real=requestAnimationFrame;
 const sv={v:S.v,tpA:S.tpA,hdg:S.hdg,yaw:S.yaw,lean:S.lean,gun:S.gun};
 casi.forEach((c,ri)=>{ S.gun=!!c.w;if(c.w)D.wpnSet(c.w,true);D.wpnVis();
  s.add(man);man.visible=true;man.position.set(0,0,0);man.rotation.set(0,0,0);man.traverse(o=>{o.frustumCulled=false});
  const passo=(dt)=>{D.provaPasso?D.provaPasso(c,dt):(S.v=c.v,S.tpA=c.mira??-2,rig.aiming=c.punta!==false&&!!c.w,rig.update(dt,c.v,false,1.5,false,null,null),D.modelD().position.y=rig.lift,D.handAim(dt))};
  for(let i=0;i<80;i++)passo(1/60);const per=c.v>.2?(()=>{let n=0;const a=rig.ph;let last=a,tot=0;while(tot<1&&n<300){passo(1/120);tot+=((rig.ph-last+1.5)%1)-.5;last=rig.ph;n++}return n/120})():(c.per||1.6);
  for(let k=0;k<N;k++){for(let j=0,J=c.per?Math.ceil(per/N/.05):5;j<J;j++)passo(Math.min(.05,per/N/5));man.updateMatrixWorld(true);const cam=new T.PerspectiveCamera(30,W/H,.05,50);const a=(k<4?(c.g1??90):(c.g2??205))*Math.PI/180;cam.position.set(Math.sin(a)*3.2,1.0,Math.cos(a)*3.2);cam.lookAt(0,.74,0);r.render(s,cam);x.drawImage(cv,k*W,ri*H);}
  x.fillStyle='#000';x.font='14px sans-serif';x.fillText(c.t,6,ri*H+16);});
 par.add(man);man.position.copy(p0);man.rotation.copy(q0);man.visible=v0;Object.assign(S,sv);r.dispose();return out.toDataURL('image/jpeg',.88)}"""
CASI=eval(open(sys.argv[2]).read()) if len(sys.argv)>2 else [dict(t='fermo',v=0),dict(t='cammina',v=1.6),dict(t='corsa',v=5),dict(t='scatto',v=7.8),dict(t='assalto cammina',v=1.6,w='fucile'),dict(t='assalto corre',v=5,w='fucile',punta=False),dict(t='pistola corre',v=5,w='pistola')]
if __name__=='__main__':
  with sync_playwright() as p:
    b,g=t886.avvia(p,'?modo=gtv&dbg=1&nonpc=1&notte=0&alt=30&az=200&q=0');PE=[];g.on('pageerror',lambda e:PE.append(str(e)[:400]));g.on('console',lambda m:PE.append(m.text[:300]) if m.type in('warning','error') and 'GL Driver' not in m.text else 0)
    g.evaluate("()=>{for(const w of ['coltello','pistola','pompa','mitra','fucile','cecchino','razzi'])GTV_DBG.armTake(w,3,true)}");g.wait_for_timeout(1500)
    n=sys.argv[1];u=g.evaluate(SH,[CASI,n]);open(n,'wb').write(base64.b64decode(u.split(',')[1]));print(set(PE));b.close()
