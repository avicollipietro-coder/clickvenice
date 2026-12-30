"""NON USATE per ora: Pietro ha preferito le case di prima (30/12/2026). Si collegano con collegamento.patch.
Facciate delle case comuni di Venezia (richiesta di Pietro del 30/12/2026, al posto di quelle semplici disegnate in stili-case.js).
Quattro stili originali: vGotica (archi inflessi), vArchi (archi tondi), vClassica (finestre con architrave in pietra), vMattoni (gotico a mattoni). 12 riquadri l'uno da 2,6 x 3,2 m (CELLE).
Stesso metodo dei palazzi (rilievo -> ombra del cielo + normali; usa ../palazzi/palazzi.py). Il fondo e' uguale sui bordi di ogni riquadro, cosi' accostati non si vede la giunta.
Uscita: case.webp 2048 (alfa 255 pietra, 191 intonaco da tingere, 128 vetro), case-s.webp 1536, case-n.webp 1024.   python3 case.py [uscita]"""
import sys,os,math,numpy as np,cv2
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','palazzi'))
import palazzi as p
from palazzi import *
CELLE=['G','D','W','F','F2','FC','FC2','B','X','T','P','PG']
BW,FH=2.6,3.2;SX,SY=2.9,3.48;SOT=1.74      # riquadro, passo nella tavola, altezza della prima fila
CW,CH=int(round(BW*PM)),int(round(FH*PM))
def orig(i):return .15+(i%6)*SX, .14+(i//6)*SY+SOT
def pern(seed,sc,oct=4,ax=1.,ay=1.):       # rumore che si ripete ogni riquadro
    r=rs(seed);o=np.zeros((CH,CW),np.float32);a=1;t=0
    for k in range(oct):
        gx=max(2,int(BW/sc/ax*2**k));gy=max(2,int(FH/sc/ay*2**k));g=r.rand(gy,gx).astype(np.float32);g=np.pad(g,2,mode='wrap');sx,sy=CW/gx,CH/gy
        M=np.float32([[sx,0,-1.5*sx-.5],[0,sy,-1.5*sy-.5]]);o+=a*cv2.warpAffine(g,M,(CW,CH),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE);t+=a;a*=.5
    return o/t
X=(np.arange(N)+.5)/PM;Y=S-X
LX=np.zeros(N,np.float32);LY=np.zeros(N,np.float32);IX=np.floor(X/SX).astype(int);IY=np.floor((Y-SOT)/SY).astype(int)
LX=X-(.15+IX*SX);LY=Y-SOT-(.14+IY*SY)      # coordinate dentro il riquadro (anche fuori, nei margini)
def stendi(c):
    j=np.clip(((LX%BW)*PM).astype(int),0,CW-1);i=np.clip((CH-1-((LY%FH)*PM).astype(int)),0,CH-1);return c[i][:,j]
class Casa(Tav):
    def __init__(s,seed):
        super().__init__(seed);s.n1=stendi(pern(seed+1,.25));s.n2=stendi(pern(seed+2,1.3));s.n3=stendi(pern(seed+3,.05,2));s.fine=stendi(pern(seed+5,.09,3,.5,6.))
        cv=np.zeros(1)
def zona(i):
    x0,y0=orig(i);return x0,y0
def chiazza(t,i,cx,cy,rx,ry,seed):          # intonaco caduto: si vedono i mattoni
    x0,y0=zona(i);xx=(X-x0-cx)[None,:];yy=(Y-y0-cy)[:,None];nn=cv2.resize(rs(seed).rand(90,90).astype(np.float32),(N,N),interpolation=cv2.INTER_CUBIC);n2=noise(seed+3,.35);d=np.sqrt((xx/rx)**2+(yy/ry)**2)+(n2-.5)*1.9+(nn-.5)*.25
    m=((d<.78)&(np.abs(xx)<rx*1.5)&(np.abs(yy)<ry*1.6)).astype(np.float32);m=cv2.GaussianBlur(m,(0,0),1.);bor=cv2.dilate(m,np.ones((7,7)))-m
    if m.max()<.5:return
    A0,H0,M0=t.A.copy(),t.H.copy(),t.M.copy();matt(t);k=(m>.5);t.A=np.where(k[...,None],t.A*.92,A0*(1+.10*bor[...,None]));t.H=np.where(k,t.H-.03,H0);t.M=np.where(k,0,M0)
def matt(t,base='#a9714f'):                 # mattoni che combaciano da un riquadro all'altro (10 x 40)
    bh,bl=.08,.26;yy=LY%FH;xx=LX%BW;XX,YY=np.meshgrid(xx,yy);R=np.floor(YY/bh).astype(int)%40;xo=XX+(R%2)*bl/2;C=np.floor(xo/bl).astype(int)%10
    r=rs(t.seed+50);v=r.rand(40,10).astype(np.float32)[R,C];v2=r.rand(40,10).astype(np.float32)[R,C];fy=np.abs((YY/bh)%1-.5)*2;fx=np.abs((xo/bl)%1-.5)*2;j=np.clip(np.maximum((fy-.76)/.16,(fx-.92)/.05),0,1)
    c=hx(base)*(.76+.42*v)[...,None];q=(.4*(v2>.84))[...,None];c=c*(1-q)+hx('#d3ae82')*q;q=(.5*(v2<.10))[...,None];c=c*(1-q)+hx('#6f4433')*q;c=c*(1-j[...,None])+hx('#c4b59c')*j[...,None];c*=(1+(t.n2-.5)*.35+(t.n1-.5)*.35)[...,None]
    t.A[:]=c;t.H[:]=-.014*j+(v-.5)*.008;t.M[:]=0
def into(t):
    t.A[:]=hx('#cfcac2')*(1+(t.n2-.5)*.20+(t.n1-.5)*.16+(t.fine-.5)*.10)[...,None];t.M[:]=1;t.H[:]=(t.n1-.5)*.014+(t.n3-.5)*.005
def zocc(t,i,h=.72):                        # zoccolo in pietra d'Istria a lastre
    x0,y0=zona(i);W=BW+.3;xa=x0-.15
    t.rect(xa,y0-.14,xa+W,y0+h,.06,'#cdc6b8',var=.16)
    for k,yy in enumerate((h*.5,)):t.rect(xa,y0+yy-.008,xa+W,y0+yy+.008,.045,'#8d8779')
    for k,(xx,a,b) in enumerate(((.65,0,.5),(1.95,0,.5),(0,.5,1),(1.3,.5,1),(2.6,.5,1))):t.rect(x0+xx-.008,y0+h*a,x0+xx+.008,y0+h*b,.045,'#8d8779')
    t.rect(xa,y0+h-.07,xa+W,y0+h+.03,.11,PIE,round=.04)
def marca(t,i):                             # marcapiano in basso
    x0,y0=zona(i);xa,xb=x0-.15,x0+BW+.15;t.rect(xa,y0-.02,xb,y0+.15,.10,PIE,round=.04);t.rect(xa,y0+.11,xb,y0+.19,.15,PIE,round=.03);t.rect(xa,y0-.09,xb,y0-.02,.05,PIE2,round=.02)
def corn(t,i,mens=True):                    # cornicione
    x0,y0=zona(i);xa,xb=x0-.15,x0+BW+.15;y=y0+FH;t.rect(xa,y-.56,xb,y-.46,.09,PIE,round=.04);t.rect(xa,y-.46,xb,y-.2,.03,PIE2)
    if mens:
        for k in range(-1,9):t.rect(x0+k*.325+.09,y-.45,x0+k*.325+.235,y-.2,.22,PIE,round=.04)
    t.rect(xa,y-.2,xb,y+.14,.30,PIE,round=.05)
def scuro(t,x,y0,w,h,col,q=.05,stec=True):  # un'anta con le stecche
    t.rect(x-w/2,y0,x+w/2,y0+h,q,col,round=.015,var=.16);d=tuple(hx(col)*.55);dc='#%02x%02x%02x'%tuple(int(v*255) for v in d)
    if stec:
        for a,b in((.05,.48),(.54,.96)):
            n=int(h*(b-a)/.062)
            for k in range(n):t.rect(x-w/2+.055,y0+h*a+k*.062,x+w/2-.055,y0+h*a+k*.062+.022,q-.03,dc)
    else:
        for k in(-.17,.17):t.rect(x+w*k-.006,y0+.03,x+w*k+.006,y0+h-.03,q-.02,dc)
        for a in(.12,.5,.86):t.rect(x-w/2+.03,y0+h*a-.03,x+w/2-.03,y0+h*a+.03,q+.02,col,round=.012)
VERDI=['#2f5a45','#6b3526'];
def fin(t,i,tipo,cx=1.3,y0=.62,w=.92,h=1.25,ante=None,chiuso=False,tenda=None,dav=True,k=1.,fondo=-.30):
    """finestra completa: cornice, vetro, davanzale, ante"""
    ox,oy=zona(i);x=ox+cx;y0=oy+y0;ys=y0+h;tenda=t.r.rand()*.8 if tenda is None else tenda
    if tipo=='ogiva':
        top=ys+w/2*1.72*k;t.put(t.mask(lambda c:ogiva(c,x,y0-.02,ys,w+.36,1.03*k)),.13,PIE,round=.05);t.put(t.mask(lambda c:ogiva(c,x,y0-.02,ys,w+.14,1.02*k)),.05,PIE2,round=.03);m=t.mask(lambda c:trilobo(c,x,y0,ys,w-.04,k));tutto=t.mask(lambda c:ogiva(c,x,y0,ys,w,k));t.circ(x,top+.13,.07,.18,PIE,round=.06)
    elif tipo=='tondo':
        top=ys+w/2;t.put(t.mask(lambda c:tondo(c,x,y0-.02,ys,w+.36)),.12,PIE,round=.05);t.put(t.mask(lambda c:tondo(c,x,y0-.02,ys,w+.16)),.07,PIE2,round=.03);m=tutto=t.mask(lambda c:tondo(c,x,y0,ys,w));t.rect(x-.09,top-.02,x+.09,top+.24,.18,PIE,round=.03)
        for q in(-1,1):t.rect(x+q*(w/2+.09)-.12,ys-.09,x+q*(w/2+.09)+.12,ys+.03,.15,PIE,round=.03)
    else:
        top=ys;t.rect(x-w/2-.15,y0-.02,x+w/2+.15,top+.16,.10,PIE,round=.03);t.rect(x-w/2-.05,y0,x+w/2+.05,top+.05,.06,PIE2,round=.02);m=tutto=t.mask(lambda c:c.rectangle(x-w/2,y0,w,h))
        if tipo=='trave':t.rect(x-w/2-.19,top+.16,x+w/2+.19,top+.25,.08,PIE2);t.rect(x-w/2-.27,top+.25,x+w/2+.27,top+.34,.20,PIE,round=.03)
    vetro(t,m,x-w/2,x+w/2,y0,top,h=fondo,tenda=tenda)
    if chiuso and ante:
        t.put(tutto,-.03,ante,var=.16);d=hx(ante)*.5;dc='#%02x%02x%02x'%tuple(int(v*255) for v in d);n=int((top-y0)/.065)
        for q in range(n):t.put(tutto*t.mask(lambda c:[c.rectangle(x-w/2+.06,y0+.06+q*.065,w/2-.1,.022),c.rectangle(x+.04,y0+.06+q*.065,w/2-.1,.022)]),-.07,dc)
        t.rect(x-.012,y0,x+.012,min(top,ys+w*.3),-.09,dc);t.rect(x-w/2+.02,y0+(ys-y0)*.52-.05,x+w/2-.02,y0+(ys-y0)*.52+.04,-.02,ante,round=.01)
    elif ante:
        aw=min(.44,w/2);hh=ys-y0+(0 if tipo in('rett','trave') else w*.22)
        for q in(-1,1):scuro(t,x+q*(w/2+.19+aw/2),y0+.02,aw,hh-.02,ante,.09)
    if dav:davanzale(t,x,y0-.01,w+.5)
    return m,x,y0,ys,top
def inferriata(t,m,x0,x1,y0,y1,h=-.02):
    n=max(3,int((x1-x0)/.15));v=max(3,int((y1-y0)/.24));w=.028
    for k in range(1,n):x=x0+(x1-x0)*k/n;t.put(m*t.mask(lambda c:c.rectangle(x-w/2,y0,w,y1-y0)),h,FER,round=.013)
    for k in range(1,v):y=y0+(y1-y0)*k/v;t.put(m*t.mask(lambda c:c.rectangle(x0,y-w/2,x1-x0,w)),h+.01,FER,round=.013)
def terra(t,i,st):                          # finestra bassa con l'inferriata
    ox,oy=zona(i);x=ox+1.3;a={'g':('tondo',1.05,.80,.72),'a':('tondo',1.05,.86,.70),'c':('trave',1.05,.92,1.15),'m':('rett',1.05,.84,1.2)}[st];tp,y,w,h=a;m,x,y0,ys,top=fin(t,i,tp,y0=y,w=w,h=h,tenda=.5,fondo=-.26);inferriata(t,m,x-w/2,x+w/2,y0,top)
def porta(t,i,st,acqua):
    ox,oy=zona(i);x=ox+1.3;w=1.5 if acqua else 1.12;arco=st!='c' or acqua;f=ogiva if st in'gm' and acqua else tondo;ys=oy+(1.75 if f is ogiva else 2.0 if acqua else 2.02);top=ys+w/2*(1.72*.72 if f is ogiva else 1);K=.72
    A=(lambda c,W,e=0:ogiva(c,x,oy-.13,ys+e,W,K)) if f is ogiva else (lambda c,W,e=0:tondo(c,x,oy-.13,ys+e,W))
    if arco:
        t.put(t.mask(lambda c:A(c,w+.52)),.17,PIE,round=.07);t.put(t.mask(lambda c:A(c,w+.20)),.09,PIE2,round=.05);m=t.mask(lambda c:A(c,w))
        if f is tondo:
            t.rect(x-.12,top-.03,x+.12,top+.31,.24,PIE,round=.04)
            for q in(-1,1):t.rect(x+q*(w/2+.13)-.16,ys-.12,x+q*(w/2+.13)+.16,ys+.03,.21,PIE,round=.03)
    else:
        ys=top=oy+2.45;t.rect(x-w/2-.24,oy-.13,x+w/2+.24,top+.22,.14,PIE,round=.04);t.rect(x-w/2-.08,oy-.13,x+w/2+.08,top+.07,.08,PIE2,round=.03);t.rect(x-w/2-.36,top+.30,x+w/2+.36,top+.40,.26,PIE,round=.04);t.rect(x-w/2-.28,top+.20,x+w/2+.28,top+.30,.12,PIE2);m=t.mask(lambda c:c.rectangle(x-w/2,oy-.13,w,top-oy+.13))
    t.put(m,-.42,'#12100e');yp=ys if arco else ys-.42      # sopra: lunetta coi ferri
    vetro(t,m*t.mask(lambda c:c.rectangle(x-1,yp,2,2)),x-w/2,x+w/2,yp,top,h=-.36,ante=False);inferriata(t,m*t.mask(lambda c:c.rectangle(x-1,yp+.06,2,2)),x-w/2,x+w/2,yp,top,h=-.14)
    col={'g':'#4b3022','a':'#2f4a3c','c':'#5a3825','m':'#43301f'}[st];lg=m*t.mask(lambda c:c.rectangle(x-w/2,oy-.13,w,yp-oy+.13));t.put(lg,-.26,col,var=.22)
    if acqua:                               # porta d'acqua: tavole e chiodi, soglia, umido
        for k in range(1,9):t.put(lg*t.mask(lambda c:c.rectangle(x-w/2+w*k/9-.009,oy-.13,.018,3)),-.29,'#1c120b')
        for yy in(.55,1.35):t.put(lg*t.mask(lambda c:c.rectangle(x-w/2,oy+yy-.045,w,.09)),-.23,FER,round=.02)
        t.rect(x-w/2-.34,oy-.13,x+w/2+.34,oy+.13,.24,'#c4bfae',round=.04)
    else:
        for q in(-1,1):
            for a,b in((.16,.86),(.98,yp-oy-.14)):
                xm=x+q*w/4;pw=w/2-.16;t.rect(xm-pw/2,oy+a,xm+pw/2,oy+b,-.30,col,round=.02,var=.2);t.rect(xm-pw/2+.06,oy+a+.06,xm+pw/2-.06,oy+b-.06,-.25,col,round=.03,var=.2)
        t.put(lg*t.mask(lambda c:c.rectangle(x-.01,oy-.13,.02,3)),-.32,'#150d08');t.circ(x+.10,oy+1.08,.035,-.19,'#b8923f',round=.03);t.rect(x-w/2-.2,oy-.14,x+w/2+.2,oy+.09,.10,'#c9c3b4',round=.03)
    t.put(m*t.mask(lambda c:c.rectangle(x-w/2,yp-.05,w,.11)),-.12,PIE,round=.03)
def patera(t,x,y,r=.2):
    t.ring(x,y,r,.07,.10,PIE);t.circ(x,y,r-.04,.03,PIE2)
    for k in range(6):a=k*math.pi/3;t.circ(x+math.cos(a)*r*.45,y+math.sin(a)*r*.45,r*.2,.07,PIE,round=.03)
    t.circ(x,y,r*.22,.09,PIE,round=.03)
def fai_stile(seed,st):
    t=Casa(seed);(matt if st=='m' else into)(t);tipo={'g':'ogiva','a':'tondo','c':'trave','m':'ogiva'}[st];an={'g':['#2f5a45','#7a3324'],'a':['#3a6655','#6a4a30'],'c':['#2c5340','#7d3a28'],'m':['#2b4b3e','#4d3a2a']}[st];C={c:i for i,c in enumerate(CELLE)};b=t.r
    if st!='m':
        for c,cx,cy,rx,ry in(('G',.42,1.15,.20,.40),('D',2.24,1.25,.15,.40),('FC2',2.15,.48,.24,.18),('FC',.46,.46,.20,.16),('T',.44,.42,.20,.14)):chiazza(t,C[c],cx,cy,rx,ry,seed+int(cx*100)+C[c]*17)
    for c in('G','D','W','PG'):zocc(t,C[c],.72 if st!='m' else .55)
    for c in('F','F2','FC','FC2','B','X','T','P'):marca(t,C[c])
    corn(t,C['T'],st!='g')
    terra(t,C['G'],st);porta(t,C['D'],st,False);porta(t,C['W'],st,True)
    d={'g':dict(y0=.66,w=.86,h=1.22),'a':dict(y0=.62,w=.90,h=1.50),'c':dict(y0=.60,w=.92,h=1.75),'m':dict(y0=.66,w=.90,h=1.20)}[st]
    fin(t,C['F'],tipo,ante=an[0],**d);fin(t,C['F2'],tipo,ante=an[1],**d);fin(t,C['FC'],tipo,ante=an[0],chiuso=True,**d);fin(t,C['FC2'],tipo,ante=an[1],chiuso=True,**d)
    if st in'gm':
        for c in('FC','FC2'):
            o=zona(C[c])
            if st=='g':
                for q in(-1,1):patera(t,o[0]+1.3+q*.98,o[1]+2.2,.17)
    # porta-finestra del balcone
    e=dict(d);e['y0']=.2;e['h']=d['h']+.42;fin(t,C['B'],tipo,ante=None,dav=False,**e)
    # bifora con la colonna in mezzo
    i=C['X'];ox,oy=zona(i);x=ox+1.3;w=.84;q=.49;y0=oy+.60
    if st in'gm':
        ys=y0+1.25;top=ys+w/2*1.72;t.rect(x-1.12,y0-.04,x+1.12,top+.24,.05,'#e6e0d3',var=.07);dentelli(t,x-1.12,y0-.04,x+1.12,top+.24,.10)
        for s in(-1,1):t.put(t.mask(lambda c:ogiva(c,x+s*q,y0,ys,w+.26,1.04)),.13,PIE,round=.05)
        for s in(-1,1):vetro(t,t.mask(lambda c:trilobo(c,x+s*q,y0,ys,w-.02)),x+s*q-w/2,x+s*q+w/2,y0,top,h=-.36,tenda=.7*b.rand())
    else:
        ys=y0+1.45;top=ys+w/2;t.rect(x-1.10,y0-.04,x+1.10,top+.20,.05,'#e6e0d3',var=.07);t.rect(x-1.16,top+.18,x+1.16,top+.28,.17,PIE,round=.03)
        for s in(-1,1):t.put(t.mask(lambda c:tondo(c,x+s*q,y0,ys,w+.24)),.13,PIE,round=.05)
        for s in(-1,1):vetro(t,t.mask(lambda c:tondo(c,x+s*q,y0,ys,w)),x+s*q-w/2,x+s*q+w/2,y0,top,h=-.36,tenda=.7*b.rand());t.rect(x+s*q-.07,top-.02,x+s*q+.07,top+.18,.18,PIE,round=.03)
    colonna(t,x,y0,ys+.03,.085,h=.13,cap=.24)
    for s in(-1,1):colonna(t,x+s*.97,y0,ys+.03,.06,h=.10,cap=.2)
    t.rect(x-1.2,y0-.15,x+1.2,y0-.02,.17,PIE,round=.03)
    # ultimo piano, sotto il cornicione
    i=C['T'];ox,oy=zona(i)
    if st=='c':fin(t,i,'rett',y0=.72,w=.84,h=1.25,ante=an[0])
    elif st=='a':fin(t,i,'tondo',y0=.66,w=.78,h=1.05,ante=an[0])
    else:fin(t,i,'ogiva',y0=.66,w=.74,h=.86,ante=an[0] if st=='g' else None,k=.95)
    # sporco: colature sotto le sporgenze (riquadro per riquadro) e umido in basso solo al piano terra
    bl=cv2.GaussianBlur(t.H,(0,0),.05*PM);sh=np.zeros_like(t.H)
    for r in range(2):
        a=int((S-(SOT+(r+1)*SY))*PM);z=int((S-(SOT+r*SY))*PM);ac=np.zeros(N,np.float32)
        for y in range(max(8,a),z):ac=np.maximum(ac*.988,np.clip((bl[y-8]-bl[y])*7,0,1));sh[y]=ac
    d=np.clip(sh*(.25+1.3*np.clip((t.fine-.40)*4,0,1)),0,1)*.38;d*=(t.M!=2);t.A*=(1-d)[...,None];t.A+=hx('#4d4a40')*d[...,None]*.35
    gr=np.zeros((N,N),bool)
    for c in('G','D','W','PG'):
        x0,y0=zona(C[c]);gr|=((X>x0-.15)&(X<x0+BW+.15))[None,:]&((Y>y0-.15)&(Y<y0+FH+.14))[:,None]
    LYY=np.repeat(LY[:,None],N,1);u=np.clip((1.35-LYY+(t.n2-.5)*1.4)/1.4,0,1)*.42*gr;t.A=t.A*(1-u[...,None])+t.A*hx('#6e7058')*1.25*u[...,None]
    x0,y0=zona(C['W']);w=((X>x0-.15)&(X<x0+BW+.15))[None,:]&((Y>y0-.15)&(Y<y0+1.2))[:,None];al=np.clip((.34-LYY+(t.n1-.5)*.4)/.3,0,1)*w;t.A=t.A*(1-.85*al[...,None])+hx('#2c3a22')*.85*al[...,None]*(1+(t.n1-.5))[...,None]
    o=cielo(t);a=np.where(t.M==2,128,np.where(t.M==1,191,255)).astype(np.uint8);oo=np.where(t.M==2,.55+.45*o,o)[...,None];tint=np.array([1.,.985,.96],np.float32);c=np.clip(t.A*(oo**(1/(1+(1-tint)*2))),0,1);v=normali(t,1024)
    out=[]
    for i in range(12):
        x0,y0=zona(i);q=[]
        for im,n in((c,N),(a,N),(v,1024)):
            g=n/S;gx,gy=6/244*BW,6/329*FH;xa,xb=(x0-gx)*g,(x0+BW+gx)*g;ya,yb=(S-y0-FH-gy)*g,(S-y0+gy)*g;q.append((im,xa,xb,ya,yb))
        def tag(im,xa,xb,ya,yb,W,Hh,near=False):
            M=np.float32([[(xb-xa)/W,0,xa+(xb-xa)/W/2-.5],[0,(yb-ya)/Hh,ya+(yb-ya)/Hh/2-.5]]);return cv2.warpAffine(im,M,(W,Hh),flags=(cv2.INTER_NEAREST if near else cv2.INTER_AREA if im.dtype!=np.uint8 else cv2.INTER_LINEAR)|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE)
        col=cv2.GaussianBlur(q[0][0],(0,0),.45) if i==0 else colb;colb=col
        cc=(np.clip(tag(col,*q[0][1:],256,341),0,1)*255).astype(np.uint8);bb=cv2.GaussianBlur(cc,(0,0),.8);cc=cv2.addWeighted(cc,1.4,bb,-.4,0);out.append((np.dstack([cc,tag(q[1][0],*q[1][1:],256,341,True)]),tag(v,*q[2][1:],128,170)))
    return out,(c*255).astype(np.uint8)
STILI_C=[('vGotica',101,'g'),('vArchi',131,'a'),('vClassica',151,'c'),('vMattoni',171,'m')]
if __name__=='__main__':
    from PIL import Image
    out=sys.argv[1] if len(sys.argv)>1 else '.';A=np.zeros((2048,2048,4),np.uint8);A[...,3]=255;NM=np.zeros((1024,1024,3),np.uint8);NM[:]=(128,128,255);k=0
    for n,seed,st in STILI_C:
        cel,full=fai_stile(seed,st);cv2.imwrite(f'{out}/prova-{n}.jpg',cv2.cvtColor(full[int((S-SOT-2*SY)*PM):int((S-SOT)*PM)],cv2.COLOR_RGB2BGR))
        for c,v in cel:
            x,y=k%8,k//8;A[y*341:y*341+341,x*256:x*256+256]=c;NM[y*170:y*170+170,x*128:x*128+128]=((v*.5+.5)*255).astype(np.uint8);k+=1
        print(n)
    I=Image.fromarray(A,'RGBA');I.save(f'{out}/case.webp',quality=88,method=6,exact=True,alpha_quality=100);I.resize((1536,1536),Image.LANCZOS).save(f'{out}/case-s.webp',quality=86,method=6,exact=True,alpha_quality=100);Image.fromarray(NM).save(f'{out}/case-n.webp',quality=88,method=6)
