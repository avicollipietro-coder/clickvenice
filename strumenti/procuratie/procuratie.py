"""Facciate di Piazza San Marco (richiesta di Pietro del 30/12/2026: come i palazzi del Canal Grande): Procuratie Vecchie, Nuove, Ala Napoleonica, Biblioteca Marciana, piu' il retro.
Stesso metodo dei palazzi (rilievo -> ombra del cielo, ../palazzi/palazzi.py). Ogni facciata = due campate che si ripetono, tutta altezza (17,4 unita' = altezza vera del muro).
Disegno originale con gli ordini e le campate vere; decorazioni semplificate. Uscita: procuratie.webp, 5 colonne da 512 x 1024 (V N A M R).   python3 procuratie.py [uscita]"""
import sys,os,math,numpy as np,cv2
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','palazzi'))
import palazzi as p
from palazzi import *
X0=1.0
def sporco(t,k=1.):                     # come nei palazzi ma senza alghe: qui non c'e' l'acqua
    b=cv2.GaussianBlur(t.H,(0,0),.05*PM);sh=np.zeros_like(t.H);ac=np.zeros(N,np.float32)
    for y in range(N):ac=np.maximum(ac*.9905,np.clip((b[max(0,y-8)]-b[y])*7,0,1));sh[y]=ac
    st=noise(t.seed+20,.10,oct=3,ax=.55,ay=9);d=np.clip(sh*(.25+1.3*np.clip((st-.42)*4,0,1)),0,1)*.36*k;d*=(t.M!=2);t.A*=(1-d)[...,None];t.A+=(hx('#4d4a40')*d[...,None]*.35)
    Y=(S-(np.arange(N)+.5)/PM)[:,None];u=np.clip((.9-Y+(t.n2-.5)*1.2)/1.2,0,1)*.28*k;t.A*=(1-.35*u)[...,None]
p.sporco=sporco
def fondo(t,col='#e2dccd'):
    t.A[:]=hx(col);marmo(t,0,0,S,S,col,1.3,.52,.0,2,'#9a9384',.7)
def portico(t,m,x,w,y0,top,k):          # il buio sotto i portici, con le botteghe in fondo
    yy=(S-(np.arange(N)+.5)/PM)[:,None];xx=((np.arange(N)+.5)/PM)[None,:];f=np.clip((yy-y0)/(top-y0),0,1);c=np.zeros((N,N,3),np.float32);c[:]=hx('#2b2620')*(1.25-.6*f[...,None]);c*=(1+(t.n1-.5)*.4)[...,None];t.put(m,-.95,c)
    q=['#a07c4c','#927046','#6f5a40','#a88654'][k%4];W=w*.62
    t.put(m*t.mask(lambda c:c.rectangle(x-W/2,y0+.32,W,1.75)),-.9,'#1d1712');t.put(m*t.mask(lambda c:c.rectangle(x-W/2+.07,y0+.40,W-.14,1.58)),-.92,q,var=.3)
    for s in(-1,1):t.put(m*t.mask(lambda c:c.rectangle(x+s*W/6-.02,y0+.36,.04,1.66)),-.88,'#1d1712')
    t.put(m*t.mask(lambda c:c.rectangle(x-W/2,y0+2.1,W,.22)),-.86,['#3d2a1c','#26392f','#46251f','#2a2f3a'][k%4])
def arcata(t,x,w,ys,k,fascio=.34,chiave=True):
    t.put(t.mask(lambda c:tondo(c,x,0,ys,w+fascio*1.7)),.10,PIE,round=.05);t.put(t.mask(lambda c:tondo(c,x,0,ys,w+fascio*.8)),.04,PIE2,round=.04);m=t.mask(lambda c:tondo(c,x,0,ys,w));portico(t,m,x,w,0,ys+w/2,k)
    if chiave:t.rect(x-.15,ys+w/2-.05,x+.15,ys+w/2+.42,.24,PIE,round=.05)
    for s in(-1,1):t.rect(x+s*(w/2+.17)-.2,ys-.12,x+s*(w/2+.17)+.2,ys+.05,.17,PIE,round=.03)
