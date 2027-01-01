import sys;sys.path.insert(0,'/home/claude/lab/pt')
from tab import *
import unicodedata,difflib
U='/mnt/user-data/uploads/67b18a81-Ponti_Venezia_per_categoria.txt'
L=[];cat=None
for r in open(U,encoding='utf8'):
    m=re.match(r'=== (.+?) \(',r)
    if m: cat=m[1];continue
    m=re.match(r'\d+\. (.+)',r.strip())
    if m and cat:
        q=m[1].split(' - ');L.append(dict(n=q[0],mat=q[1],rio=q[2],s=q[3] if len(q)>3 else '',cat=cat))
def nz(s):
    s=unicodedata.normalize('NFD',s.replace('’',"'")).encode('ascii','ignore').decode().lower()
    s=re.sub(r"(san|santa|santi|sant)(?=[A-Z])",r"\1 ",s)
    s=re.sub(r"\b(san|ss)(tom|zan|sev|bar|mois|pol|sti|trov|can|vio|lor|giov|mar)",r"san \2",s);s=s.replace('santafosca','santa fosca').replace('leturchette','le turchette')
    s=re.sub(r"\([^)]*\)","",s)
    s=re.sub(r"[^a-z ]"," ",s);s=re.sub(r"\b(ponte|ponti|de|del|della|dei|delle|dell|degli|di|da|la|le|lo|l|i|gli|il|ai|a|al|o|e|detto|ca|d)\b"," ",s)
    s=s.replace('sant ','san ').replace('santa ','san ').replace('santo ','san ')
    return re.sub(r'(.)\1',r'\1',' '.join(s.split()))
def alt(s): return [nz(x) for x in re.split(r' o | \bdetto\b | - ',s)]+[nz(s)]
def sim(a,b): return max(difflib.SequenceMatcher(None,x,y).ratio() if x and y else 0 for x in alt(a) for y in alt(b))
