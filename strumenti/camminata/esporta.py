"""Adatta una camminata di Microsoft Rocketbox allo scheletro del marinaio e la mette in gtvenice/animazioni.json al posto di Walk_Loop."""
from run import *
F='/home/claude/clickvenice/gtvenice/animazioni.json'
with sync_playwright() as p:
    b,g=apri(p); c=g.evaluate('retarget("m_walk_neutral",{gira:6})'); b.close()
j=json.load(open(F)); i=next(i for i,x in enumerate(j['clips']) if x['n']=='Walk_Loop'); c.pop('N'); c['n']='Walk_Loop'; j['clips'][i]=c
j['src']='Quaternius Universal Animation Library (CC0); Walk_Loop: Microsoft Rocketbox m_walk_neutral (MIT)'
json.dump(j,open(F,'w'),separators=(',',':'),ensure_ascii=False); print(c['d'],c['s'],len(c['t']))