def trabeazione(t,y0,y1,dec,xs,bay):     # architrave, fregio, cornice
    h=y1-y0;t.rect(0,y0,S,y0+h*.26,.14,PIE,round=.03);t.rect(0,y0+h*.26,S,y0+h*.70,.07,PIE2);n=0
    for x in xs:
        if dec=='tri':
            for k in range(4):
                u=x+k*bay/4;[t.rect(u+a-.035,y0+h*.29,u+a+.035,y0+h*.69,.13,PIE,round=.02) for a in(-.10,0,.10)]
                if k%2:t.circ(u+bay/8,y0+h*.48,h*.13,.11,PIE,round=.04)
        if dec=='fest':
            for k in range(3):
                u=x+(k+.5)*bay/3;t.put(t.mask(lambda c:(c.move_to(u-bay/7,y0+h*.62),c.curve_to(u-bay/14,y0+h*.30,u+bay/14,y0+h*.30,u+bay/7,y0+h*.62)),h*.14),.15,PIE,round=.05);t.circ(u-bay/6,y0+h*.56,h*.10,.17,PIE,round=.05)
        if dec=='occ':
            for u in(x+bay*.25,x+bay*.75):t.ring(u,y0+h*.48,h*.17,.08,.14,PIE);t.circ(u,y0+h*.48,h*.13,-.3,'#1b1f22')
    for i in range(int(S/.24)+1):t.rect(i*.24+.03,y0+h*.70,i*.24+.14,y0+h*.80,.20,PIE)
    t.rect(0,y0+h*.80,S,y1,.36,PIE,round=.06)
def balaustra(t,x0,x1,y0,y1,h=.12):
    t.rect(x0,y0,x1,y1,-.06,'#8d877a');t.rect(x0,y0,x1,y0+.10,h+.03,PIE,round=.02);t.rect(x0,y1-.11,x1,y1,h+.05,PIE,round=.03);n=max(2,int((x1-x0)/.17))
    for k in range(n):
        x=x0+(k+.5)*(x1-x0)/n;a=(y1-y0-.2);t.rect(x-.03,y0+.09,x+.03,y1-.1,h-.02,PIE,round=.02);t.circ(x,y0+.1+a*.36,.062,h,PIE,round=.05)
def semi(t,x,y0,y1,r,cap):
    if r*2<x<S-r*2:colonna(t,x,y0,y1,r,h=.32,cap=cap)
def edicola(t,x,y0,h,w,tri):            # finestra col timpano
    top=y0+h;t.rect(x-w/2-.34,y0-.02,x+w/2+.34,top+.12,.05,PIE2,round=.03)
    for s in(-1,1):colonna(t,x+s*(w/2+.20),y0,top+.05,.095,h=.17,cap=.24)
    m=t.mask(lambda c:c.rectangle(x-w/2,y0,w,h));t.rect(x-w/2-.08,y0,x+w/2+.08,top+.08,.09,PIE,round=.02);vetro(t,m,x-w/2,x+w/2,y0,top,h=-.35,tenda=.7*t.r.rand());t.rect(x-w/2-.38,top+.06,x+w/2+.38,top+.26,.22,PIE,round=.03);a=w/2+.42
    def q(c,e):
        yb=top+.26+e*.35
        if tri:c.move_to(x-a+e,yb);c.line_to(x+a-e,yb);c.line_to(x,top+.26+.62-e*.6);c.close_path()
        else:R=(a*a+.52*.52)/(2*.52);an=math.asin(min(1,(a-e)/R));cy=top+.26+.52-R;c.arc(x,cy,R-e*.6,math.pi/2-an,math.pi/2+an);c.close_path()
    t.put(t.mask(lambda c:q(c,0)),.24,PIE,round=.04);t.put(t.mask(lambda c:q(c,.17)),.08,PIE2)
def vecchie(t,b):
    fondo(t,'#e0dacc')
    for i in range(5):
        x=X0+(i+.5)*b;arcata(t,x,2.28,2.85,i,.30,False);xp=X0+i*b
        t.rect(xp-.36,0,xp+.36,.42,.14,PIE,round=.04)
    trabeazione(t,4.75,5.5,'',[],b)
    for y0,ys,yt in((5.95,8.55,10.0),(10.98,13.35,14.75)):
        w=.98;p2=b/2
        t.rect(0,y0-.45,S,y0-.06,.10,PIE2,round=.03)
        for i in range(11):
            x=X0+(i-.5)*p2;tonda(t,x,y0,ys,w,h=-.45,tenda=.7*t.r.rand())
        for i in range(11):
            x=X0+i*p2
            if x>S-.5:break
            colonna(t,x,y0,ys+.05,.115,h=.20);t.circ(x,ys+w*.72,.12,.10,'#b9b2a4',round=.03)
        trabeazione(t,yt-.45,yt+.35,'',[],b)
    trabeazione(t,15.45,17.4,'occ',[X0+i*b for i in range(-1,6)],b)
