"""Rifà gli orari dei battelli ACTV (chiave actv_gtfs di dati/orari-battelli.json) dai file del GTFS ACTV (actv_nav.zip già aperto).
Uso: python3 -I strumenti/orari/gtfs.py <cartella con i .txt> <cartella del sito>. Poi alzare ?v= in FILE di orari.js."""
import csv,json,sys,os,time
I,S=sys.argv[1],sys.argv[2]; T=lambda n:csv.DictReader(open(os.path.join(I,n+'.txt'),encoding='utf-8-sig',newline=''))
pul=lambda s:' '.join(s.replace('"','').split())
m=lambda h:(lambda a:int(a[0])*60+int(a[1]))(h.split(':'))
stops=[[r['stop_id'],pul(r['stop_name']),float(r['stop_lat']),float(r['stop_lon'])] for r in T('stops')]; si={s[0]:i for i,s in enumerate(stops)}
routes=[[r['route_id'],r['route_short_name'],r['route_color']] for r in T('routes')]; ri={r[0]:i for i,r in enumerate(routes)}
G=['monday','tuesday','wednesday','thursday','friday','saturday','sunday']; sv={}
nuovo=lambda:{'a':'','g':[0]*7,'da':'','piu':[],'meno':[]}
for r in T('calendar'): x=sv.setdefault(r['service_id'],nuovo()); x['g']=[int(r[g]) for g in G]; x['da']=r['start_date']; x['a']=r['end_date']
for r in T('calendar_dates'): sv.setdefault(r['service_id'],nuovo())['piu' if r['exception_type']=='1' else 'meno'].append(r['date'])
st={}
for r in T('stop_times'): st.setdefault(r['trip_id'],[]).append((int(r['stop_sequence']),si[r['stop_id']],m(r['arrival_time']),m(r['departure_time'])))
oggi=time.strftime('%Y%m%d'); via={k for k,x in sv.items() if max([x['a'] if any(x['g']) else '']+x['piu'])<oggi}   # servizi già finiti
heads=[];hi={};trips=[];num=set()
for r in T('trips'):
    f=sorted(st.get(r['trip_id'],[]))
    if len(f)<2 or r['service_id'] in via: continue
    h=pul(r['trip_headsign']); hi.setdefault(h,len(hi)); heads=list(hi)
    n='_'.join(r['trip_id'].split('_')[-2:]); assert n not in num; num.add(n)   # numero della corsa, lo stesso del GPS
    trips.append([ri[r['route_id']],r['service_id'],hi[h],[x for q in f for x in q[1:]],n])
p=os.path.join(S,'dati/orari-battelli.json'); d=json.load(open(p)); v=d['actv_gtfs']
[sv.pop(k) for k in via]
print('fermate nuove',[s for s in stops if s[0] not in {x[0] for x in v['stops']}]); print('linee',set(r[1] for r in routes)^set(r[1] for r in v['routes'])); print('direzioni nuove',[h for h in heads if h not in v['heads']])
print('corse',len(v['trips']),'->',len(trips),'servizi',len(sv))
d['actv_gtfs']={'t':int(time.time()*1000),'size':len(trips),'fonte':v['fonte'],'heads':heads,'stops':stops,'trips':trips,'routes':routes,'services':sv}
json.dump(d,open(p,'w'),ensure_ascii=False,separators=(',',':'))
