import json,re
def load(f):
    t=json.load(open(f))['result']; i=t.index('\n[{')+1; return json.JSONDecoder().raw_decode(t[i:])[0]
D='/tmp/claude-tool-results/73b0fa4e-b5d4-5429-bd06-3084bf608540/'
import glob
br=[x['r'] for x in load(glob.glob(D+'*013Swv*')[0])]
po=[x['r'] for x in load(glob.glob(D+'*0161un*')[0])]
import math
KX=111320*math.cos(math.radians(45.437));KY=111320
W={}
for r in br:
    for w in r['pack']['r']: W[w['id']]=w
def xy(g): return [((b-12.33)*KX,(a-45.437)*KY) for a,b in g]
FP=[w for w in W.values() if w['t'].get('man_made')=='bridge']
HW=[w for w in W.values() if 'highway' in w['t'] and w['t'].get('man_made')!='bridge']
