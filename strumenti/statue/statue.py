#!/usr/bin/env python3
"""Statue e vere da pozzo di Venezia → ../../gtvenice/statue.glb (nodi = modelli, `<nome>_l` = versione da lontano; colori e ombra nei vertici, un materiale).
Davanti = +z, y 0 = terra, metri veri. Forme scolpite con campi di distanza (gk.py di strumenti/gesuiti). Somiglianza e misure a occhio, a memoria: non sono copie fedeli.
Vuole numpy, scikit-image, fast_simplification, trimesh, embreex.   python3 statue.py"""
import sys,os,math,numpy as np
Q0=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,Q0+'/../gesuiti')
from gk import smin,cap,ell,sdfmesh,fig,glb
import trimesh,fast_simplification
from trimesh.ray.ray_pyembree import RayMeshIntersector
A=lambda a:np.asarray(a,float);h3=lambda s:A([int(s[i:i+2],16)/255 for i in(1,3,5)])
BRO,MAR,IST,GRA,FER,ORO=map(h3,('#5c6053','#ddd8cc','#d3ccbb','#a39d94','#3b4240','#c9a548'))
MO={}
class M:
    def __init__(s): s.p=[]
    def add(s,V,F,c,N=None,t=(0,0,0),k=1.,ry=0.,rum=.03):
        V=A(V)*k;cy,sy=math.cos(ry),math.sin(ry);R=A([[cy,0,sy],[0,1,0],[-sy,0,cy]]);V=V@R.T+A(t);F=np.asarray(F,int)
        if N is None:   # spigoli vivi
            V=V[F].reshape(-1,3);F=np.arange(len(V)).reshape(-1,3);n=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);N=np.repeat(n/(np.linalg.norm(n,axis=1)[:,None]+1e-9),3,0)
        else:N=A(N)@R.T
        s.p.append((V,N,np.tile(A(c),(len(V),1)),F,rum));return s
    def box(s,x0,x1,y0,y1,z0,z1,c,ras=None,d=.5):
        """scatola; ras = rastremazione in cima"""
        P=[];F=[];r=ras or 0;X=lambda u,v,w:(x0+(x1-x0)*u+(r*(1-2*u))*v,y0+(y1-y0)*v,z0+(z1-z0)*w+(r*(1-2*w))*v)
        def f(fn,a,b):
            n,m=max(1,round(a/d)),max(1,round(b/d))
            for i in range(n):
                for j in range(m):
                    q=[fn(i/n,j/m),fn((i+1)/n,j/m),fn((i+1)/n,(j+1)/m),fn(i/n,(j+1)/m)];o=len(P);P.extend(q);F.extend([(o,o+1,o+2),(o,o+2,o+3)])
        a,h,b=x1-x0,y1-y0,z1-z0
        f(lambda u,v:X(u,v,1),a,h);f(lambda u,v:X(1-u,v,0),a,h);f(lambda u,v:X(1,v,1-u),b,h);f(lambda u,v:X(0,v,u),b,h);f(lambda u,v:X(u,1,1-v),a,b)
        return s.add(P,F,c)
    def giro(s,pr,c,n=16,cx=0,cz=0,liscio=True,a0=0,ell_=1):
        """solido di rotazione dal profilo [(r,y)…] dal basso in alto"""
        P=[];F=[]
        for r,y in pr:
            for i in range(n):
                t=a0+2*math.pi*i/n;P.append((cx+r*math.sin(t)*ell_,y,cz+r*math.cos(t)))
        for j in range(len(pr)-1):
            for i in range(n):
                a,b=j*n+i,j*n+(i+1)%n;F+=[(a,b,b+n),(a,b+n,a+n)]
        P=A(P);N=None
        if liscio:
            N=[]
            for j,(r,y) in enumerate(pr):
                p,q=pr[max(0,j-1)],pr[min(len(pr)-1,j+1)];dr,dy=q[0]-p[0],q[1]-p[1];l=math.hypot(dr,dy)+1e-9
                for i in range(n):t=a0+2*math.pi*i/n;N.append((math.sin(t)*dy/l,-dr/l,math.cos(t)*dy/l))
        return s.add(P,F,c,N)
    def sdf(s,fn,lo,hi,res,tris,c,**k): v,f,n=sdfmesh(fn,lo,hi,res,tris);return s.add(v,f,c,n,**k)
    def asta(s,a,b,r,c,n=6):
        a,b=A(a),A(b);d=b-a;u=np.cross(d,[0,0,1.] if abs(d[2])<.8*np.linalg.norm(d) else [1.,0,0]);u/=np.linalg.norm(u);w=np.cross(d/np.linalg.norm(d),u);P=[];N=[];F=[]
        for e in(a,b):
            for i in range(n):q=u*math.cos(2*math.pi*i/n)+w*math.sin(2*math.pi*i/n);P.append(e+q*r);N.append(q)
        for i in range(n):F+=[(i,(i+1)%n,(i+1)%n+n),(i,(i+1)%n+n,i+n)]
        return s.add(P,F,c,N)
    def fine(s,nome,lon=.2):
        V=np.concatenate([p[0] for p in s.p]);N=np.concatenate([p[1] for p in s.p]);C=np.concatenate([p[2] for p in s.p]);o=0;F=[]
        ru=np.concatenate([np.full(len(p[0]),p[4]) for p in s.p])
        for p in s.p:F.append(p[3]+o);o+=len(p[0])
        F=np.concatenate(F);e=np.linalg.norm(np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]),axis=1)>1e-9;F=F[e]
        # ombra morbida coi raggi (anche il terreno)
        g=60.;T=trimesh.Trimesh(np.r_[V,A([[-g,-.01,-g],[g,-.01,-g],[g,-.01,g],[-g,-.01,g]])],np.r_[F,[[len(V),len(V)+2,len(V)+1],[len(V),len(V)+3,len(V)+2]]],process=False);ray=RayMeshIntersector(T)
        R=np.random.RandomState(3);D=R.normal(size=(40,3));D/=np.linalg.norm(D,axis=1)[:,None];oc=np.zeros(len(V));W=np.zeros(len(V))
        for d in D:
            q=np.where((N@d)[:,None]<0,-d,d);w=np.abs((N*q).sum(1));_,ir,loc=(lambda r:(r[0],r[1],r[2]))(ray.intersects_id(V+N*.02,q,multiple_hits=False,return_locations=True))
            l=np.linalg.norm(loc-V[ir],axis=1);oc[ir]+=w[ir]*np.clip(1-l/1.6,0,1);W+=w
        ao=1-.72*oc/np.maximum(W,1e-6)
        mac=.5+.5*np.sin(V[:,0]*3.1+2*np.sin(V[:,1]*2.3))*np.sin(V[:,2]*3.7+V[:,1]*1.9);C=C*(ao*(1+ru*(R.uniform(-1,1,len(V))*.5+mac-.5)))[:,None]
        bz=np.abs(s_b(C0:=np.concatenate([p[2] for p in s.p])))<.02;C=np.where(bz[:,None],C*(1+.35*np.clip(N[:,1:2],-.2,1)*A([.55,.95,.85])),C)   # bronzo: verderame dove piove
        MO[nome]=(V,N,np.clip(C,0,1),F)
        if lon and len(F)>300:
            v2,i2=np.unique(np.round(V,4),axis=0,return_index=True);inv=np.unique(np.round(V,4),axis=0,return_inverse=True)[1].ravel();f2=inv[F]
            v,f=fast_simplification.simplify(v2.astype(np.float32),f2.astype(np.int32),target_count=max(120,int(len(F)*lon)));from scipy.spatial import cKDTree
            P=v[f].reshape(-1,3);f=np.arange(len(P)).reshape(-1,3);n=np.cross(P[f[:,1]]-P[f[:,0]],P[f[:,2]]-P[f[:,0]]);n=np.repeat(n/(np.linalg.norm(n,axis=1)[:,None]+1e-9),3,0);MO[nome+'_l']=(P,n,np.clip(C,0,1)[cKDTree(V).query(np.repeat(P.reshape(-1,3,3).mean(1),3,0)*.3+P*.7)[1]],f)
        print(nome,len(F),'alto',round(V[:,1].max(),2),'largo',np.round(V.max(0)-V.min(0),1),'lont.',len(MO[nome+'_l'][3]) if nome+'_l' in MO else '-')
