"""Ερωτήσεις πριν το σκανάρισμα πιάτου. Τρέξε: python3 tests/plate_questions_ui.py
Δεν μιλάει με Supabase ή Zero: όλα τα αιτήματα είναι ψεύτικα."""
import json, pathlib, sys
from playwright.sync_api import sync_playwright
from consent_step import accept
R = pathlib.Path(__file__).resolve().parent.parent
STUB = """const q=()=>new Proxy(function(){},{get:(t,k)=>k==='then'?undefined:q(),apply:()=>q()});
window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:{access_token:"t",user:{id:"u1",user_metadata:{username:"T"}}}}}),getUser:async()=>({data:{user:null}}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})},from:()=>{const p=new Proxy({},{get:(t,k)=>k==='then'?(a,b)=>Promise.resolve({data:null,error:null}).then(a,b):()=>p});return p},channel:q(),removeChannel(){},storage:q(),rpc:q()})}"""
calls, errs = [], []
def route(r):
    u = r.request.url
    if u == 'http://zf.test/': return r.fulfill(body=(R/'index.html').read_text('utf8'), content_type='text/html; charset=utf-8')
    if u.split('?')[0].rsplit('/',1)[-1] in ('store.js','privacy.js','shim.js'): return r.fulfill(body=(R/u.split('?')[0].rsplit('/',1)[-1]).read_text('utf8'), content_type='text/javascript; charset=utf-8')
    if 'supabase-js' in u: return r.fulfill(body=STUB, content_type='text/javascript')
    if u.endswith('/functions/v1/zero'):
        if r.request.method == 'OPTIONS': return r.fulfill(status=204, headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'})
        calls.append(r.request.post_data_json)
        return r.fulfill(body=json.dumps({'content':[{'type':'text','text':'{"ok":1}'}]}), content_type='application/json', headers={'Access-Control-Allow-Origin':'*'})
    r.abort()
SCAN = """()=>{window.R=null;(async()=>{const s=await claude.use('sample');window.R=await s.json([{role:'user',content:'ΒΑΣΗ'}],{images:[new Blob(['x'],{type:'image/jpeg'})]})})()}"""
PIC = {'name':'p.jpg','mimeType':'image/jpeg','buffer':b'x'}
sent = lambda: calls[-1]['messages'][-1]['content'][-1]['text']
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width':390,'height':844}, has_touch=True)
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.route('**/*', route); pg.goto('http://zf.test/'); accept(pg)
    pg.wait_for_function('window.claude')
    # 1. φωτογραφία που δεν είναι πιάτο: καμία ερώτηση
    pg.evaluate(SCAN); pg.wait_for_function('window.R'); assert len(calls)==1 and 'απάντησε για' not in sent()
    # 2. πιάτο με απαντήσεις: μία κλήση, μετά το «Υπολόγισε»
    pg.set_input_files('#scanCam', PIC); pg.evaluate(SCAN); pg.wait_for_selector('.plQ[open]')
    if len(sys.argv)>1: pg.screenshot(path=sys.argv[1]+'/a.png')
    t = lambda s: pg.locator('.plO label', has_text=s).first.click()
    t('Μεγάλη'); t('2 κουταλιές'); t('Τυρί'); t('Τηγανητό'); t('Το μισό'); t('Σπιτικό'); t('Σπιτικό')
    pg.fill('.plQ [name=txt]', 'χωρίς "ψωμί"')
    if len(sys.argv)>1: pg.screenshot(path=sys.argv[1]+'/b.png')
    assert len(calls)==1
    pg.click('.plQ .hot'); pg.wait_for_function('window.R'); s=sent(); print(s)
    assert len(calls)==2 and s.startswith('ΒΑΣΗ')
    for w in ('140%','28 γρ.','τυρί, είναι τηγανητό','το μισό','ψωμί','έγκυρο JSON'): assert w in s, w
    assert 'Προέλευση' not in s, 'το δεύτερο πάτημα έπρεπε να καθαρίσει'
    assert pg.evaluate('R.data.ok')==1 and pg.locator('.plQ').count()==0
    # 3. παράλειψη, Escape, κενό «Υπολόγισε»: στέλνεται όπως πριν
    for how in ('skip','esc','empty'):
        pg.set_input_files('#scanGal', PIC); pg.evaluate(SCAN); pg.wait_for_selector('.plQ[open]')
        if how=='skip': t('Διπλή'); pg.click('.plQ [data-skip]')
        elif how=='esc': pg.keyboard.press('Escape')
        else: pg.click('.plQ .hot')
        pg.wait_for_function('window.R'); assert 'απάντησε για' not in sent(), how
    # 4. μικρή οθόνη: τίποτα δεν βγαίνει εκτός
    pg.set_viewport_size({'width':320,'height':568}); pg.set_input_files('#scanCam', PIC); pg.evaluate(SCAN); pg.wait_for_selector('.plQ[open]')
    assert pg.evaluate("(()=>{const d=document.querySelector('.plQ');return d.scrollWidth<=d.clientWidth})()")
    if len(sys.argv)>1: pg.screenshot(path=sys.argv[1]+'/c.png')
    assert not errs, errs
    b.close()
print('OK', len(calls), 'κλήσεις')
