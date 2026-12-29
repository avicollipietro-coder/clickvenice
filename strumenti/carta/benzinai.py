"""gtvenice/benzinai.json: distributori della laguna, Mestre e Jesolo. L'elenco del Ministero (MIN) e' stato messo a mano da `fuel_cache`; `d` = risposta di Overpass (amenity=fuel, waterway=fuel, seamark fuel; riquadro 45.17,12.12,45.60,12.78) salvata da Supabase con net.http_get. Se si rilancia alzare benzinai.json?v= in gtvenice.js e in GTV_ASSETS."""
import json,re,math,glob
d='/tmp/claude-tool-results/c6f3c7b2-b03f-5f58-9dc3-d5f8435777e6/toolu_01RHrViX1R9Qko83CP17rVNb-10e3b7f1.txt'
r=json.load(open(d))['result'];s=r[r.index('string_agg'):];s=s[s.index(':')+2:s.index('"}]')].replace('\\\\n','\n').replace('\\n','\n')
D=lambda a,b:math.hypot((a[0]-b[0])*111320,(a[1]-b[1])*78100)
MIN="""6476|Q8 Chioggia|45.194312|12.282080|0
9405|Q8 Borgo San Giovanni|45.204427|12.276368|0
16235|Distributore Laguna Nord, Burano|45.486937|12.416269|1
16297|Esso Sottomarina|45.197055|12.286796|0
16725|Vulcano, Fondamente Nove|45.445038|12.336954|1
18950|Coil Sottomarina|45.197220|12.289095|0
21531|Eni Lido|45.400434|12.360578|0
26158|Sia Fuel Cavallino|45.465301|12.515964|0
26981|Fra.Ro.Ma., Fusina|45.418344|12.257880|1
28688|Vignotto, Sant'Erasmo|45.458743|12.408437|1
31659|Eni Piazzale Roma|45.441442|12.315644|0
34955|Veneziana Bunkeraggi, Marittima|45.432005|12.309075|1
37364|Eni Chioggia|45.207253|12.275673|0
37740|Sacca San Girolamo|45.447789|12.320552|1
43894|Eni Cavallino|45.456654|12.474131|0
46322|Esso Chioggia|45.210748|12.290795|0
46695|Eni Sottomarina|45.197388|12.292291|0
48571|Enercoop Chioggia|45.191114|12.277697|0
49937|Lido Energia, Santa Maria Elisabetta|45.418170|12.369903|1
49938|Lido Energia, San Nicolò|45.419923|12.375305|1
52505|Eni Pellestrina|45.263726|12.300744|0
53799|Oil Italia Cavallino|45.469235|12.534918|0
55458|Cantiere San Pietro di Castello|45.435479|12.359588|1
55483|Gasparini, Serenella|45.457725|12.345325|1
55484|Gasparini, Fondamenta Serenella|45.451474|12.348060|1
57631|Q8 Cavallino|45.445481|12.477722|0
59810|Laguna Carburanti, Chioggia|45.216488|12.294207|1
59959|Gianni Petroli, Chioggia|45.222945|12.277905|1
60582|Vega Chioggia|45.200696|12.285876|0"""
L=[]
for x in MIN.split('\n'):
    i,n,a,b,w=x.split('|');L.append([round(float(a),5),round(float(b),5),n,int(w),int(i)])
NOMI={(45.45380,12.43345):'Distributore del Cavallino',(45.51912,12.38432):'Distributore Portegrandi',(45.48379,12.58241):"Distributore nautico Jesolo",(45.43384,12.31087):'Ca.Na.Ve., Marittima',(45.26370,12.30048):'Marine Fuel, Pellestrina',(45.22277,12.27779):'Distributore nautico Chioggia',(45.22032,12.27627):'Distributore nautico Chioggia',(45.34801,12.31621):'Distributore Alberoni'}
for x in s.split('\n'):
    a,b,n,w,c=x.split('|');a,b=float(a),float(b)
    if not(b>12.195 and a<45.545 and a>45.18):continue
    # terraferma a ovest: solo da Mestre in qua
    vic=[q for q in L if D(q,(a,b))<(110 if q[4] else 45)]
    if vic:continue
    if n=='Total Erg' and a>45.487:continue
    n=n.replace('Carbutanti','Carburanti')
    k=[v for g,v in NOMI.items() if D(g,(a,b))<15]
    n=k[0] if k else (n if n!='-' else 'Distributore')
    L.append([round(a,5),round(b,5),n,1 if w else 0,0])
json.dump({'fonte':'© OpenStreetMap contributors (ODbL); Ministero delle Imprese (MIMIT)','b':L},open('/home/claude/clickvenice/gtvenice/benzinai.json','w'),ensure_ascii=False,separators=(',',':'))
print(len(L),sum(q[3] for q in L));print([q for q in L if q[3]])
