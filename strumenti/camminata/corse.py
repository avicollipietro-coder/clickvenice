from run import *
import statistics as st
def corr(A,B):
    def z(F,o): m=sum(x[o] for x in F)/40; s=max(abs(x[o]-m) for x in F); return [(x[o]-m)/s for x in F]
    return sorted((round(sum((z(A,o)[i]-z(B,o)[(i+k)%40])**2 for i in range(40) for o in(0,4)),2),k) for k in range(40))[0]
F='/home/claude/clickvenice/gtvenice/animazioni.json'
with sync_playwright() as p:
    b,g=apri(p);W=g.evaluate('piedi("Walk_Loop")');j=json.load(open(F))
    for old,n in(('Jog_Fwd_Loop','m_run_neutral'),('Sprint_Loop','m_run_fast_01')):
        O=g.evaluate('n=>piedi(n)',old);c=g.evaluate('async n=>{const c=await retarget(n);CL[n]=c;return c}',n);P=g.evaluate('n=>piedi(n)',n)
        cw=corr(W,P);print(old,'vecchia/camm',corr(W,O),'nuova/vecchia',corr(O,P),'nuova/camm',cw)
        gi=round(cw[1]/40*c['N'])%c['N'];c=g.evaluate('async([n,k])=>{const c=await retarget(n,{gira:k});CL[n]=c;return c}',[n,gi]);P=g.evaluate('n=>piedi(n)',n);print('gira',gi,corr(W,P),'min piede/punta',min(min(x[1],x[5]) for x in P),min(min(x[2],x[6]) for x in P),'cammina',min(min(x[1],x[5]) for x in W),min(min(x[2],x[6]) for x in W))
        c.pop('N');c['n']=old;i=next(i for i,x in enumerate(j['clips']) if x['n']==old);j['clips'][i]=c
    j['src']='Quaternius Universal Animation Library (CC0); Walk_Loop, Jog_Fwd_Loop, Sprint_Loop: Microsoft Rocketbox m_walk_neutral, m_run_neutral, m_run_fast_01 (MIT)'
    json.dump(j,open(F,'w'),separators=(',',':'),ensure_ascii=False);b.close()
