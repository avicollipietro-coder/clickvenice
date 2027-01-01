from nomi import *
LEGNO={555838876,555835400,560267538,555707815,556516084,559549996,556544827,560303822,556119287,556123405,556123650,556124405,560269234,556536663,559359585,569491094,556287741,569474627,556458064,556451535,583681954,583694194,583696265,
 556544828,556516082,1232707308,1232707310,569488629,1232484227,556472420,556252339,585789564,585789699,585788820,585789566}
LEGNO|={r['id'] for r in R if r['n'] and 'Ospisio Da Ponte' in r['n']}|{583679247,583717658}   # Remiere/San Gerardo e Convertite: passerelle senza nome
from shapely.strtree import STRtree
from shapely.geometry import box
BB=list(B);TR=STRtree(BB);NO=[];MOD=[]
def libera(r,m,b,Le,W):   # i due capi devono avere un'uscita a piedi larga almeno 70 cm: se una casa li chiude si prova a stringere, accorciare o spostare di poco
    t=math.radians(b);u=(math.sin(t),math.cos(t));v=(u[1],-u[0]);q=box(m[0]-Le/2-9,m[1]-Le/2-9,m[0]+Le/2+9,m[1]+Le/2+9)
    case=unary_union([BB[i].buffer(.37,join_style=2) for i in TR.query(q)]) if len(TR.query(q)) else Polygon();terra=q.difference(AC).difference(case)
    def ok(a0,a1,W,o):
        R=lambda s0,s1,w:Polygon([(m[0]+u[0]*s+v[0]*(o+z*w),m[1]+u[1]*s+v[1]*(o+z*w)) for s,z in((s0,-1),(s1,-1),(s1,1),(s0,1))])
        piano=R(a0,a1,max(.05,W/2-.68)).difference(case);tot=unary_union([terra,piano.buffer(.01)]);c=R(-.3,.3,max(.05,W/2-.68)).difference(case)
        if c.is_empty: return 0
        C=[g for g in getattr(tot,'geoms',[tot]) if g.intersects(c)];F=unary_union(C)
        return (F.intersection(R(a1-.9,a1+5,3.5)).difference(piano).area>1.5)+(F.intersection(R(a0-5,a0+.9,3.5)).difference(piano).area>1.5)
    h=Le/2;base=ok(-h,h,W,0)
    if base==2: return m,b,Le,W
    best=None
    for c0 in(0,.3,.6,.8):
        for c1 in(0,.3,.6,.8):
            for w in(W,W*.85,W*.7,W*.55):
                if w<2.1 and w<W: continue
                for o in(0,.3,-.3,.6,-.6,1,-1,1.5,-1.5):
                    if abs(o)>(W-w)/2+.7: continue
                    if Le-c0-c1<4: continue
                    k=ok(-h+c0,h-c1,w,o);s=(k,-(c0+c1)-abs(o)-(W-w)*.5)
                    if k>base and (best is None or s>best[0]): best=(s,c0,c1,w,o)
    if not best: NO.append((r['n'],base,round(W,1)));return m,b,Le,W
    s,c0,c1,w,o=best;MOD.append((r['n'],base,s[0],c0,c1,round(W,1),round(w,1),o));d=(c0-c1)/2
    return (m[0]+u[0]*d+v[0]*o,m[1]+u[1]*d+v[1]*o),b,Le-c0-c1,w
VIA={199257611,556239027,556558558,555836229,555841273,569427400,1057613903,780023286,1232707316,583724426,583727060,1019261978,569475349,556019320,559343727}
VIA|={r['id'] for r in R if r['n']=='Ponte di Rialto'}
def riga(id,n,m,b,L,W,k,d): return [round(m[1]/KY+45.437,6),round(m[0]/KX+12.33,6),round(b%180,1),round(L,1),round(W,1),k,n or '',0 if d else 1]
# ponti che piegano sull'acqua: da un capo all'altro in linea dritta, coi capi presi dalla pianta (metri, come p.py): [capo, capo, larghezza]
USATI=[]
DRITTI=[((45.436494,12.338588),(667,-64),(676.3,-48.5),1.7),((45.435898,12.341864),(921.6,-125),(934.8,-122.2),1.8),((45.438273,12.32803),(-161.5,138.5),(-147.8,149.6),3),
 ((45.442153,12.337917),(616,566.5),(623.3,578.6),2),((45.438203,12.331798),(136.3,136.6),(148,128.8),2.4),((45.434762,12.330299),(10.5,-256),(31,-247.2),1.6)]