s_b=lambda C:np.linalg.norm(C-BRO,axis=1)
# ---------- figure (alte 1, guardano +z)
def testa(Q,c,turn=0,barba=1,cap_=None,r=1.):
    ct,st=math.cos(turn),math.sin(turn);H=np.stack([(Q[...,0]-c[0])*ct-(Q[...,2]-c[2])*st,Q[...,1]-c[1],(Q[...,0]-c[0])*st+(Q[...,2]-c[2])*ct],-1)/r
    d=ell(H,(0,0,0),(.045,.062,.053));d=smin(d,ell(H,(0,-.008,.053),(.010,.019,.015)),.01);d=smin(d,ell(H,(0,-.045,.03),(.022,.016,.02)),.014)
    for S in(-1,1):d=np.maximum(d,-ell(H,(S*.018,.008,.055),(.011,.007,.01)));d=smin(d,ell(H,(S*.018,.02,.047),(.014,.005,.008)),.006)
    cu=.005*np.sin(120*H[...,0])*np.sin(110*H[...,1]+40*H[...,2]);d=smin(d,np.maximum(ell(H,(0,.014,-.012),(.053,.06,.055))+cu,H[...,2]-.028),.008)
    if barba:d=smin(d,ell(H,(0,-.055,.034),(.029,.034 if barba==1 else .055,.022))+cu,.012)
    if cap_:d=np.minimum(d,cap_(H))
    return d*r
def uomo(br=(((-.19,.63,-.01),(-.17,.47,.08)),((.20,.63,0),(.13,.50,.13))),barba=0,capp=None,coda=.30,mant=0,turn=.1,extra=None,ph=0.,tris=2600):
    """uomo dell'Ottocento (o Settecento) con la giacca lunga aperta davanti; mant = mantello sulle spalle"""
    def f(P):
        x,y,z=P[...,0],P[...,1],P[...,2];th=np.arctan2(x,z)
        g=smin(cap(P,(-.052,.47,0),(-.06,.26,.02),.058,.043),cap(P,(-.06,.26,.02),(-.062,.05,-.02),.041,.03),.02);g=np.minimum(g,smin(cap(P,(.052,.47,0),(.07,.27,.055),.058,.043),cap(P,(.07,.27,.055),(.078,.05,.06),.041,.03),.02))
        g=g+.004*np.sin(60*y+9*x);g=smin(g,ell(P,(-.065,.02,.02),(.032,.026,.066)),.015);g=smin(g,ell(P,(.085,.02,.10),(.032,.026,.066)),.015)
        t=smin(ell(P,(0,.67,.0),(.108,.145,.078)),ell(P,(0,.52,0),(.098,.1,.076)),.07);t=smin(t,cap(P,(-.10,.775,-.005),(.10,.775,-.005),.046),.05)
        t=np.maximum(t,-(np.maximum(np.abs(x)-.016-.12*np.clip(y-.62,0,.2),.56-y)+0)*.0-1)  # rever: solo il solco
        t=t+.006*np.exp(-((np.abs(x)-.018-.22*np.clip(y-.6,0,.2))/.007)**2)*(z>0)
        h=np.clip((.56-y)/(.56-coda),0,1);d2=np.sqrt((x/1.12)**2+((z+.012)/.92)**2);r=.098+.055*h;co=np.abs(d2-r-.010*h*np.sin(7*th+ph))-.011;co=np.maximum(co*.8,np.maximum(y-.57,coda-y));ap=(.012+.055*h);co=np.maximum(co,-np.maximum(np.abs(x)-ap,-z))
        b=smin(np.minimum(g,co),t,.02)
        for S,(e,m) in((-1,br[0]),(1,br[1])):
            b=smin(b,cap(P,(S*.125,.775,-.005),e,.046,.039)+.004*np.sin(70*y+20*x),.025);b=smin(b,cap(P,e,m,.038,.029),.012);b=smin(b,ell(P,m,(.026,.03,.028)),.01)
        if mant:
            q=np.sqrt((x/1.15)**2+((z+.03)/.95)**2);c=np.abs(q-(.135+.05*np.clip((.8-y)/.6,0,1)+.014*np.sin(8*th+ph+3*y)))-.014;c=np.maximum(c*.75,np.maximum(y-.80,(.14 if mant==1 else .5)-y));c=np.maximum(c,-(-np.cos(th)+ -(-.15))*.12);b=smin(b,c,.015)
        b=smin(b,cap(P,(0,.80,0),(0,.87,.01),.034),.02);b=np.minimum(b,testa(P,(0,.93,.016),turn,barba,capp))
        if extra:b=np.minimum(b,extra(P))
        return b
    X=.34;ym=1.06
    for e,m in br:
        for q in(e,m):X=max(X,abs(q[0])+.09);ym=max(ym,q[1]+.08)
    return sdfmesh(f,(-X,-.02,-.30),(X,ym,.34 if not extra else .42),.0078,tris)
