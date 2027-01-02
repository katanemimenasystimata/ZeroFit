"""python3 tests/moves3d_ui.py [φάκελος για screenshots]. Ψεύτικο API, ψεύτικο βίντεο."""
import json, pathlib, subprocess, sys, tempfile
from playwright.sync_api import sync_playwright
R=pathlib.Path(__file__).resolve().parent.parent; OUT=sys.argv[1] if len(sys.argv)>1 else None
V=pathlib.Path(tempfile.mkdtemp())/'c.mp4'
subprocess.run(['ffmpeg','-loglevel','error','-f','lavfi','-i','testsrc=s=540x616:d=2:r=15','-pix_fmt','yuv420p','-movflags','+faststart',str(V)],check=True)
st={'s':200,'v':True}; calls=[]; errs=[]
def route(r):
    u=r.request.url
    if u=='https://zf.test/':
        h=(R/'index.html').read_text('utf8'); css=h[h.index('<style>'):h.index('</style>')+8]; a=h.index('<div class="p" id="m3P">'); b=h.index('\n',a)
        return r.fulfill(content_type='text/html; charset=utf-8',body='<!doctype html><meta name=viewport content="width=device-width">'+css+'<body><main>'+h[a:b]+'</main><script src="moves3d.js"></script>')
    if u.endswith('/moves3d.js'): return r.fulfill(body=(R/'moves3d.js').read_text('utf8'),content_type='text/javascript')
    if '/api/move3d' in u:
        calls.append(u); return r.fulfill(status=st['s'],content_type='application/json',body=json.dumps({'clip':'https://crossfitos.com/c.mp4','poster':'','page':'https://crossfitos.com/exercises/snatch'}))
    if u.endswith('c.mp4') and st['v']: return r.fulfill(body=V.read_bytes(),content_type='video/mp4')
    r.abort()
shot=lambda g,n: OUT and g.screenshot(path=f'{OUT}/{n}.png')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); g=b.new_page(viewport={'width':390,'height':844})
    g.on('pageerror',lambda e:errs.append(str(e))); g.route('**/*',route); g.goto('https://zf.test/')
    assert g.locator('.m3I').count()==5; shot(g,'1-list')
    g.click('.m3I >> nth=0'); g.wait_for_function("(()=>{const v=document.querySelector('.m3V');return v&&!v.paused&&v.currentTime>0})()"); assert calls[-1].endswith('id=snatch')
    assert 'CC BY-SA 4.0' in g.inner_text('.m3D') and g.locator('.m3D a').count()==3; shot(g,'2-play')
    g.set_viewport_size({'width':320,'height':568}); assert g.evaluate("(()=>{const d=document.querySelector('.m3D');return d.scrollWidth<=d.clientWidth})()"); shot(g,'3-small')
    g.click('.m3B .btn'); g.wait_for_selector('.m3D',state='detached'); g.set_viewport_size({'width':390,'height':844})
    miss=lambda:g.wait_for_function("document.querySelector('.m3D p').textContent.includes('δεν είναι διαθέσιμο')")
    st['s']=503; g.click('.m3I >> nth=1'); miss(); assert g.locator('.m3V').count()==0; shot(g,'4-fail'); g.keyboard.press('Escape'); g.wait_for_selector('.m3D',state='detached')
    st.update(s=200,v=False); g.click('.m3I >> nth=2'); miss(); g.keyboard.press('Escape'); b.close()
assert not errs, errs
print('OK')