def ordini(t,b,quali):
    fondo(t,'#e6e0d2');X=[X0+i*b for i in range(-1,6)]
    if quali=='N':
        for i in range(5):arcata(t,X0+(i+.5)*b,2.12,2.75,i)
        for x in X:t.rect(x-.40,0,x+.40,.42,.36,PIE,round=.04);semi(t,x,.42,4.45,.27,.3)
        trabeazione(t,4.45,5.5,'tri',X,b)
        for y0,yt,ye,d in((5.5,9.95,10.95,'fest'),(10.95,15.55,17.4,'fest')):
            for i in range(5):
                x=X0+(i+.5)*b
                if x>S-1.4:break
                balaustra(t,x-b/2+.36,x+b/2-.36,y0+.10,y0+.82);edicola(t,x,y0+.95,2.25,1.16,(i+(y0>6))%2)
            for x in X:t.rect(x-.38,y0+.02,x+.38,y0+.85,.34,PIE,round=.04);semi(t,x,y0+.85,yt,.23,.42)
            trabeazione(t,yt,ye,d,X,b)
    if quali=='A':
        for i in range(5):arcata(t,X0+(i+.5)*b,2.2,3.0,i)
        for x in X:t.rect(x-.40,0,x+.40,.42,.36,PIE,round=.04);semi(t,x,.42,4.9,.27,.3)
        trabeazione(t,4.9,5.95,'tri',X,b)
        for i in range(5):x=X0+(i+.5)*b;balaustra(t,x-b/2+.36,x+b/2-.36,6.05,6.8);tonda(t,x,6.95,9.35,1.35,tenda=.6*t.r.rand())
        for x in X:t.rect(x-.38,5.97,x+.38,6.8,.34,PIE,round=.04);semi(t,x,6.8,11.1,.24,.45)
        trabeazione(t,11.1,12.3,'fest',X,b)
        for i in range(5):              # attico coi rilievi
            x=X0+(i+.5)*b;t.rect(x-b/2+.45,12.95,x+b/2-.45,15.75,.10,PIE,round=.05);t.rect(x-b/2+.6,13.1,x+b/2-.6,15.6,-.04,PIE2)
            t.circ(x,14.35,.52,.10,PIE,round=.16);t.ring(x,14.35,.62,.10,.13,PIE)      # scudo con le ghirlande
            for q in(-1,1):t.put(t.mask(lambda c:(c.move_to(x+q*.6,14.75),c.curve_to(x+q*.75,13.85,x+q*1.05,13.85,x+q*1.2,14.95)),.17),.09,PIE,round=.07);t.circ(x+q*1.2,14.98,.13,.11,PIE,round=.08)
        for x in X:t.rect(x-.32,12.35,x+.32,16.3,.20,PIE,round=.05);t.rect(x-.2,12.8,x+.2,15.9,.13,PIE2,round=.03)
        trabeazione(t,16.2,17.4,'',X,b)
    if quali=='M':
        for i in range(5):arcata(t,X0+(i+.5)*b,2.1,3.35,i)
        for x in X:t.rect(x-.44,0,x+.44,.45,.38,PIE,round=.04);semi(t,x,.45,5.2,.29,.32)
        trabeazione(t,5.2,6.75,'tri',X,b)
        for i in range(5):
            x=X0+(i+.5)*b
            if x>S-1.6:break
            balaustra(t,x-b/2+.38,x+b/2-.38,6.85,7.65);w=1.25;ys=10.5
            tonda(t,x,7.75,ys,w,h=-.6,tenda=.6*t.r.rand())
            for s in(-1,1):
                for e in(.18,.44):colonna(t,x+s*(w/2+e),7.7,ys+.02,.085,h=.20,cap=.24)
                t.rect(x+s*(w/2+.31)-.33,ys,x+s*(w/2+.31)+.33,ys+.18,.24,PIE,round=.03)
                t.put(t.mask(lambda c:(c.move_to(x+s*.45,ys+.86),c.curve_to(x+s*.8,ys+.95,x+s*1.1,ys+.85,x+s*1.22,ys+.35),c.line_to(x+s*.95,ys+.3),c.curve_to(x+s*.9,ys+.6,x+s*.7,ys+.75,x+s*.45,ys+.70),c.close_path())),.13,PIE,round=.06)
        for x in X:t.rect(x-.42,6.8,x+.42,7.7,.38,PIE,round=.04);semi(t,x,7.7,12.1,.26,.5)
        trabeazione(t,12.1,15.6,'fest',X,b)
        for x in X:[(t.ring(u,14.15,.36,.10,.16,PIE),t.circ(u,14.15,.30,-.3,'#1b1f22')) for u in(x+b/6*2,x+b/6*4)]
        for x in X:balaustra(t,x+.42,x+b-.42,15.75,17.25);t.rect(x-.42,15.6,x+.42,17.4,.30,PIE,round=.04)
        t.rect(0,17.2,S,17.4,.30,PIE,round=.03)
