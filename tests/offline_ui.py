"""Χωρίς σήμα, άδειες και εξαγωγή, με ψεύτικο server. Τρέξε: python3 tests/offline_ui.py [φάκελος για screenshots]"""
import functools,http.server,io,json,os,sys,threading,zipfile
from playwright.sync_api import sync_playwright
from consent_step import accept
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));OUT=sys.argv[1] if len(sys.argv)>1 else None
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=ROOT));threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{srv.server_port}/'
# Ο «server» ζει στο localStorage, ώστε να επιζεί σε ανανέωση. Χωρίς δίκτυο απαντά όπως το αληθινό supabase-js
FAKE='''(()=>{const L=k=>JSON.parse(localStorage.getItem(k)||'null');const DB=()=>L('srv')||{},W=d=>localStorage.setItem('srv',JSON.stringify(d));
const S={access_token:'t',user:{id:'u1',user_metadata:{username:'Test'}}};if(!localStorage.getItem('out'))localStorage.setItem('sb-epvpsqebeyvibfqgrrnc-auth-token',JSON.stringify(S));
const down=()=>!navigator.onLine||window.__down;const NET={data:null,error:{name:'x',message:'TypeError: Failed to fetch',code:''}};
const from=t=>{let op='sel',eq={},row,one=false,orr=false;const run=()=>{if(down())return NET;if(t!=='docs')return{data:one?null:[],error:null};const d=DB();
 if(op==='up'){if(window.__deny&&row.path.includes(window.__deny))return{data:null,error:{message:'denied',code:'42501'}};d[row.path]=JSON.parse(JSON.stringify(row));W(d);return{data:null,error:null}}
 let r=Object.values(d).filter(x=>(!eq.path||x.path===eq.path)&&(!eq.coll||x.path.replace(/\\/[^/]+$/,'')===eq.coll));if(op==='del'){r.forEach(x=>delete d[x.path]);W(d);return{data:null,error:null}}return{data:one?r[0]||null:r,error:null}};
 const p={select:()=>p,eq:(k,v)=>(eq[k]=v,p),or:()=>p,order:()=>p,range:()=>p,upsert:r=>(op='up',row=r,p),delete:()=>(op='del',p),maybeSingle:()=>(one=true,p),then:(a,b)=>Promise.resolve(run()).then(a,b)};return p};
const PH=()=>L('ph')||[];
window.supabase={createClient:()=>({auth:{getSession:async()=>down()?{data:{session:null},error:{name:'AuthRetryableFetchError',message:'Failed to fetch'}}:{data:{session:localStorage.getItem('out')?null:S},error:null},signOut:async()=>{localStorage.setItem('out','1')}},from,channel:()=>({on(){return this},subscribe(){return this}}),removeChannel(){},rpc:async()=>({data:null,error:null}),
 storage:{from:()=>({list:async()=>({data:PH().map(name=>({name})),error:null}),remove:async a=>{localStorage.setItem('ph','[]');return{data:a,error:null}},download:async()=>({data:new Blob(['PHOTO']),error:null})})}})}})()'''