def frate(tris=2400):   # Paolo Sarpi: abito da servita
    return fig(4,armL=((-.18,.62,.05),(-.05,.55,.15)),armR=((.19,.62,.03),(.15,.47,.14)),beard=1,turn=.1,tris=tris,attr=lambda Q:np.minimum(np.abs(ell(Q,(0,.80,-.06),(.12,.06,.09)))-.008+0*Q[...,0]+np.clip(.77-Q[...,1],0,1),np.maximum(np.maximum(np.abs(Q[...,0]+.05)-.055,np.abs(Q[...,1]-.56)-.07),np.abs(Q[...,2]-.17)-.016)))
tricorno=lambda H:smin(np.maximum(np.abs(H[...,1]-.045-.35*np.abs(H[...,0])-.10*np.clip(-H[...,2],0,1))-.007,np.maximum(np.sqrt(H[...,0]**2+H[...,2]**2)-.085+.02*np.cos(3*np.arctan2(H[...,0],H[...,2])),-1)),ell(H,(0,.052,0),(.05,.034,.055)),.01)
berretto=lambda H:np.maximum(ell(H,(0,.048,-.002),(.054,.042,.058)),.018-H[...,1])
elmo=lambda H:smin(ell(H,(0,.02,-.008),(.058,.06,.066)),np.maximum(np.abs(H[...,1]-.01)-.006,np.sqrt(H[...,0]**2+(H[...,2]+.005)**2)-.074),.008)
turbante=lambda H:smin(ell(H,(0,.072,-.006),(.074,.036,.074))+.006*np.sin(70*H[...,1]+6*np.arctan2(H[...,0],H[...,2])),ell(H,(0,.10,-.006),(.04,.03,.04)),.02)
def cavallo(pos='passo',cav='colleoni',tris=7500):
    """cavallo alto ~1,6 al garrese, cavaliere compreso, muso +z"""
    def f(P):
        x,y,z=P[...,0],P[...,1],P[...,2];b=smin(ell(P,(0,1.22,.02),(.31,.33,.72)),ell(P,(0,1.27,-.52),(.32,.34,.38)),.15);b=smin(b,ell(P,(0,1.22,.55),(.27,.36,.30)),.14)
        b=smin(b,cap(P,(0,1.36,.62),(0,1.88,.98),.25,.15),.14);b=smin(b,cap(P,(0,1.9,.98),(0,2.0,1.02),.15,.125),.08)
        b=smin(b,cap(P,(0,1.98,1.06),(0,1.66,1.38),.125,.068),.05);b=smin(b,ell(P,(0,1.63,1.40),(.065,.07,.075)),.03);b=smin(b,ell(P,(0,1.9,1.10),(.10,.15,.13)),.05)
        for S in(-1,1):
            b=smin(b,cap(P,(S*.06,2.08,1.0),(S*.075,2.22,1.02),.035,.008),.015);b=np.maximum(b,-ell(P,(S*.045,1.64,1.455),(.016,.02,.02)));b=smin(b,ell(P,(S*.095,1.93,1.13),(.02,.022,.03)),.01)
        cr=np.maximum(np.abs(x)-.035-.012*np.sin(38*y+20*z),0);b=smin(b,np.maximum(cap(P,(0,1.62,.52),(0,2.13,.95),.13+.0,.11)+.02*np.sin(30*(y-z)),np.abs(x)-.05),.02)
        def g(a,k,n,z_,r=(.13,.075,.048,.05)):
            q=smin(cap(P,a,k,r[0],r[1]),cap(P,k,n,r[1]*.92,r[2]),.04);q=smin(q,cap(P,n,z_,r[2],.055),.02);return np.minimum(q,np.maximum(ell(P,(z_[0],z_[1]-.01,z_[2]+.02),(.085,.10,.10)),(z_[1]-.07)-y))
        if pos=='passo':
            L=[((-.16,1.1,.60),(-.16,.66,.62),(-.16,.22,.58),(-.16,.08,.62)),((.16,1.15,.62),(.17,.92,1.02),(.17,.55,.92),(.17,.44,.86)),((-.17,1.1,-.62),(-.18,.66,-.58),(-.18,.24,-.86),(-.18,.08,-.80)),((.17,1.1,-.6),(.18,.64,-.42),(.18,.24,-.56),(.18,.08,-.48))]
        else:
            L=[((-.16,1.1,.60),(-.16,.66,.70),(-.16,.24,.60),(-.16,.08,.64)),((.16,1.15,.62),(.17,.86,1.06),(.17,.48,1.0),(.17,.36,.95)),((-.17,1.1,-.62),(-.18,.66,-.50),(-.18,.24,-.74),(-.18,.08,-.68)),((.17,1.1,-.6),(.18,.66,-.66),(.18,.24,-1.0),(.18,.08,-.95))]
        for i,l in enumerate(L):b=smin(b,g(*l,r=(.13,.075,.048,.05) if i<2 else(.20,.085,.055,.05)),.07)
        b=smin(b,smin(cap(P,(0,1.42,-.84),(0,1.25,-1.12),.06,.085),cap(P,(0,1.25,-1.12),(0,.55,-1.13),.095,.03),.08)+.014*np.sin(34*x+9*y),.05)
        b=smin(b,np.maximum(ell(P,(0,1.27,-.04),(.345,.345,.40)),.95-y),.02)   # sella e gualdrappa
        for S in(-1,1):b=np.minimum(b,cap(P,(S*.07,1.68,1.34),(S*.13,1.62,.45),.013))
        # cavaliere
        Y=1.52
        for S in(-1,1):
            c=smin(cap(P,(S*.12,Y+.05,-.06),(S*.37,1.20,.16),.125,.09),cap(P,(S*.37,1.20,.16),(S*.38,.76,.10),.085,.055),.04);c=smin(c,ell(P,(S*.385,.71,.17),(.055,.05,.14)),.03);b=smin(b,c,.02)
        t=smin(ell(P,(0,Y+.52,-.03),(.235,.30,.17)),ell(P,(0,Y+.18,-.05),(.19,.22,.16)),.1);t=smin(t,cap(P,(-.20,Y+.74,-.04),(.20,Y+.74,-.04),.10),.08)
        if cav=='colleoni':
            t=t-.012*np.abs(np.sin(28*y));B=(((-.34,Y+.50,-.12),(-.20,Y+.34,.24)),((.42,Y+.46,-.08),(.40,Y+.30,.22)));
        else:B=(((-.34,Y+.50,-.02),(-.16,Y+.34,.28)),((.40,Y+.84,.18),(.44,Y+1.06,.42)))
        for S,(e,m) in((-1,B[0]),(1,B[1])):t=smin(t,cap(P,(S*.25,Y+.74,-.04),e,.095,.078),.04);t=smin(t,cap(P,e,m,.076,.055),.02);t=np.minimum(t,ell(P,m,(.06,.06,.06)))
        b=smin(b,t,.03);b=smin(b,cap(P,(0,Y+.78,-.03),(0,Y+.92,0),.075),.03);K=P/2.05;b=np.minimum(b,testa(P,(0,Y+1.05,.02),-.35 if cav=='colleoni' else .1,0 if cav=='colleoni' else 1,elmo,2.05))
        return b
    return sdfmesh(f,(-.62,-.05,-1.32),(.62,2.78,1.56),.0215,tris)
