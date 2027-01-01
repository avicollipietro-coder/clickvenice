import sys,json,math
exec(open('gv.py').read())
from playwright.sync_api import sync_playwright
import re
T=json.loads('['+','.join(re.findall(r'(\[4\d\.\d+,1\d\.\d+,[^\]]+\])',open('../clickvenice/ponti-veri.js').read()))+']')
T=[t for t in T if 45.4335<t[0]<45.448 and 12.318<t[1]<12.352]
C=[]
import os
if sys.argv[1]=='male':
    M=[r for a in('_male',) for r in json.load(open(f'pt/cam{a}.json')) if r[6]!='ok' or not(r[7] and r[8])];T=[t for t in T if any(math.hypot((m[1]-t[0])*111320,(m[2]-t[1])*78100)<4 for m in M)];sys.argv=['','0','999']
for t in T:
    c=next((c for c in C if math.hypot((c[0]-t[0])*111320,(c[1]-t[1])*78100)<100),None)
    if not c: C.append([t[0],t[1]])
print(len(T),'ponti',len(C),'posti')
JS="""(()=>{const D=GTV_DBG,S=D.S,o=[];for(const p of PONTI.lista||[]){if(!p.v||Math.hypot((p.v.lat-S.lat)*111320,(p.v.lng-S.lng)*78100)>105)continue;
const u=[Math.sin(p.b*Math.PI/180),Math.cos(p.b*Math.PI/180)],ll=(x,z=0)=>({lat:SAL_O.lat+(p.m[1]+u[1]*x-u[0]*z)/VD_KY,lng:SAL_O.lng+(p.m[0]+u[0]*x+u[1]*z)/VD_KX});
const pr=sg=>{const e=Math.max(0,p.v.W/2-.8);let k='';for(const z of[0,e*.5,-e*.5,e,-e]){k=pr1(sg,z);if(k==='ok')return k}return k},pr1=(sg,z)=>{let q=ll(-sg*(p.L/2-.5),z),Z=D.floorAt(q,1.2),mx=0;for(let i=0;i<p.L*8;i++){const n={lat:q.lat+sg*u[1]*.15/111320,lng:q.lng+sg*u[0]*.15/78100};const f=D.vecMove(n,Z);if(!f)return 'muro '+(i*.15).toFixed(1);q=f;const h=D.floorAt(q,Z+.3);if(h<Z-.9)return 'cade '+(i*.15).toFixed(1);Z=h;mx=Math.max(mx,Z);const x=((q.lat-SAL_O.lat)*VD_KY-p.m[1])*u[1]+((q.lng-SAL_O.lng)*VD_KX-p.m[0])*u[0];if(sg*x>p.L/2-.5)return mx>.8?'ok':'piatto '+mx.toFixed(1)}return 'fermo'};
const allaga=()=>{const Q=[],V=new Set(),st=.25,X=p.L/2+2,ZZ=p.v.W/2+2.5,K=(i,j)=>i+','+j;let arr=0,mxx=-99;
for(let j=-Math.ceil(ZZ/st);j<=ZZ/st;j++)for(const x of[-X,-X+.5,-X+1]){const i=Math.round(x/st),q=ll(i*st,j*st);if(!D.inWater(q)&&!D.blockedAt(q,.1)){Q.push([i,j,D.floorAt(q,.4)]);V.add(K(i,j))}}
while(Q.length){const[i,j,Z]=Q.pop();mxx=Math.max(mxx,i*st);if(i*st>=X-1)return 'ok';const a=ll(i*st,j*st);for(const[di,dj]of[[1,0],[-1,0],[0,1],[0,-1]]){const n=i+di,m=j+dj;if(Math.abs(n*st)>X||Math.abs(m*st)>ZZ||V.has(K(n,m)))continue;const b=ll(n*st,m*st);if(D.blockedAt(b,Z))continue;const h=D.floorAt(b,Z+.3);if(h<Z-.9||D.inWater(b)&&h<.3)continue;V.add(K(n,m));Q.push([n,m,h])}}
return 'chiuso '+mxx.toFixed(1)+'/'+X.toFixed(1)};const fin=sg=>{for(const d of[.5,.9,1.4])for(const z of[0,-1,1,-1.7,1.7]){const q=ll(sg*(p.L/2+d-.6),z);if(!D.inWater(q)&&!D.blockedAt(q,.1))return 1}return 0};
o.push([p.v.n,p.v.lat,p.v.lng,+p.L.toFixed(1),p.v.W,p.k,pr(1),fin(1),fin(-1),allaga()])}return o})()"""
out={}
with sync_playwright() as p:
    b,g=avvia(p,'?modo=gtv&dbg=1&alt=30&az=200&notte=0&nonpc=1',pos=C[0])
    g.wait_for_function("GTV_DBG.S.moored",timeout=60000);g.evaluate("GTV_DBG.croLeave()")
    for la,lo in C[int(sys.argv[1]):int(sys.argv[2])]:
        g.evaluate(f"(()=>{{const D=GTV_DBG;D.croLeave();D.CRO.on=false;D.S.boat=null;D.S.lat={la};D.S.lng={lo};D.S.fl=3;}})()");g.wait_for_timeout(9000)
        for r in g.evaluate(JS): out[f"{r[1]},{r[2]}"]=r
    print(g.evaluate("(()=>{const D=GTV_DBG,S=D.S,p=PONTI.lista.find(p=>p.v),q={lat:S.lat+.0000,lng:S.lng};return [D.CRO&&D.CRO.on,S.fl,S.lat,S.lng,D.blockedAt(q,0),D.blockedAt(q,3),D.floorAt(q,3)]})()"))
    b.close()
from collections import Counter
print(len(out),Counter(r[6].split()[0] for r in out.values()),Counter(r[9][:2] for r in out.values()),'capi senza uscita',sum(1 for r in out.values() if not(r[7] and r[8])))
for r in out.values():
    if r[9]!='ok': print(r)
json.dump(list(out.values()),open(f'pt/cam_male.json' if sys.argv[2]=='999' else f'pt/cam{sys.argv[1]}.json','w'))
