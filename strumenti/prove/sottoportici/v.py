import sys,json
exec(open('gv.py').read())
from playwright.sync_api import sync_playwright
# attraversa ogni passaggio col movimento vero del gioco
J="""(()=>{const D=GTV_DBG,S=D.S,o=[];if(!D.BLD.O)return o;const t=q=>({lat:SOT.O[0]+q[1]/SOT.K[1],lng:SOT.O[1]+q[0]/SOT.K[0]});
for(const q of SOT.L){const b=q.bb,c=t([(b[0]+b[2])/2,(b[1]+b[3])/2]);if(Math.hypot((c.lat-S.lat)*111320,(c.lng-S.lng)*78100)>85)continue;
 // macchia da fuori a fuori: si parte da una bocca (fuori dalle case), si arriva alle altre?
 const st=.2,K=(i,j)=>i+','+j,x0=b[0]-1.5,y0=b[1]-1.5,nx=Math.ceil((b[2]-b[0]+3)/st),ny=Math.ceil((b[3]-b[1]+3)/st),lib=new Map();
 const at=(i,j)=>t([x0+i*st,y0+j*st]),dentro=(i,j)=>SOT.pip(q.P,x0+i*st,y0+j*st);
 const B=[];for(let i=0;i<=nx;i++)for(let j=0;j<=ny;j++)if(dentro(i,j)){const p=at(i,j);if(!D.bldFind(p)&&!D.blockedAt(p,0))B.push([i,j])}
 if(!B.length){o.push([q.i,c.lat,c.lng,'niente bocca']);continue}
 const V=new Set([K(...B[0])]),Q=[B[0]];while(Q.length){const[i,j]=Q.pop();for(const[a,d]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]){const k=K(i+a,j+d);if(V.has(k)||!dentro(i+a,j+d)||D.blockedAt(at(i+a,j+d),0))continue;V.add(k);Q.push([i+a,j+d])}}
 const f=B.filter(z=>V.has(K(...z))).length;o.push([q.i,c.lat,c.lng,f===B.length?'ok':'chiuso '+f+'/'+B.length,B.length])}return o})()"""
if __name__=='__main__':
    L=json.load(open('sot/posti.json'));a,z=int(sys.argv[1]),int(sys.argv[2]);R={}
    with sync_playwright() as p:
        b,g=avvia(p,'?modo=gtv&dbg=1&alt=30&az=200&notte=0&nonpc=1&animali=0'+(sys.argv[3] if len(sys.argv)>3 else ''),pos=L[a][:2])
        g.wait_for_function("GTV_DBG.S.moored",timeout=90000);g.evaluate("GTV_DBG.croLeave()");g.wait_for_timeout(4000)
        for la,lo in L[a:z]:
            g.evaluate(f"(()=>{{const D=GTV_DBG;D.croLeave();D.CRO.on=false;D.S.boat=null;D.S.lat={la};D.S.lng={lo};D.S.fl=0;}})()");g.wait_for_timeout(1500)
            g.evaluate(f"(()=>{{const S=GTV_DBG.S;S.lat={la};S.lng={lo};S.fl=0}})()");g.wait_for_timeout(7000)
            if g.evaluate(f"Math.hypot((GTV_DBG.S.lat-{la})*111320,(GTV_DBG.S.lng-{lo})*78100)") >25 or g.evaluate('GTV_DBG.CRO&&GTV_DBG.CRO.on'): print('via',la,lo);continue
            for r in g.evaluate(J): R[r[0]]=r
        b.close()
    from collections import Counter
    print(len(R),Counter(r[3].split()[0] for r in R.values()));[print(r) for r in R.values() if r[3]!='ok'][:0];json.dump(list(R.values()),open(f'sot/r{a}.json','w'))