srvdoc=lambda g,p:g.evaluate('p=>{const d=JSON.parse(localStorage.getItem("srv")||"{}")[p];return d?d.data:null}',p)
def until(g,js,a=None):g.wait_for_function(js,arg=a,timeout=25000)
READY='window.__jf&&!/Σύνδεση/.test(document.querySelector("#sync").textContent)'
def shot(g,n):
    if OUT:g.wait_for_timeout(500);g.screenshot(path=f'{OUT}/{n}.png')
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',args=['--no-sandbox'])
    def ctx():
        c=b.new_context(viewport={'width':390,'height':844},timezone_id='Europe/Athens',accept_downloads=True)
        c.add_init_script('for(const k of ["zusage","jf_intro_seen","jf_install_ok","jf_tour_done","jf_mnu"])localStorage.setItem(k,"1");localStorage.setItem("zprefNews","2027-01-02")')
        def rt(r):
            u=r.request.url
            if 'supabase-js' in u:return r.fulfill(content_type='text/javascript',headers={'access-control-allow-origin':'*'},body=FAKE)
            if '/auth/v1/health' in u:return r.fulfill(headers={'access-control-allow-origin':'*'},body='{}')
            if u.startswith(URL):return r.continue_()
            r.abort()
        c.route('**/*',rt);g=c.new_page();g.errs=[];g.on('pageerror',lambda e:g.errs.append(str(e)));return c,g
    D='u/u1/'
    # 1. πρώτη φορά: τίποτα προεπιλεγμένο, η ηλικία είναι υποχρεωτική, η εφαρμογή δεν ξεκινά πριν απαντήσω
    c,g=ctx();g.goto(URL);g.wait_for_selector('.zCn');assert g.locator('.zCn input:checked').count()==0;shot(g,'1-adeies')
    g.click('.zCn .go');g.wait_for_selector('text=πρέπει να είσαι 16');assert not g.evaluate('!!window.__jf')
    g.click('[data-i]');g.wait_for_selector('text=Δεδομένα υγείας, μόνο με την άδειά σου');shot(g,'2-ti-kratame');g.click('.zCn [data-x]')
    accept(g);until(g,READY);con=srvdoc(g,D+'meta/consent');assert con['health'] and con['ai'] and con['v']==1,con
    print('1 ok')
    # 2. χωρίς σήμα: ανοίγει από την αρχή, γράφω, φαίνεται στην ανανέωση, ανεβαίνει μόνο του
    g.evaluate('''async()=>{const d=await claude.use('db');await d.doc('u/u1/sessions/2026-12-30').set({day:'Στήθος',done:true,ex:{'Bench Press':[{kg:82.5,reps:8,done:true},{kg:82.5,reps:7,done:false}],'=HYPERLINK("x")':[{kg:1,reps:1,done:true}]}});await d.doc('u/u1/body/2026-12-30').set({weight:92.4,waist:90});await d.collection('u/u1/sessions').get()}''')
    g.evaluate('async()=>{const c=await caches.open("zf-shell-1");for(let i=0;i<60&&!await c.match("/");i++)await new Promise(r=>setTimeout(r,250));if(!await c.match("/"))throw new Error("δεν ζεστάθηκε")}')
    c.set_offline(True);g.reload();until(g,READY);g.wait_for_selector('#zNet');shot(g,'3-xoris-sima')
    assert g.evaluate("claude.use('db').then(d=>d.doc('u/u1/body/2026-12-30').get()).then(s=>s.data().weight)")==92.4
    bad=g.evaluate("claude.use('db').then(d=>d.doc('u/u1/meta/agnosto').get()).then(()=>'ψέμα',()=>'άγνωστο')");assert bad=='άγνωστο',bad
    g.evaluate('''async()=>{const d=await claude.use('db'),x=d.doc('u/u1/sessions/2026-12-30');await x.update({note:'από το υπόγειο'});await d.doc('u/u1/sessions/2026-12-31').set({day:'Πόδια',ex:{}})}''')
    g.wait_for_selector('text=2 αλλαγές κρατιούνται');assert srvdoc(g,D+'sessions/2026-12-31') is None
    g.reload();until(g,READY);assert g.evaluate("claude.use('db').then(d=>d.collection('u/u1/sessions').get()).then(s=>s.docs.map(x=>x.id).sort())")==['2026-12-30','2026-12-31']
    # στο μεταξύ μια άλλη συσκευή άλλαξε την ίδια προπόνηση
    g.evaluate('()=>{const s=JSON.parse(localStorage.srv);const r=s["u/u1/sessions/2026-12-30"];r.data.cardio=20;r.updated_at="2027-01-01T00:00:00.123456+00:00";localStorage.srv=JSON.stringify(s)}')
    c.set_offline(False);until(g,'()=>!document.getElementById("zNet")')
    r=srvdoc(g,D+'sessions/2026-12-30');assert r['cardio']==20 and r['note']=='από το υπόγειο',r;assert srvdoc(g,D+'sessions/2026-12-31')['day']=='Πόδια'
    print('2 ok')
    # 3. ο server λέει όχι: η αλλαγή δεν χάνεται σιωπηλά
    g.evaluate('window.__down=true');g.evaluate("claude.use('db').then(d=>d.doc('u/u1/sessions/2026-12-29').set({day:'Χ',ex:{}}))")
    g.evaluate('()=>{window.__deny="2026-12-29";window.__down=false}');g.click('#zNet');g.wait_for_selector('text=Δεν ανέβηκε 1 αλλαγή')
    g.evaluate('window.__deny=null');g.click('#zNet');until(g,'()=>!document.getElementById("zNet")');assert srvdoc(g,D+'sessions/2026-12-29')
    print('3 ok')
    # 4. εξαγωγή
    g.evaluate('localStorage.setItem("ph",JSON.stringify(["a.jpg"]))');g.evaluate('__zeroSettings()');g.locator('#zsPriv').scroll_into_view_if_needed();shot(g,'4-rythmiseis')
    with g.expect_download() as dl:g.click('#zsExp')
    z=zipfile.ZipFile(dl.value.path());assert z.testzip() is None;assert set(z.namelist())=={'proponiseis.csv','zygiseis.csv','ola-ta-dedomena.json','fotografies/a.jpg'},z.namelist()
    w=z.read('proponiseis.csv').decode('utf-8-sig');assert '2026-12-30;Στήθος;Bench Press;1;82,5;8;ναι' in w,w;assert "\"'=HYPERLINK(" in w,w
    assert any(d['path']==D+'body/2026-12-30' for d in json.loads(z.read('ola-ta-dedomena.json'))['eggrafa']);assert z.read('fotografies/a.jpg')==b'PHOTO'
    print('4 ok')
    # μήνυμα στον διαχειριστή
    g.click('#zsPriv');g.click('.zCn [data-m]');g.fill('.zCn [name=t]','Σβήσε μου <b>κάτι</b>');g.fill('.zCn [name=c]','@test');g.locator('.zCn form .go').scroll_into_view_if_needed();shot(g,'8-minyma');g.click('.zCn form .go');g.wait_for_selector('text=Το μήνυμα στάλθηκε');g.click('.zCn [data-x]')
    m=srvdoc(g,'fb/u1')['msgs'];assert len(m)==1 and m[0]['c']=='@test' and m[0]['n']=='Test',m
    # 5. ανάκληση: σβήνει τα δεδομένα υγείας, αφήνει τις προπονήσεις
    g.evaluate("claude.use('db').then(d=>d.doc('u/u1/meta/profile').set({goal:'m',inj:{k:'μέση'}}))")
    g.click('#zsCon');g.wait_for_selector('.zCn');shot(g,'5-allagi');g.uncheck('[data-c=health]');g.uncheck('[data-c=ai]')
    g.once('dialog',lambda d:d.dismiss());g.click('.zCn .go');g.wait_for_timeout(500);assert srvdoc(g,D+'body/2026-12-30'),'σβήστηκε χωρίς ναι'
    g.once('dialog',lambda d:d.accept());g.click('.zCn .go');until(g,'()=>JSON.parse(localStorage.srv)["u/u1/meta/consent"].data.health===false');g.wait_for_timeout(1500);until(g,READY)
    assert srvdoc(g,D+'body/2026-12-30') is None and srvdoc(g,D+'sessions/2026-12-30');pr=srvdoc(g,D+'meta/profile');assert pr['goal']=='m' and 'inj' not in pr,pr;assert g.evaluate('localStorage.ph')=='[]'
    # χωρίς άδεια: ρωτάει ξανά, και με «Άκυρο» δεν γράφεται ούτε φεύγει τίποτα
    for js in ("claude.use('db').then(d=>d.doc('u/u1/food/2026-12-31').set({items:[]}))","claude.use('sample').then(s=>s([{role:'user',content:'γεια'}]))"):
        g.evaluate("()=>{window.R=null;"+js+".then(()=>window.R='πέρασε',e=>window.R=e.code)}");g.wait_for_timeout(400)
        if g.locator('.zCn').count():g.click('.zCn [data-x]')
        until(g,'window.R');assert g.evaluate('window.R')=='consent',g.evaluate('window.R')
    assert srvdoc(g,D+'food/2026-12-31') is None
    assert not g.errs,g.errs;print('5 ok')
    # 6. αποσύνδεση: δεν μένει τίποτα στη συσκευή
    g.evaluate('__zeroLogout()');g.wait_for_selector('#zLogin');shot(g,'6-syndesi')
    n=g.evaluate("()=>new Promise(ok=>{const r=indexedDB.open('zerofit');r.onsuccess=()=>{const q=r.result.transaction('docs').objectStore('docs').count();q.onsuccess=()=>ok(q.result)}})");assert n==0,n
    # 7. όποιος πει όχι σε όλα από την αρχή μπαίνει κανονικά
    c,g=ctx();g.goto(URL);accept(g,False,False);until(g,READY);assert not g.errs,g.errs;shot(g,'7-oxi-se-ola');print('6-7 ok')