def leone(ali=1,giace=0,tris=4200):
    """leone di San Marco, lungo ~2,6, muso +z"""
    def f(P):
        x,y,z=P[...,0],P[...,1],P[...,2];d=-.42 if giace else 0;b=smin(ell(P,(0,1.02+d,.0),(.27,.29,.72)),ell(P,(0,1.0+d,-.55),(.25,.31,.33)),.14);b=smin(b,ell(P,(0,1.05+d,.55),(.29,.38,.34)),.14)
        ang=np.arctan2(x,y-1.45-d);ma=ell(P,(0,1.42+d,.80),(.40,.45,.36))+.035*np.sin(9*ang+16*z)+.02*np.sin(19*ang-22*z);b=smin(b,ma,.08)
        b=smin(b,ell(P,(0,1.48+d,1.10),(.20,.23,.20)),.05);b=smin(b,ell(P,(0,1.38+d,1.30),(.125,.115,.13)),.05);b=smin(b,ell(P,(0,1.45+d,1.40),(.05,.03,.035)),.02);b=np.maximum(b,-ell(P,(0,1.30+d,1.42),(.075,.02,.09)))
        for S in(-1,1):b=np.maximum(b,-ell(P,(S*.085,1.55+d,1.28),(.04,.03,.04)));b=smin(b,ell(P,(S*.20,1.72+d,.98),(.06,.07,.04)),.03)
        L=[((-.2,.95,.62),(-.21,.5,.68),(-.21,.1,.66),0),((.2,.95,.62),(.21,.62,.95),(.21,.30,1.16),1),((-.2,.95,-.62),(-.23,.55,-.52),(-.23,.1,-.78),0),((.2,.95,-.58),(.23,.52,-.34),(.23,.1,-.52),0)]
        if giace:L=[((-.2,.6,.6),(-.24,.18,.5),(-.22,.12,1.25),0),((.2,.6,.6),(.24,.18,.5),(.22,.12,1.25),0),((-.2,.55,-.5),(-.32,.32,-.15),(-.34,.1,-.5),0),((.2,.55,-.5),(.32,.32,-.15),(.34,.1,-.5),0)]
        for a,k,n,u in L:q=smin(cap(P,a,k,.17,.105),cap(P,k,n,.10,.075),.05);b=smin(b,smin(q,ell(P,(n[0],n[1]-.02,n[2]+.08),(.10,.075,.15))+.008*np.abs(np.sin(34*x)),.03),.06)
        c=[(0,1.15+d,-.84),(0,1.0+d,-1.15),(.05,1.35+d,-1.38),(.02,1.75+d,-1.25)]
        for i in range(3):b=smin(b,cap(P,c[i],c[i+1],.045,.04),.03)
        b=smin(b,ell(P,(.02,1.8+d,-1.2),(.07,.12,.08)),.03)
        if ali:
            for S in(-1,1):
                xs=x*S;u=(-z+.45)/1.45;sp=np.clip(u,0,1);cx=.22+.30*sp;top=1.35+1.05*np.sin(sp*1.5)**.8+d;bot=1.02+.72*sp**1.3+d;fe=.03*np.abs(np.sin(16*(z*.7+.55*y)));w=np.maximum(np.maximum(np.abs(xs-cx-.10*(y-1.3-d))-.03-fe*.6,np.maximum(y-top,bot-y+fe*2)*.75),np.maximum(-u,u-1)*1.2);b=smin(b,w,.03)
        else:0
        if ali and not giace:b=np.minimum(b,np.maximum(np.maximum(np.abs(x-.16)-.26,np.abs(z-1.24)-.19),np.maximum(y-.24+.06*np.abs(x-.16),-y)))   # libro
        return b
    return sdfmesh(f,(-.72,-.03,-1.55),(.72,2.62,1.58),.0235,tris)
def busto(seme=0,barba=1,capp=None,tris=1500):
    def f(P):
        x,y,z=P[...,0],P[...,1],P[...,2];t=smin(cap(P,(-.115,.765,-.005),(.115,.765,-.005),.055),ell(P,(0,.72,.0),(.12,.13,.08)),.05);t=np.maximum(t,.63+.9*np.clip(np.abs(x)-.03,0,1)**1.0-y);t=t+.005*np.exp(-((np.abs(x)-.012-.22*np.clip(y-.62,0,.2))/.007)**2)*(z>0);t=smin(t,cap(P,(0,.80,0),(0,.87,.01),.037),.02)
        t=np.minimum(t,np.maximum(np.sqrt(x*x+z*z)-.045-.02*np.cos((y-.6)*60)*(y<.66),np.maximum(y-.66,.58-y)));return np.minimum(t,testa(P,(0,.935,.016),.12*(seme%3-1),barba,capp))
    return sdfmesh(f,(-.22,.57,-.14),(.22,1.05,.16),.0062,tris)
