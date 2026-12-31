import sys,base64,json,threading,http.server,functools
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory='/home/claude'));threading.Thread(target=sv.serve_forever,daemon=True).start()
def apri(p):
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_page();g.on('pageerror',lambda e:print('ERR',str(e)[:500]));g.on('console',lambda m:print(m.text[:200]) if m.type=='error' else 0)
    g.goto(f'http://127.0.0.1:{sv.server_port}/lab/rt.html');g.wait_for_function('window.OK',timeout=90000);return b,g
def foto(g,casi,f,N=8): open(f,'wb').write(base64.b64decode(g.evaluate('([c,n])=>strip(c,n)',[casi,N]).split(',')[1]))
if __name__=='__main__':
  with sync_playwright() as p:
    b,g=apri(p);print(json.dumps(g.evaluate('INFO')))
    L=['m_walk_neutral','m_walk_neutral_02','m_walk_cool_01','m_walk_cool_02','m_walk_neutral_01']
    for n in L: print(n,g.evaluate('async n=>{const c=await retarget(n);CL[n]=c;return [c.d,c.s]}',n))
    foto(g,[dict(n='Walk_Loop')]+[dict(n=n) for n in L[:4]],'a.jpg');foto(g,[dict(n='Walk_Loop',g=20)]+[dict(n=n,g=20) for n in L[:4]],'b.jpg');b.close()
