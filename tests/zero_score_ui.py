"""Zero Score, κοντέρ και τέλος προπόνησης με ψεύτικα δεδομένα. Τρέξε: python3 tests/zero_score_ui.py [φάκελος για screenshots]"""
import functools,http.server,os,sys,threading
from playwright.sync_api import sync_playwright
from consent_step import accept
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));OUT=sys.argv[1] if len(sys.argv)>1 else None
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=ROOT));threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{srv.server_port}/'
FAKE='''(()=>{const q=()=>{const p={then:r=>r({data:[],error:null})};return new Proxy(p,{get:(o,k)=>k==='then'?o.then:()=>q()})};
window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:{access_token:'t',user:{id:'u1',user_metadata:{username:'Test'}}}}}),signOut:async()=>{}},from:q,channel:()=>({on(){return this},subscribe(){return this}}),removeChannel(){},rpc:async()=>({data:null,error:null})})}})()'''
# Πέμπτη 7/1/2027. Πρόγραμμα Δευ, Τετ, Πέμ, Παρ με μία άσκηση. Την προηγούμενη βδομάδα: 100×10
SETUP='''()=>{const J=window.__jf,x={n:'Barbell Bench Press',sets:2,reps:'8–12',rest:90},d={};for(let w=0;w<7;w++)d[w]=[1,3,4,5].includes(w)?{t:'Test',ex:[x]}:{t:'OFF',off:true,ex:[]};
J.saveProgram({name:'T',rules:'',days:d});window.S=(kg,done=true)=>({day:'Test',done,ex:{'Barbell Bench Press':[{kg,reps:10,done},{kg,reps:10,done}]}});}'''
with sync_playwright() as p:
    b=p.chromium.launch()
    def page(**kw):
        c=b.new_context(viewport={'width':390,'height':844},service_workers='block',timezone_id='Europe/Athens',**kw);g=c.new_page();g.errs=[];g.on('pageerror',lambda e:g.errs.append(str(e)))
        g.clock.install(time='2027-01-07T18:00:00+02:00')
        g.add_init_script('for(const k of ["zusage","jf_intro_seen","jf_install_ok","jf_tour_done","jf_mnu"])localStorage.setItem(k,"1");localStorage.setItem("zprefNews","2027-01-02")')
        g.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
        g.route('**/supabase.js',lambda r:r.fulfill(content_type='text/javascript',body=FAKE))
        g.goto(URL);accept(g);g.wait_for_function('window.__jf&&!/Σύνδεση/.test(document.querySelector("#sync").textContent)');g.evaluate(SETUP);return g
    def shot(g,n):
        if OUT:g.evaluate('document.getAnimations().forEach(a=>{try{a.finish()}catch(e){}})');g.screenshot(path=f'{OUT}/{n}.png')
    g=page();sc=lambda s:g.evaluate('o=>{__jf.setSess(Object.fromEntries(Object.entries(o).map(([k,v])=>[k,S(v)])));return __jf.zScore()}',s)
    L={'2026-12-30':100}
    r=sc({});assert (r['s'],r['pl'])==(0,4),r
    r=sc({**L,'2027-01-04':100});assert (r['c'],r['p'],r['s'])==(25,70,43),r
    r=sc({**L,'2027-01-04':110});assert r['p']==100,r
    r=sc({**L,'2027-01-04':85});assert r['p']==0,r
    r=sc({'2027-01-04':100});assert r['p']==70,r
    r=sc({**L,'2027-01-04':110,'2027-01-05':110,'2027-01-06':110,'2027-01-07':110,'2027-01-02':90});assert (r['c'],r['s'])==(100,100),r
    # ολόκληρη ροή: δύο έτοιμες, τελειώνω και τη σημερινή
    g.evaluate("()=>{const o={'2026-12-30':S(100),'2027-01-04':S(100),'2027-01-06':S(100),'2027-01-07':S(100,false)};__jf.setSess(o);__jf.go('gym');__jf.saveProfile({av:'titan'})}")
    old=g.evaluate('__jf.zScore().s')
    g.clock.run_for(1500);g.evaluate("document.querySelectorAll('[data-avclose]').forEach(x=>x.click())")
    for j in (0,1):
        g.evaluate("document.querySelectorAll('.lvM').forEach(x=>x.remove())")
        assert g.locator('.finB').count()==0
        g.click(f'[data-tick="0"][data-j="{j}"]')
    assert g.locator('.finB').count()==1;assert g.get_attribute('.finO','aria-label')==f'{old} στα 100'
    g.clock.run_for(500);shot(g,'1-finish-load');g.clock.run_for(2500);new=g.evaluate('__jf.zScore().s');assert new>old;assert g.get_attribute('.finO','aria-label')==f'{new} στα 100';g.evaluate('new Promise(r=>requestAnimationFrame(r))');shot(g,'2-finish-ok')
    g.click('[data-finok]');assert g.locator('.finB').count()==0
    g.evaluate("document.querySelectorAll('.lvM').forEach(x=>x.remove());__jf.go('stat')");g.clock.run_for(3000);assert g.get_attribute('#zsN','aria-label')==f'{new} στα 100'
    assert g.evaluate('document.documentElement.scrollWidth')==390;shot(g,'3-score')
    g.set_viewport_size({'width':390,'height':760});assert g.locator('#zsN .odW').count()==3;assert g.evaluate("(()=>{const a=document.querySelector('#zsPb').getBoundingClientRect(),b=document.querySelector('#zsPb').parentNode.getBoundingClientRect();return a.top<b.top+4&&a.width>b.width*.6})()")
    g.click('#zsC summary');shot(g,'4-how');assert not g.errs,g.errs
    g=page(reduced_motion='reduce');g.evaluate("()=>{__jf.setSess({'2027-01-04':S(100)});__jf.finishShow(0)}");assert g.get_attribute('.finO','aria-label')=='43 στα 100';g.keyboard.press('Escape');assert g.locator('.finB').count()==0;assert not g.errs,g.errs
print('OK')
