"""«Τι νέο υπάρχει». Τρέξε: python3 tests/news_ui.py [φάκελος για screenshots]"""
import functools,http.server,os,sys,threading
from playwright.sync_api import sync_playwright
from consent_step import accept
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));OUT=sys.argv[1] if len(sys.argv)>1 else None
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=ROOT));threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{srv.server_port}/'
FAKE='''(()=>{const q=()=>{const p={then:r=>r({data:[],error:null})};return new Proxy(p,{get:(o,k)=>k==='then'?o.then:()=>q()})};
window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:{access_token:'t',user:{id:'u1',created_at:'@@',user_metadata:{username:'Test'}}}}}),signOut:async()=>{}},from:q,channel:()=>({on(){return this},subscribe(){return this}}),removeChannel(){},rpc:async()=>({data:null,error:null})})}})()'''
with sync_playwright() as p:
    b=p.chromium.launch()
    def page(created,keys,size=(390,844)):
        c=b.new_context(viewport={'width':size[0],'height':size[1]},service_workers='block');g=c.new_page();g.errs=[];g.on('pageerror',lambda e:g.errs.append(str(e)))
        g.add_init_script('for(const k of %r)localStorage.setItem(k,"1")'%keys)
        g.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
        g.route('**/supabase.js',lambda r:r.fulfill(content_type='text/javascript',body=FAKE.replace('@@',created)))
        g.goto(URL);accept(g);return g
    K=["zusage","jf_intro_seen","jf_install_ok","jf_tour_done","jf_mnu"]
    for size in ((390,844),(320,568)):
        g=page('2026-12-20T10:00:00Z',K,size);g.wait_for_selector('.nwD[open]',timeout=15000)
        assert g.locator('.nwL li').count()==10 and g.evaluate("(()=>{const d=document.querySelector('.nwD');return d.scrollWidth<=d.clientWidth})()")
        if OUT:g.screenshot(path=f'{OUT}/news-{size[0]}.png')
        g.click('.nwB .btn');g.wait_for_selector('.nwD',state='detached');g.reload();accept(g);g.wait_for_function('window.__jf');g.wait_for_timeout(5000);assert g.locator('.nwD').count()==0;assert not g.errs,g.errs
    g=page('2027-01-03T10:00:00Z',K);g.wait_for_function('localStorage.zprefNews');assert g.locator('.nwD').count()==0
    g=page('2026-12-20T10:00:00Z',["zusage","jf_install_ok","jf_mnu"]);g.wait_for_timeout(6000);assert g.locator('.nwD').count()==0 and not g.evaluate('localStorage.zprefNews')
    b.close()
print('OK')