def retro(t,b):
    t.A[:]=hx('#cdb996');t.M[:]=1;t.A*=(1+(t.n2-.5)*.22+(t.n1-.5)*.14)[...,None];t.H[:]=(t.n1-.5)*.012;t.rect(0,0,S,.8,.08,'#c9c3b4',var=.2)
    for y0,h in((1.35,1.7),(6.3,2.3),(11.2,2.2),(14.9,1.1)):
        for i in range(6):
            x=X0+(i+.5)*b;w=1.0;t.rect(x-w/2-.15,y0-.12,x+w/2+.15,y0+h+.16,.08,PIE,round=.03);m=t.mask(lambda c:c.rectangle(x-w/2,y0,w,h));(grata(t,m,x-w/2,x+w/2,y0,y0+h,p=.2) if y0<2 else vetro(t,m,x-w/2,x+w/2,y0,y0+h,h=-.25,tenda=.6*t.r.rand()));davanzale(t,x,y0-.02,w+.4)
            if 2<y0<14:[t.rect(x+s*(w/2+.42)-.24,y0,x+s*(w/2+.42)+.24,y0+h,.08,'#35543f',round=.02,var=.2) for s in(-1,1)]
    for y in(4.9,10.0):t.rect(0,y,S,y+.2,.10,PIE,round=.04)
    t.rect(0,16.8,S,17.4,.26,PIE,round=.05)
# nome, campata vera / altezza vera del muro (m), funzione, sporco
FAC=[('V',3.04,17.2,vecchie,.75),('N',3.95,19.6,lambda t,b:ordini(t,b,'N'),.7),('A',3.95,18.0,lambda t,b:ordini(t,b,'A'),.55),('M',3.98,17.6,lambda t,b:ordini(t,b,'M'),.7),('R',3.3,17.4,retro,1.)]
if __name__=='__main__':
    from PIL import Image
    out=sys.argv[1] if len(sys.argv)>1 else '.';R=[]
    for i,(n,bay,H,f,k) in enumerate(FAC):
        t=Tav(300+i*17);b=bay*S/H;f(t,b);c,al=fai(t,k);P=2*b*PM;xa=X0*PM;L=.30*PM;W=int(round(P))
        def tag(x0):M=np.float32([[1,0,x0],[0,1,0]]);return cv2.warpAffine(c,M,(W,N),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE)
        q=tag(xa);z=tag(xa+P);e=np.clip(1-np.arange(W)/L,0,1)[None,:,None];q=q*(1-e)+z*e       # il giunto sfuma nella campata dopo
        r=cv2.resize((np.clip(q,0,1)*255).astype(np.uint8),(512,1024),interpolation=cv2.INTER_AREA);bl=cv2.GaussianBlur(r,(0,0),.9);r=cv2.addWeighted(r,1.4,bl,-.4,0);R.append(r);print(n)
    I=Image.fromarray(np.hstack(R));I.save(f'{out}/procuratie.webp',quality=86,method=6)
    Image.fromarray(np.hstack([np.hstack([cv2.resize(r,(int(1000*2*b/h),1000),interpolation=cv2.INTER_AREA)]*2) for r,(_,b,h,_,_) in zip(R,FAC)])).save(f'{out}/prova.jpg')
