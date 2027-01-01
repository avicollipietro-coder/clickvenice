import re,time,json
exec(open('/home/claude/lab/vm.py').read().replace("g.goto(U+'/index.html'+q);g.wait_for_timeout(9000);return b,g","return b,x,U"))
WS="""(()=>{const bc=new BroadcastChannel('fintows');class W{constructor(){this.readyState=0;this.bufferedAmount=0;this.T=new Set();setTimeout(()=>{this.readyState=1;this.onopen&&this.onopen({})},50);this.h=e=>{const m=e.data;if(this.T.has(m.topic)&&this.onmessage)this.onmessage({data:JSON.stringify(m)})};bc.addEventListener('message',this.h)}
send(t){const m=JSON.parse(t);const ok=()=>setTimeout(()=>this.onmessage&&this.onmessage({data:JSON.stringify({topic:m.topic,event:'phx_reply',ref:m.ref,payload:{status:'ok',response:{}}})}),20);if(m.event==='phx_join'){this.T.add(m.topic);ok()}else if(m.event==='phx_leave')this.T.delete(m.topic);else if(m.event==='broadcast'){window._tx=(window._tx||0)+1;bc.postMessage({topic:m.topic,event:'broadcast',payload:m.payload})}else ok()}
close(){this.readyState=3;bc.removeEventListener('message',this.h)}}W.OPEN=1;W.CONNECTING=0;W.CLOSING=2;W.CLOSED=3;window.WebSocket=W;
window.finto=(cod,d)=>bc.postMessage({topic:'realtime:gtvam-'+cod,event:'broadcast',payload:{type:'broadcast',event:'l',payload:d}})})()"""
ON={};INV=[]
def rpc(rt):
    b=json.loads(rt.request.post_data or '{}');i=b['p_id'];ON[i]=[b.get('p_nome') or '',b['p_st']];r={'tot':len(ON)-1}
    if b.get('p_lista'): r['l']=[[k,v[0],False,v[1],False] for k,v in ON.items() if k!=i]
    if b.get('p_invita'): INV.append(dict(id=len(INV)+1,da=i,a=b['p_invita'],s=b['p_stanza'],st=0));r['esito']='ok'
    if b.get('p_risp'):
        v=INV[b['p_risp']-1];v['st']=1 if b['p_si'] else 2;r['esito']='entra' if b['p_si'] else 'ok'
        if b['p_si']: r['stanza']=v['s'];r['da']=v['da']
    r['inv']=[[v['id'],v['da'],ON[v['da']][0]] for v in INV if v['a']==i and v['st']==0];r['ri']=[[v['id'],v['a'],ON[v['a']][0],v['st'],v['s']] for v in INV if v['da']==i and v['st']]
    rt.fulfill(json=r,headers={'access-control-allow-origin':'*'})
HH={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}
def amici(rt): return rt.fulfill(status=200,headers=HH) if rt.request.method=='OPTIONS' else rpc(rt)
def pagina(x,U,q,nm):
    g=x.new_page();g.on('pageerror',lambda e:print(nm,'ERR',str(e)[:300]) if 'fetch' not in str(e) else 0)
    g.add_init_script(WS+f";if(!sessionStorage.cv_amici)localStorage.setItem('ln_du_nome','\"{nm}\"')")
    g.goto(U+'/gtvenice.html'+q);g.wait_for_timeout(2000);return g