O=[]
for r in sorted(R,key=lambda r:r['id']):
    if r['id'] in VIA: continue
    b,W,m,Le=r['b'],r['W'],r['m'],r['L']
    k=2 if r['id'] in LEGNO else 1
    if r['id']==556351904:
        for A,B in (((835.9,-75.2),(840.4,-64.9)),((842.4,-66.3),(843.9,-54.4))):
            O.append((r['id'],riga(0,r['n'],((A[0]+B[0])/2,(A[1]+B[1])/2),math.degrees(math.atan2(B[0]-A[0],B[1]-A[1])),math.dist(A,B),3.4,1,1)))
        continue
    if r['id']==556367730 or (r['n'] or '')=='Ponte San Pantalon': W=5
    W=max(W,2.1 if k==1 else 1.6)
    if r['dentro']: m,b,Le,W=libera(r,m,b,max(4,Le),W)
    for c,A,B_,w in DRITTI:
        C_=xy([c])[0]
        if math.dist(C_,r['m'])<3.2: m=((A[0]+B_[0])/2,(A[1]+B_[1])/2);b=math.degrees(math.atan2(B_[0]-A[0],B_[1]-A[1]));Le=math.dist(A,B_);W=w;USATI.append(r['n'])
    if Le>32: print('lungo',r['id'],r['n'],Le)
    O.append((r['id'],riga(0,r['n'],m,b,max(4,Le),W,k,r['dentro'])))
O.append((0,riga(0,'',(35.8,-251.9),math.degrees(math.atan2(5,-10.5)),11.4,2.1,1,1)))   # quello accanto al Prestin, unito nella stessa pianta
print('dritti',USATI)
ids=sorted(x for x,_ in O)
from collections import Counter
print(len(O),Counter(x[1][5] for x in O),'da misurare',sum(x[1][7] for x in O))
for i in LEGNO-{x for x,_ in O}: print('manca',i)
print(len(MOD),'ritoccati',MOD);print(len(NO),'restano',NO)
0 and print([ (x[0],x[1]) for x in O if x[1][5]==2])
T=',\n'.join('    '+', '.join(json.dumps(x[1],ensure_ascii=False,separators=(',',':')) for x in O[i:i+4]) for i in range(0,len(O),4))
open('/home/claude/clickvenice/ponti-veri.js','w').write('''/* Ponti dei canali, uno per uno (richiesta di Pietro del 01/01/2027: prima erano sfasati e tutti larghi 3 m). Posizione, direzione e larghezza dalle piante
   man_made=bridge di OpenStreetMap (© OpenStreetMap contributors, ODbL); lunghezza = acqua sotto il ponte + 1,8 m. Tipo dall'elenco di Pietro dei ponti per materiale:
   2 = legno (anche «legno e metallo»), 1 = mattoni (anche ferro, misti e senza nome). Mai la ringhiera di ferro. Fatto da `strumenti/ponti/` (scrivi.py): non a mano.
   Riga: [lat, lng, rotta, lunghezza, larghezza, tipo, nome, 1 = lunghezza stimata (Murano e Burano: il gioco la misura sulle tessere)].
   I ponti grandi stanno in ponti-grandi.js; Rialto, Accademia, Scalzi, Costituzione e quelli delle zone 3D sono a parte. */
window.PTV = (() => {
  const L = [
'''+T+'''
  ].map(r => ({ lat: r[0], lng: r[1], b: r[2], L: r[3], W: r[4], k: r[5], n: r[6], st: r[7] }));
  // dove l'elenco è completo: qui le linee «bridge» della mappa non si guardano più
  const Z = [[12.300, 45.4215, 12.3665, 45.4500], [12.3400, 45.4490, 12.3640, 45.4640], [12.4050, 45.4760, 12.4260, 45.5020]];
  return { L, dentro: (lat, lng) => Z.some(z => lng > z[0] && lng < z[2] && lat > z[1] && lat < z[3]) }; })();
''')