# ---------- basamenti
def dado(m,w,d,h,c,zo=.14,ci=.12,gr=1,o=.0):
    """basamento: gradini, zoccolo, dado, cimasa; ritorna la quota in cima"""
    y=0
    for i in range(gr):e=(gr-i)*.32+.18;m.box(-w/2-e,w/2+e,y,y+.17,-d/2-e,d/2+e,GRA);y+=.17
    m.box(-w/2-zo,w/2+zo,y,y+.28,-d/2-zo,d/2+zo,c);m.box(-w/2-zo*.6,w/2+zo*.6,y+.28,y+.38,-d/2-zo*.6,d/2+zo*.6,c);m.box(-w/2,w/2,y+.38,y+h-.3,-d/2,d/2,c)
    if h>1.6:
        for s in(1,-1):m.box(-w/2+.16,w/2-.16,y+.56,y+h-.5,min(s*d/2,s*(d/2+.03)),max(s*d/2,s*(d/2+.03)),c*.9)
    m.box(-w/2-ci*.5,w/2+ci*.5,y+h-.3,y+h-.18,-d/2-ci*.5,d/2+ci*.5,c);m.box(-w/2-ci,w/2+ci,y+h-.18,y+h,-d/2-ci,d/2+ci,c);return y+h
def figura(m,F,c,y,k,**o):v,f,n=F;m.add(v,f,c,n,t=(0,y,0),k=k,rum=.05,**o)
def recinto(m,w,d):
    for s in(-1,1):
        m.box(-w/2,w/2,.0,.12,s*d/2-.09,s*d/2+.09,GRA);m.box(s*w/2-.09,s*w/2+.09,0,.12,-d/2,d/2,GRA)
        for y in(.35,.78):m.asta((-w/2,y,s*d/2),(w/2,y,s*d/2),.018,FER,4);m.asta((s*w/2,y,-d/2),(s*w/2,y,d/2),.018,FER,4)
    for x in np.linspace(-w/2,w/2,max(3,int(w/.9)+1)):
        for s in(-1,1):m.asta((x,.1,s*d/2),(x,.9,s*d/2),.022,FER,4)
    for z in np.linspace(-d/2,d/2,max(3,int(d/.9)+1))[1:-1]:
        for s in(-1,1):m.asta((s*w/2,.1,z),(s*w/2,.9,z),.022,FER,4)
