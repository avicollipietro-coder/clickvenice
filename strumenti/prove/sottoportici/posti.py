import re,json,math
t=open('/home/claude/clickvenice/sottoportici.js').read();i=t.index('D: [[[')+3;D=json.JSONDecoder().raw_decode(t[i:])[0]
K=111320*math.cos(math.radians(45.437));C=[]
for P,c in D:
    d=P[0];x=sum(d[0::2][:1])/20;y=d[1]/20;la=45.437+y/111320;lo=12.335+x/K
    if not any(math.hypot((la-a)*111320,(lo-b)*78100)<70 for a,b in C):C.append((la,lo))
json.dump(C,open('sot/posti.json','w'));print(len(D),len(C))
