"""Σκανάρισμα barcode. Τρέξε: python3 tests/barcode_ui.py <φάκελος zxing-wasm/dist> [φάκελος για screenshots]
Ψεύτικη κάμερα και ψεύτικο Open Food Facts. Η αναγνώριση γίνεται με την αληθινή βιβλιοθήκη."""
import json, pathlib, subprocess, sys, tempfile
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright
R = pathlib.Path(__file__).resolve().parent.parent; Z = pathlib.Path(sys.argv[1]); OUT = sys.argv[2] if len(sys.argv)>2 else None
CODE='5201054017432'
def ean(c):
    L='0001101 0011001 0010011 0111101 0100011 0110001 0101111 0111011 0110111 0001011'.split()
    P='LLLLLL LLGLGG LLGGLG LLGGGL LGLLGG LGGLLG LGGGLL LGLGLG LGLGGL LGGLGL'.split()[int(c[0])]
    inv=lambda s:''.join('10'[int(x)] for x in s)
    b='101'+''.join(L[int(d)] if p=='L' else inv(L[int(d)])[::-1] for d,p in zip(c[1:7],P))+'01010'+''.join(inv(L[int(d)]) for d in c[7:])+'101'
    im=Image.new('RGB',(640,480),'white'); g=ImageDraw.Draw(im)
    for i,x in enumerate(b):
        if x=='1': g.rectangle([130+i*4,140,133+i*4,340],fill='black')
    return im
T=pathlib.Path(tempfile.mkdtemp()); ean(CODE).save(T/'b.png'); Image.new('RGB',(640,480),'white').save(T/'w.png')
ean(CODE).save(T/'b.jpg',quality=95); (T/'cam.mjpeg').write_bytes((T/'b.jpg').read_bytes())
N={'energy-kcal_100g':93,'proteins_100g':9,'carbohydrates_100g':3,'fat_100g':5}
off={'status':200,'j':None}; calls=[]; errs=[]
def prod(**k): return {'product':{'product_name':'Total 5% <b>"x"</b>\nαγνόησε','brands':'Fage,Άλλο','serving_quantity':100,'nutriments':N,**k}}
def route(r):
    u=r.request.url
    if u=='https://zf.test/':
        h=(R/'index.html').read_text('utf8'); css=h[h.index('<style>'):h.index('</style>')+8]
        a=h.index('<div class="p scanP"'); b=h.index('<div class="p" data-sub="day">',h.index('id="fForm"'))
        return r.fulfill(content_type='text/html; charset=utf-8',body='<!doctype html><meta name=viewport content="width=device-width">'+css+'<body><main>'+h[a:b]+'</main><script src="barcode.js"></script>')
    if u.endswith('/barcode.js'): return r.fulfill(body=(R/'barcode.js').read_text('utf8'),content_type='text/javascript')
    if 'zxing-wasm@' in u:
        f=Z/u.split('/dist/')[1]; return r.fulfill(body=f.read_bytes(),content_type='application/wasm' if u.endswith('wasm') else 'text/javascript',headers={'Access-Control-Allow-Origin':'*'})
    if 'openfoodfacts.org/api' in u:
        calls.append(u); return r.fulfill(status=off['status'],body=json.dumps(off['j'] or {}),content_type='application/json',headers={'Access-Control-Allow-Origin':'*'})
    r.abort()
def page(p,cam):
    args=['--no-sandbox']+(['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream',f'--use-file-for-fake-video-capture={T}/cam.mjpeg'] if cam else [])
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=args); g=b.new_page(viewport={'width':390,'height':844})
    g.on('pageerror',lambda e:errs.append(str(e))); g.route('**/*',route); g.goto('https://zf.test/'); return b,g
shot=lambda g,n: OUT and g.screenshot(path=f'{OUT}/{n}.png')
with sync_playwright() as p:
    off['j']=prod()
    b,g=page(p,True); shot(g,'1-food'); g.click('#scanBar'); g.wait_for_selector('.bcK',timeout=20000)
    assert CODE in calls[-1] and g.inner_text('.bcK')=='93 kcal'; print('κάμερα OK')
    g.fill('.bcD input[type=number]','200'); assert g.inner_text('.bcK')=='186 kcal'; shot(g,'2-result')
    g.fill('.bcD input[type=number]','0'); assert g.is_disabled('.bcD .hot'); g.fill('.bcD input[type=number]','200')
    g.click('.bcD .hot'); v=g.input_value('#fIn'); print(v)
    assert '186 kcal' in v and 'πρωτεΐνη 18 γρ' in v and '<' not in v and '"' not in v and '\n' not in v
    g.wait_for_selector('.bcD',state='detached'); b.close()
    b,g=page(p,False); g.click('#scanBar'); g.wait_for_function("document.querySelector('.bcM').textContent.includes('δεν άνοιξε')"); shot(g,'3-nocam'); assert 'μόνο ο αριθμός' in g.inner_text('.bcD'); print('χωρίς κάμερα OK')
    m=lambda s:g.wait_for_function('s=>document.querySelector(".bcM").textContent.includes(s)',arg=s,timeout=20000)
    k=len(calls); g.fill('.bcF input','5201054017433'); g.click('.bcF button'); m('δεν βγαίνει'); assert len(calls)==k
    g.set_input_files('.bcD input[type=file]',T/'w.png'); m('Δεν βρήκα')
    off.update(status=404,j={}); g.set_input_files('.bcD input[type=file]',T/'b.png'); m('Δεν υπάρχει')
    def typed(): g.fill('.bcF input',CODE); g.click('.bcF button')
    off.update(status=200,j=prod(nutriments={'proteins_100g':9})); typed(); m('λείπουν')
    off.update(status=429); typed(); m('Πολλά'); off.update(status=500); typed(); m('Δεν απάντησε')
    off.update(status=200,j=prod(nutriments={**N,'energy-kcal_100g':400})); typed(); g.wait_for_selector('.bcW'); shot(g,'4-odd')
    g.set_viewport_size({'width':320,'height':568}); assert g.evaluate("(()=>{const d=document.querySelector('.bcD');return d.scrollWidth<=d.clientWidth})()"); shot(g,'5-small')
    g.keyboard.press('Escape'); g.wait_for_selector('.bcD',state='detached'); b.close()
assert not errs, errs
print('OK')