# ---------- monumenti
def fai():
    m=M();y=dado(m,1.7,1.7,3.3,IST,gr=3)            # Goldoni, campo San Bartolomeo (bronzo, 1883): tricorno e bastone
    m.box(-.62,.62,y,y+.12,-.62,.62,BRO);figura(m,uomo((((-.18,.62,-.06),(-.10,.56,-.12)),((.20,.62,.02),(.19,.52,.15))),capp=tricorno,coda=.27,ph=1),BRO,y+.12,2.75);m.asta((.52,y+.12,.55),(.52,y+1.55,.42),.025,BRO);m.fine('goldoni')
    m=M();recinto(m,7.2,7.2);y=dado(m,2.1,2.1,3.4,GRA,gr=2);figura(m,uomo((((-.20,.64,-.02),(-.13,.50,.09)),((.21,.66,.05),(.28,.56,.19))),coda=.28,mant=1,ph=2),BRO,y,2.9);v,f,n=leone(1,1);m.add(v,f,BRO,n,t=(0,.36,1.75),k=1.05,ry=math.pi/2);m.fine('manin')    # Manin (1875), col leone alato ai piedi
    m=M();y=dado(m,1.8,1.8,3.0,IST,gr=2)            # Tommaseo, campo Santo Stefano (marmo, 1882): braccia conserte, pila di libri dietro
    figura(m,uomo((((-.18,.62,.05),(.06,.645,.115)),((.18,.60,.05),(-.06,.61,.125))),barba=2,coda=.24,ph=3),MAR,y,2.7)
    for i,(a,b) in enumerate(((.36,.28),(.34,.30),(.37,.26),(.32,.28),(.35,.25),(.30,.24))):m.box(-a+.03*(i%2),a-.02*(i%3),y+i*.17,y+i*.17+.155,-.62-.02*(i%2),-.62+b*1.5,MAR*(.97 if i%2 else .9))
    m.fine('tommaseo')
    m=M();y=dado(m,1.6,1.6,2.7,IST,gr=2);figura(m,frate(),BRO,y,2.7);m.fine('sarpi')      # Paolo Sarpi, campo Santa Fosca (bronzo, 1892)
    m=M();recinto(m,4.6,8.6);m.box(-1.55,1.55,.0,.3,-2.45,2.45,GRA);m.box(-1.25,1.25,.3,.75,-2.1,2.1,MAR);m.box(-.95,.95,.75,5.2,-1.75,1.75,MAR)   # Colleoni (bronzo, 1488): basamento alto con le colonne corinzie
    for s in(-1,1):
        for z in(-1.72,0,1.72):m.giro([(.24,.75),(.24,.9),(.17,.98),(.165,2.8),(.15,4.55),(.19,4.6),(.17,4.66),(.27,5.05),(.27,5.15)],MAR,12,s*1.12,z)
    m.box(-1.45,1.45,5.15,5.75,-2.12,2.12,MAR);m.box(-1.58,1.58,5.75,5.95,-2.25,2.25,MAR);m.box(-1.0,1.0,5.95,6.35,-1.85,1.85,MAR)
    v,f,n=cavallo();m.add(v,f,BRO,n,t=(0,6.35,-.05),k=1.32,rum=.05);m.asta((.50*1.32,6.35+1.78*1.32,.28),(.58*1.32,6.35+2.02*1.32,.55),.03,BRO);m.fine('colleoni')
    m=M();                                                                                # Vittorio Emanuele II, riva degli Schiavoni (bronzo, 1887)
    for i in range(3):e=(3-i)*.38;m.box(-1.9-e,1.9+e,i*.18,(i+1)*.18,-3.3-e,3.3+e,GRA)
    m.box(-1.55,1.55,.54,1.2,-2.5,2.5,GRA);m.box(-1.2,1.2,1.2,3.9,-2.0,2.0,GRA);m.box(-1.4,1.4,3.9,4.25,-2.25,2.25,GRA);m.box(-1.15,1.15,4.25,4.5,-2.0,2.0,GRA)
    v,f,n=cavallo('trotto','re');m.add(v,f,BRO,n,t=(0,4.5,-.05),k=1.42,rum=.05);m.asta((.60,4.5+2.55*1.42,.55),(.72,4.5+3.35*1.42,1.5),.028,BRO)
    v,f,n=fig(9,armL=((-.19,.64,.04),(-.15,.76,.17)),armR=((.19,.62,.04),(.24,.50,.16)),beard=0,turn=-.1,tris=1900);m.add(v,f,BRO,n,t=(0,.54,2.95),k=2.35);v,f,n=leone(1,1,3000);m.add(v,f,BRO,n,t=(0,.54,-3.0),k=.95,ry=math.pi/2);m.fine('re')
    for nome,su in(('marco','leone'),('todaro','santo')):                                  # le due colonne della Piazzetta: granito, leone di bronzo e San Todaro col drago
        m=M()
        for i in range(4):r=2.95-i*.38;m.giro([(r,i*.19),(r,(i+1)*.19),(r-.5,(i+1)*.19)],IST,8,liscio=False,a0=math.pi/8)
        m.giro([(1.25,.7),(1.25,1.15),(1.1,1.2),(1.18,1.35),(1.0,1.5),(.93,1.6),(.92,5),(.90,9),(.84,12.1),(.92,12.2)],h3('#a78d84') if su=='leone' else h3('#9c8f8a'),24);m.giro([(.86,12.2),(.98,12.5),(1.3,13.0),(1.42,13.25)],IST,20);m.box(-1.45,1.45,13.25,13.6,-1.45,1.45,IST);m.box(-1.2,1.2,13.6,14.0,-1.2,1.2,IST)
        if su=='leone':v,f,n=leone();m.add(v,f,BRO,n,t=(0,14.0,-.05),k=1.18)
        else:
            k=2.45;v,f,n=fig(12,armL=((-.20,.63,.02),(-.22,.52,.12)),armR=((.20,.66,.02),(.24,.78,.10)),beard=0,turn=0,tris=2200);m.add(v,f,MAR,n,t=(0,14.42,0),k=k);m.asta((.24*k,14.42,.25),(.24*k,14.42+1.22*k,.25),.035,FER)
            m.sdf(lambda P:np.maximum(ell(P,(0,.6,0),(.24,.34,.07)),-ell(P,(0,.6,-.09),(.2,.3,.07))),(-.3,.2,-.15),(.3,1,.15),.03,260,MAR,t=(-.55,14.75,.34))
            def dr(P):
                x,y,z=P[...,0],P[...,1],P[...,2];b=smin(cap(P,(-.95,.22,0),(.55,.24,0),.16,.20),cap(P,(.55,.26,0),(1.25,.30,.05),.17,.07),.08);b=smin(b,cap(P,(-.9,.2,0),(-1.5,.14,.25),.13,.03),.08)
                for a in(-.6,.35):
                    for s in(-1,1):b=smin(b,cap(P,(a,.2,s*.12),(a+.08,.05,s*.32),.07,.05),.04)
                return b+.018*np.abs(np.sin(22*x))*(y>.25)
            m.sdf(dr,(-1.6,-.02,-.45),(1.4,.55,.45),.032,900,MAR*.93,t=(0,14.0,0))
        m.fine(nome)
    m=M();m.giro([(3.6,0),(3.6,.45),(3.3,.5),(3.3,.2)],IST,24);m.giro([(0.01,.28),(3.3,.28)][::-1],h3('#5f8a84'),24)       # Garibaldi, in fondo a via Garibaldi (bronzo, 1885): sullo scoglio, col leone
    def sc(P):
        x,y,z=P[...,0],P[...,1],P[...,2];r=1.75-.27*y;a=np.arctan2(x,z);return np.maximum((np.sqrt(x*x+z*z)-r-.16*np.sin(5*a+2*y)-.10*np.sin(11*a-4*y)-.09*np.sin(7*y+3*a))*.6,np.maximum(y-3.1,-y))
    m.sdf(sc,(-2.3,-.05,-2.3),(2.3,3.2,2.3),.075,1700,GRA*.92,t=(0,.28,0));figura(m,uomo((((-.20,.62,.0),(-.10,.51,.11)),((.20,.62,.02),(.16,.47,.13))),barba=1,capp=berretto,coda=.44,mant=2,ph=4),BRO,3.36,2.6);m.asta((.42,3.4,.55),(.42,4.75,.34),.028,BRO)
    v,f,n=leone(0,1);m.add(v,f,BRO,n,t=(.1,.95,1.85),k=.85,ry=math.pi/2);m.fine('garibaldi')
    # Gobbo di Rialto: accovacciato, regge la scaletta (marmo, 1541)
    m=M()
    def go(P):
        x,y,z=P[...,0],P[...,1],P[...,2];b=smin(cap(P,(0,.42,-.20),(0,.86,-.02),.16,.19),cap(P,(-.17,.92,.02),(.17,.92,.02),.10),.08)
        for S in(-1,1):
            b=smin(b,cap(P,(S*.10,.40,-.18),(S*.20,.50,.26),.12,.09),.05);b=smin(b,cap(P,(S*.20,.50,.26),(S*.19,.08,.10),.085,.055),.03);b=smin(b,ell(P,(S*.20,.05,.18),(.06,.05,.14)),.02);b=smin(b,cap(P,(S*.23,.90,.03),(S*.30,.64,.12),.075,.06),.03);b=smin(b,cap(P,(S*.30,.64,.12),(S*.21,.56,.30),.055,.045),.02)
        b=smin(b,cap(P,(0,.94,.05),(0,1.0,.20),.08),.03);return np.minimum(b,testa(P,(0,1.03,.26),0,1,None,1.9))
    m.box(-.42,.42,0,.30,-.45,.48,IST);m.sdf(go,(-.45,-.02,-.45),(.45,1.25,.5),.0155,2400,MAR,t=(0,.30,0))
    m.box(-.50,.50,1.36,1.52,-.62,.24,IST)
    for i in range(6):m.box(-.45,.45,0 if i else 0,1.52-.22*i-.0,-.62-.30*(i+1),-.62-.30*i,IST)
    m.fine('gobbo')
    m=M();m.box(-.45,.45,0,.55,-.4,.4,IST);figura(m,fig(21,armL=((-.18,.62,.05),(-.07,.58,.15)),armR=((.18,.62,.04),(.09,.52,.16)),beard=1,turn=0,tris=2000,attr=lambda Q:turbante(np.stack([Q[...,0],Q[...,1]-.925,Q[...,2]-.018],-1))),MAR*.95,.55,1.95);m.box(-.03,.03,.55+.915*1.95,.55+.95*1.95,.13,.20,FER);m.fine('moro')   # sior Antonio Rioba, campo dei Mori
    # statue dei giardini e altre figure storiche
    for nome,F,c,w,h,k in(('uomoB',uomo(ph=5,barba=1),BRO,1.2,2.2,2.3),('uomoM',uomo((((-.20,.63,0),(-.16,.47,.06)),((.19,.63,.04),(.06,.60,.14))),ph=6,mant=1,barba=1),MAR,1.2,2.2,2.3),
      ('donna',fig(31,beard=0,turn=.25,armL=((-.17,.60,.06),(-.03,.56,.15)),armR=((.19,.60,0),(.16,.44,.08))),MAR,.9,1.2,1.85),('antico',fig(33,beard=1,turn=-.2,armL=((-.19,.62,-.01),(-.17,.46,.08)),armR=((.19,.66,.05),(.20,.80,.13))),MAR,.9,1.2,1.9),
      ('allegoria',fig(35,beard=0,turn=.1,armL=((-.19,.63,.03),(-.10,.55,.15)),armR=((.20,.62,.0),(.17,.45,.08)),lean=.03),MAR*.96,.9,1.1,1.8),('bambino',fig(37,beard=0,turn=.3),MAR*.95,.8,1.1,1.45)):
        m=M();y=dado(m,w,w,h,IST,zo=.10,ci=.08,gr=1);figura(m,F,c,y,k);m.fine(nome)
    for nome,c,b_ in(('bustoB',BRO,1),('bustoM',MAR,0),('bustoP',BRO,0)):
        m=M();m.box(-.5,.5,0,.16,-.45,.45,GRA);m.box(-.34,.34,.16,.34,-.30,.30,IST);m.box(-.27,.27,.34,1.62,-.235,.235,IST,ras=-.02);m.box(-.33,.33,1.62,1.74,-.29,.29,IST);k=1.95;v,f,n=busto(len(nome)+b_,b_,None if nome!='bustoP' else berretto);m.add(v,f,c,n,t=(0,1.74-.58*k,0),k=k);m.fine(nome)
    m=M();y=dado(m,1.5,1.5,1.9,IST,gr=2);m.box(-.5,.5,y,y+4.6,-.5,.5,MAR,ras=.16,d=1);m.giro([(.48,y+4.6),(.01,y+5.1)],MAR,4,liscio=False,a0=math.pi/4);m.fine('obelisco')
    m=M();m.giro([(1.0,0),(1.0,.2),(.3,.2)],GRA,8,liscio=False);m.box(-.42,.42,.2,.95,-.42,.42,IST);m.giro([(.34,.95),(.34,1.05),(.25,1.15),(.245,2.5),(.21,4.1),(.25,4.15),(.22,4.2),(.36,4.5)],MAR,16);m.box(-.38,.38,4.5,4.62,-.38,.38,IST);m.giro([(.01,4.62),(.22,4.72),(.27,4.9),(.2,5.1),(.01,5.18)],BRO,12);m.fine('colonna')
    m=M();y=dado(m,1.0,1.0,1.1,IST,gr=2);m.giro([(.36,y),(.27,y+.14),(.26,y+2.2),(.22,y+3.7),(.36,y+4.0)],MAR,16);m.box(-.4,.4,y+4.0,y+4.14,-.55,.55,IST);v,f,n=leone(1,0,1700);m.add(v,f,MAR,n,t=(0,y+4.14,0),k=.42);m.fine('leonecol')
    pozzi()
