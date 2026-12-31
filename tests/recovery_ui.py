"""Οθόνες «Ξέχασα τα στοιχεία μου» με ψεύτικο server. Τρέξε: python3 tests/recovery_ui.py [φάκελος για screenshots]"""
import functools,http.server,json,os,sys,threading
from playwright.sync_api import sync_playwright
from consent_step import accept
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));OUT=sys.argv[1] if len(sys.argv)>1 else None
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=ROOT));threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{srv.server_port}/'
FAKE='''(()=>{window.__rpc=[];let reqs=[{id:1,kind:'password',username:'νικος',who:'<b>Νίκος</b> Π.',contact:'69xxxxxxxx'},{id:2,kind:'username',username:null,who:'Μαρία',contact:'@maria'},{id:3,kind:'both',username:null,who:'Άρης',contact:'@aris'}];
const S=()=>window.__admin?{access_token:'t',user:{id:'a1',user_metadata:{username:'Billy'}}}:null;
const q=t=>{const p={then:r=>r({data:t==='admins'?{user_id:'a1'}:t==='docs'?window.__docs:[],error:null})};return new Proxy(p,{get:(o,k)=>k==='then'?o.then:()=>q(t)})};
window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:S()}}),signInWithPassword:async a=>{window.__signin=a;return{error:null}},signOut:async()=>{}},from:q,channel:()=>({on(){return this},subscribe(){return this}}),removeChannel(){},
rpc:async(n,a)=>{window.__rpc.push([n,a]);if(n==='zf_recovery_list')return{data:{requests:[...reqs],users:[{uid:'u1',user:'Νικος'},{uid:'u2',user:'mar'}]}};if(n==='zf_recovery_link')return{data:'b'.repeat(64)};if(n==='zf_recovery_done'){reqs=reqs.filter(r=>r.id!==a.p_id);return{data:null}}return{data:null,error:{}}}})}})()'''
sent=[];state={'err':None}
def fn(route):
    r=route.request
    if r.method=='OPTIONS':return route.fulfill(status=200,headers={'access-control-allow-origin':'*','access-control-allow-headers':'*'})
    b=json.loads(r.post_data or '{}');sent.append(b);st,d=200,{'ok':True,'email':'u@zerofit.app','username':'Νικος','users':[],'costMonth':0,'capMonth':5}
    if state['err'] and 'recover' in r.url:st,d=400,{'error':state['err']}
    route.fulfill(status=st,headers={'access-control-allow-origin':'*'},json=d)
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome')
    def page(admin=False,h=''):
        g=b.new_context(viewport={'width':390,'height':844},service_workers='block').new_page();g.errs=[];g.on('pageerror',lambda e:g.errs.append(str(e)))
        g.add_init_script(f'window.__docs=[{{path:"fb/u1",data:{{msgs:[{{n:"Νίκος",t:"Γεια <img src=x>",c:"@nikos",at:"2026-12-31T10:00:00Z"}},7]}}}}];window.__admin={str(admin).lower()};localStorage.setItem("zusage","1");Object.defineProperty(navigator,"share",{{value:async d=>{{window.__shared=d.text}}}})')
        g.route('**/supabase.js',lambda r:r.fulfill(content_type='text/javascript',body=FAKE));g.route('**/functions/v1/**',fn)
        if admin:g.route('**/app.js*',lambda r:r.fulfill(content_type='text/javascript',body=''))
        g.goto(URL+h)
        if admin:accept(g)
        return g
    def shot(g,n):
        if OUT:g.screenshot(path=f'{OUT}/{n}.png')
    g=page();shot(g,'1-login');g.click('#zlForgot');shot(g,'2-forgot')
    g.fill('#zfU','Νικος');g.fill('#zfW','Νίκος Π');g.fill('#zfC','@nikos');state['err']='too_many';g.click('#zlGo');g.wait_for_selector('text=πολλά αιτήματα')
    state['err']=None;g.click('[data-k=both]');assert not g.is_visible('#zfU');g.click('#zlGo');g.wait_for_selector('text=Το αίτημα έφυγε');assert sent[-1]['kind']=='both';shot(g,'3-sent');g.click('#zlBack');assert g.is_visible('#zlForgot');assert not g.errs,g.errs
    g=page(h='#r='+'a'*64);g.fill('#zrP','secret1');g.fill('#zrP2','secret2');g.click('#zlGo');g.wait_for_selector('text=δεν είναι ίδιοι');shot(g,'4-reset')
    g.fill('#zrP2','secret1');state['err']='bad_token';g.click('#zlGo');g.wait_for_selector('text=έληξε');state['err']=None;g.click('#zlGo');g.wait_for_selector('text=Έτοιμος');shot(g,'5-done')
    assert sent[-1]=={'action':'reset','token':'a'*64,'password':'secret1'};assert '#' not in g.url;assert not g.errs,g.errs
    g=page(admin=True);g.wait_for_selector('#zRec:has-text("1 νέο μήνυμα")');g.click('#zRec');g.wait_for_selector('[data-msg]');assert g.evaluate("getComputedStyle(document.querySelector('#zAdm .zs')).backgroundColor")!='rgba(0, 0, 0, 0)','τα πάνελ έχασαν το στυλ τους';assert '<img src=x>' in g.inner_text('[data-msg]') and '@nikos' in g.inner_text('[data-msg]') and g.locator('#zMsg img').count()==0;g.wait_for_selector('[data-req]');assert g.query_selector_all('[data-req] b b')==[]
    q=g.locator('[data-req="1"]');assert q.locator('select').input_value()=='u1';q.locator('[data-a=link]').click();q.locator('[data-out] button').click();s=g.evaluate('window.__shared');assert '/#r='+'b'*64 in s and 'Νικος' in s;shot(g,'6-admin')
    q=g.locator('[data-req="2"]');q.locator('[data-a=name]').click();assert 'Διάλεξε πρώτα' in q.inner_text();q.locator('select').select_option('u2');q.locator('[data-a=name]').click();assert 'είναι: mar' in q.inner_text()
    q.locator('[data-a=done]').click();g.wait_for_function('document.querySelectorAll("[data-req]").length===2');assert not g.errs,g.errs
print('OK')