# ---------- vere da pozzo
def pozzi():
    """quattro forme veneziane: capitello con volute agli angoli, ottagono a specchiature, cilindro con archetti, quadrata con rosette; gradini e coperchio di ferro"""
    R4=[i*math.pi/2 for i in range(4)];pi=math.pi
    def disco(m,c,a,r,sp,col,n=10):   # tondo in rilievo sulla faccia che guarda a (angolo), c = (raggio, quota, scarto di lato)
        sx,cx=math.sin(a),math.cos(a);P=[];F=[];N=(sx,0,cx);T=(cx,0,-sx);O=(c[0]*sx+c[2]*cx,c[1],c[0]*cx-c[2]*sx)
        for k,(rr,d) in enumerate(((r,0),(r*.86,sp),(r*.45,sp*.5),(r*.3,sp*1.2),(.001,sp*1.4))):
            for q in range(n):t=2*pi*q/n;P.append([O[e]+T[e]*rr*math.sin(t)+(rr*math.cos(t) if e==1 else 0)+N[e]*d for e in range(3)])
        for k in range(4):
            for q in range(n):u,v=k*n+q,k*n+(q+1)%n;F+=[(u,v+n,v),(u,u+n,v+n)]
        m.add(P,F,col)
    def lastrina(m,a,r,x0,x1,y0,y1,sp,col):   # tavoletta in rilievo sulla faccia a distanza r
        q=M();q.box(x0,x1,y0,y1,r-.02,r+sp,col);V,N,C,F,ru=q.p[0];cy,sy=math.cos(a),math.sin(a);Rm=A([[cy,0,sy],[0,1,0],[-sy,0,cy]]);m.p.append((V@Rm.T,N@Rm.T,C,F,ru))
    def base(m,gr,ng,l):
        y=0
        for i in range(gr):r=1.40+.34*(gr-1-i);m.giro([(r,y),(r,y+.155),(.35,y+.16)],GRA,ng or(26 if not l else 12),liscio=False,a0=pi/ng if ng else 0);y+=.16
        return y
    def ferro(m,r,y,n,l,a0=0):
        m.giro([(r,y),(r,y+.035),(r*.55,y+.06),(.01,y+.07)],FER,n if not l else min(n,8),liscio=False,a0=a0)
        if not l:
            for a in(0,pi/2):m.asta((-r*math.cos(a),y+.045,-r*math.sin(a)),(r*math.cos(a),y+.045,r*math.sin(a)),.022,FER,4)
    for l in(0,1):
        suf='_l' if l else '';n=12 if l else 28
        # A: capitello, tondo in basso e quadrato in cima
        c=IST;m=M();y=base(m,2,8,l);m.giro([(.66,y),(.66,y+.07),(.60,y+.12),(.55,y+.17),(.55,y+.40),(.60,y+.58),(.70,y+.76),(.74,y+.80)],c,n);m.box(-.76,.76,y+.79,y+.86,-.76,.76,c*.97);m.box(-.82,.82,y+.86,y+.99,-.82,.82,c)
        if not l:
            m.giro([(.575,y+.40),(.60,y+.42),(.60,y+.45),(.58,y+.47)],c*.95,n)
            for a in R4:
                disco(m,(.585,y+.62,0),a,.155,.07,c);b=a+pi/4;ux,uz=math.sin(b),math.cos(b)     # rosetta al centro, voluta all'angolo
                for d in(-.055,.055):
                    for rr,o in((.135,.01),(.085,.032)):
                        q=M();q.giro([(rr,-.045-o),(rr,.045+o),(.01,.045+o)],c*1.02,12,liscio=False);q.giro([(.01,-.045-o),(rr,-.045-o)],c,12,liscio=False)
                        for V,N,C,F,ru in q.p:Z=np.c_[V[:,1]+d*0,V[:,0],V[:,2]];Nz=np.c_[N[:,1],N[:,0],N[:,2]];F=F[:,::-1];cy,sy=math.cos(b),math.sin(b);Rm=A([[cy,0,sy],[0,1,0],[-sy,0,cy]]);m.p.append((Z@Rm.T+A((ux*.74,y+.665,uz*.74)),Nz@Rm.T,C,F,ru))
                for k in(-1,0,1):                                                                # foglie
                    t=b+k*.30;q=M();q.box(-.07+.02*abs(k),.07-.02*abs(k),y+.17,y+.50-.07*abs(k),.50,.60,c*.98,ras=.03);V,N,C,F,ru=q.p[0];cy,sy=math.cos(t),math.sin(t);Rm=A([[cy,0,sy],[0,1,0],[-sy,0,cy]]);m.p.append((V@Rm.T,N@Rm.T,C,F,ru))
        ferro(m,.60,y+.985,20,l);m.fine('pozzoA'+suf,0)
        # B: ottagono a specchiature
        c=IST*.99;m=M();y=base(m,1,8,l);a8=pi/8;k=math.cos(pi/8);m.giro([(.93,y),(.93,y+.10),(.86,y+.15),(.83,y+.18),(.83,y+.80),(.87,y+.84),(.95,y+.90),(.95,y+1.0),(.60,y+1.0)],c,8,liscio=False,a0=a8)
        if not l:
            for i in range(8):
                a=i*pi/4;r=.83*k;w=.83*math.sin(pi/8)
                for x0,x1,y0,y1 in((-w+.03,-w+.085,.22,.76),(w-.085,w-.03,.22,.76),(-w+.085,w-.085,.22,.275),(-w+.085,w-.085,.705,.76)):lastrina(m,a,r,x0,x1,y+y0,y+y1,.03,c)
                disco(m,(r,y+.49,0),a,.135 if i%2 else .10,.045,c) if i%2==0 or 1 else 0
        ferro(m,.64,y+.995,8,l,a8);m.fine('pozzoB'+suf,0)
        # C: cilindro con archetti su colonnine, rosso di Verona
        c=h3('#c08a76');m=M();y=base(m,2,0,l);m.giro([(.90,y),(.90,y+.08),(.84,y+.13),(.79,y+.16),(.79,y+.82),(.84,y+.86),(.90,y+.91),(.90,y+1.0),(.60,y+1.0)],c,n)
        if not l:
            N_=10;pa=2*pi/N_;at=lambda t,h,r=.815:(r*math.sin(t),y+h,r*math.cos(t))
            for i in range(N_):
                t=i*pa;m.asta(at(t,.20),at(t,.55),.034,c*1.05,6);m.giro([(.05,y+.16),(.05,y+.20)],c,6,cx=.815*math.sin(t),cz=.815*math.cos(t),liscio=False);m.giro([(.036,y+.54),(.058,y+.60),(.058,y+.62)],c,6,cx=.815*math.sin(t),cz=.815*math.cos(t),liscio=False)
                P=[at(t+pa/2-pa/2*math.cos(pi*q/7),.61+.155*math.sin(pi*q/7)) for q in range(8)]
                for q in range(7):m.asta(P[q],P[q+1],.030,c*1.05,5)
        ferro(m,.64,y+.995,20,l);m.fine('pozzoC'+suf,0)
        # D: quadrata con cornici e rosette
        c=MAR*.97;m=M();y=base(m,1,4,l);m.box(-.80,.80,y,y+.10,-.80,.80,c);m.box(-.74,.74,y+.10,y+.15,-.74,.74,c);m.box(-.69,.69,y+.15,y+.82,-.69,.69,c,d=.17);m.box(-.75,.75,y+.82,y+.88,-.75,.75,c);m.box(-.82,.82,y+.88,y+1.0,-.82,.82,c)
        if not l:
            for i,a in enumerate(R4):
                for x0,x1,y0,y1 in((-.63,-.57,.20,.77),(.57,.63,.20,.77),(-.57,.57,.20,.26),(-.57,.57,.71,.77)):lastrina(m,a,.69,x0,x1,y+y0,y+y1,.03,c)
                disco(m,(.69,y+.485,0),a,.185,.06,c,14)
                for sx in(-1,1):disco(m,(.69,y+.485,sx*.39),a,.09,.045,c,8)
        ferro(m,.62,y+.995,20,l);m.fine('pozzoD'+suf,0)
fai()
def nodo(n):
    V,N,C,F=MO[n];k=np.c_[np.round(V*1000),np.round(N*40),np.round(C*60)].astype(np.int64);_,i,g=np.unique(k,axis=0,return_index=True,return_inverse=True);return(n,[(0,V[i],N[i],None,np.round((C[i]**2.2)*65535).astype(np.uint16),g.ravel()[F])])
L=[nodo(n) for n in MO];glb(Q0+'/../../gtvenice/statue.glb',L,[('statua',None,(1,1,1),{})],[])
print('MB',os.path.getsize(Q0+'/../../gtvenice/statue.glb')/1e6,'triangoli',sum(len(MO[n][3]) for n in MO))
