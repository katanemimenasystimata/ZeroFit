/* Σκανάρισμα barcode: η ετικέτα έρχεται από το Open Food Facts και μπαίνει στο «Τι έφαγες;».
   Η εικόνα της κάμερας διαβάζεται στη συσκευή. Προς τα έξω φεύγει μόνο ο αριθμός του barcode. */
(function(){
const LIB='https://cdn.jsdelivr.net/npm/zxing-wasm@3.1.9/dist/',SRI='sha384-4bgR7L4gLLFj4JAqkIitb1UdvY6YljSWi2e40joYsNNWINRFTKQuWvMBMVIeFOgh';
const API='https://world.openfoodfacts.org/api/v2/product/',FIELDS='code,product_name,product_name_el,brands,nutriments,serving_quantity';
const el=(t,c,x)=>{const n=document.createElement(t);if(c)n.className=c;if(x!=null)n.textContent=x;return n};
const num=v=>{if(v===''||v==null)return null;const n=Number(v);return Number.isFinite(n)&&n>=0?n:null};
const gr=n=>String(Math.round(n*10)/10).replace('.',',');

/* Ψηφίο ελέγχου EAN-8, UPC-A, EAN-13 */
function valid(c){if(!/^(\d{8}|\d{12}|\d{13})$/.test(c))return false;const d=[...c].map(Number),k=d.pop();
 return(10-d.reverse().reduce((s,x,i)=>s+x*(i%2?1:3),0)%10)%10===k}
/* Τα ονόματα τα γράφει όποιος θέλει στη βάση: κρατάμε γράμματα, αριθμούς και απλή στίξη */
const clean=s=>String(s||'').replace(/[^\p{L}\p{N} .,%&'’+\-]/gu,' ').replace(/\s+/g,' ').trim().slice(0,70);

function parse(p){const n=p.nutriments||{},kj=num(n['energy-kj_100g']);
 let kcal=num(n['energy-kcal_100g']);if(kcal==null&&kj!=null)kcal=kj/4.184;
 const f={kcal,p:num(n.proteins_100g),c:num(n.carbohydrates_100g),f:num(n.fat_100g)};
 const name=clean(p.product_name_el||p.product_name),brand=clean(p.brands&&String(p.brands).split(',')[0]);
 const title=brand&&!name.toLowerCase().includes(brand.toLowerCase())?(brand+' '+name).trim():name||brand;
 if(!title||f.kcal==null||f.p==null||f.c==null||f.f==null)return null;
 const calc=4*f.p+4*f.c+9*f.f;
 const odd=f.kcal>905||f.p+f.c+f.f>105||Math.abs(calc-f.kcal)>Math.max(40,f.kcal*.3);
 const s=num(p.serving_quantity);return{title,...f,odd,serving:s&&s<=1000?Math.round(s):100}}
const at=(x,g)=>({kcal:Math.round(x.kcal*g/100),p:x.p*g/100,c:x.c*g/100,f:x.f*g/100});
const line=(x,g)=>{const a=at(x,g);return`${x.title}, ${g} γρ. Από την ετικέτα, σύνολο για ${g} γρ.: ${a.kcal} kcal, πρωτεΐνη ${gr(a.p)} γρ., υδατάνθρακες ${gr(a.c)} γρ., λιπαρά ${gr(a.f)} γρ.`};

async function lookup(code){const c=new AbortController(),t=setTimeout(()=>c.abort(),12000);
 try{const r=await fetch(API+code+'.json?fields='+FIELDS,{signal:c.signal,credentials:'omit',referrerPolicy:'origin'});
  if(r.status===404)return{miss:'none'};if(r.status===429)throw new Error('Πολλά σκαναρίσματα μαζί. Δοκίμασε σε ένα λεπτό.');if(!r.ok)throw new Error('net');
  const j=await r.json();if(!j.product)return{miss:'none'};const x=parse(j.product);return x?{x}:{miss:'part'}}
 finally{clearTimeout(t)}}

let libP=null;
function lib(){return libP=libP||new Promise((ok,no)=>{const s=document.createElement('script');s.src=LIB+'iife/reader/index.js';s.integrity=SRI;s.crossOrigin='anonymous';
 s.onload=()=>{try{window.ZXingWASM.prepareZXingModule({overrides:{locateFile:(f,pre)=>f.endsWith('.wasm')?LIB+'reader/'+f:pre+f}});ok(window.ZXingWASM)}catch(e){no(e)}};
 s.onerror=()=>no(new Error('lib'));document.head.appendChild(s)}).catch(e=>{libP=null;throw e})}
async function decode(src){const z=await lib();const r=await z.readBarcodes(src,{formats:['EAN13','EAN8','UPCA'],maxNumberOfSymbols:1,tryHarder:true});
 const hit=r.find(b=>valid(b.text));return hit?hit.text:''}

function open(){
 const d=el('dialog','plQ bcD');if(!d.showModal)return;
 let stream=null,alive=true,busy=false,run=0;
 const stop=()=>{run++;if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}};
 const h=el('h2','','Σκάναρε το barcode');h.id='bcT';h.tabIndex=-1;h.autofocus=true;d.setAttribute('aria-labelledby','bcT');
 const body=el('div'),msg=el('p','bcM');msg.setAttribute('role','status');
 d.append(h,msg,body);
 const say=t=>{msg.textContent=t};

 function scanView(t){
  stop();const me=run;say(t||'Κράτα το barcode μέσα στο πλαίσιο.');
  const box=el('div','bcV'),v=el('video');v.muted=true;v.playsInline=true;v.setAttribute('playsinline','');box.append(v);
  const f=el('form','bcF'),i=el('input','in');i.inputMode='numeric';i.autocomplete='off';i.maxLength=13;i.placeholder='ή γράψε τον αριθμό';i.setAttribute('aria-label','Αριθμός barcode');
  f.append(i,el('button','btn','Βρες το'));f.onsubmit=e=>{e.preventDefault();const c=i.value.replace(/\D/g,'');valid(c)?found(c):say('Ο αριθμός δεν βγαίνει σωστός. Ξαναδές τον κάτω από τις γραμμές.')};
  const row=el('div','plB'),x=el('button','btn','Κλείσιμο');x.type='button';x.onclick=()=>d.close();
  const ph=el('label','btn','Από φωτογραφία'),file=el('input');file.type='file';file.accept='image/*';file.hidden=true;ph.append(file);
  file.onchange=async()=>{const b=file.files[0];file.value='';if(!b)return;say('Διαβάζω τη φωτογραφία…');
   try{const c=await decode(b);if(!alive||me!==run)return;c?found(c):say('Δεν βρήκα barcode στη φωτογραφία. Δοκίμασε πιο κοντά και με φως.')}catch(e){if(alive)say('Δεν φόρτωσε ο αναγνώστης. Έλεγξε το σήμα ή γράψε τον αριθμό.')}};
  row.append(x,ph);body.replaceChildren(box,f,el('p','note','Η εικόνα μένει στη συσκευή σου. Στο Open Food Facts, που δίνει τις τιμές, πάει μόνο ο αριθμός του barcode.'),row);camera(v,box,me,!!t)}

 async function camera(v,box,me,keep){
  let s;try{s=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280}}})}
  catch(e){if(alive&&me===run){box.remove();if(!keep)say('Η κάμερα δεν άνοιξε. Δώσε άδεια στις ρυθμίσεις, βάλε φωτογραφία ή γράψε τον αριθμό.')}return}
  if(!alive||me!==run){s.getTracks().forEach(t=>t.stop());return}
  stream=s;v.srcObject=s;try{await v.play()}catch(e){}
  try{await lib()}catch(e){if(alive&&me===run)say('Δεν φόρτωσε ο αναγνώστης. Έλεγξε το σήμα ή γράψε τον αριθμό.');return}
  const c=document.createElement('canvas'),g=c.getContext('2d',{willReadFrequently:true});let last='';
  while(alive&&me===run){
   if(v.videoWidth&&!document.hidden){c.width=v.videoWidth;c.height=v.videoHeight;g.drawImage(v,0,0);let code='';
    try{code=await decode(g.getImageData(0,0,c.width,c.height))}catch(e){}
    /* δύο ίδιες αναγνώσεις στη σειρά, για να μην περάσει λάθος ψηφίο */
    if(code&&code===last){if(alive&&me===run)found(code);return}last=code}
   await new Promise(r=>setTimeout(r,160))}}

 async function found(code){if(busy)return;busy=true;stop();say('Ψάχνω το '+code+'…');body.replaceChildren();
  try{const r=await lookup(code);if(!alive)return;
   if(r.x)result(r.x);else scanView(r.miss==='part'?'Το προϊόν υπάρχει, αλλά λείπουν οι τιμές του. Γράψε το στο «Τι έφαγες;».':'Δεν υπάρχει αυτό το προϊόν στη βάση. Γράψε το στο «Τι έφαγες;».')}
  catch(e){if(alive)scanView(/Πολλά/.test(e.message)?e.message:'Δεν απάντησε η βάση προϊόντων. Έλεγξε το σήμα και ξαναδοκίμασε.')}
  finally{busy=false}}

 function result(x){say('Έλεγξε ότι ταιριάζει με τη συσκευασία.');
  const name=el('div','bcN',x.title),big=el('div','bcK'),mac=el('div','sub'),per=el('p','',`Στα 100 γρ.: ${Math.round(x.kcal)} kcal, πρωτεΐνη ${gr(x.p)} γρ.`);
  const l=el('label','plT','Πόσα γραμμάρια έφαγες;'),i=el('input','in');i.type='number';i.inputMode='numeric';i.min=1;i.max=3000;i.step=1;i.required=true;i.value=x.serving;l.append(i);
  const row=el('div','plB'),b=el('button','btn','Άλλο'),ok=el('button','btn hot','Πέρασέ το');b.type='button';b.onclick=()=>scanView();row.append(b,ok);
  const f=el('form'),g=()=>{const n=Math.round(Number(i.value));return n>=1&&n<=3000?n:0};
  const draw=()=>{const n=g(),a=n?at(x,n):null;big.textContent=a?a.kcal+' kcal':'–';mac.textContent=a?`Πρωτεΐνη ${gr(a.p)} γρ. · Υδατ. ${gr(a.c)} γρ. · Λιπαρά ${gr(a.f)} γρ.`:'';ok.disabled=!n};
  i.oninput=draw;draw();
  f.append(name,big,mac,per);if(x.odd)f.append(el('p','bcW','Τα νούμερα αυτά δεν βγαίνουν μεταξύ τους. Σύγκρινέ τα με την ετικέτα.'));
  const src=el('p','note','Στοιχεία: '),a=el('a','','Open Food Facts');a.href='https://world.openfoodfacts.org';a.target='_blank';a.rel='noopener';src.append(a,' (ODbL). Τα γράφουν χρήστες και μπορεί να έχουν λάθη.');
  f.append(l,src,row);
  f.onsubmit=e=>{e.preventDefault();const n=g(),t=document.getElementById('fIn');if(!n||!t)return;t.value=line(x,n);t.dispatchEvent(new Event('input',{bubbles:true}));d.close();
   const go=document.getElementById('fBtn');t.scrollIntoView({block:'center'});if(go)go.focus({preventScroll:true})};
  body.replaceChildren(f)}

 d.addEventListener('close',()=>{alive=false;stop();d.remove()},{once:true});
 document.body.appendChild(d);d.showModal();scanView()}

document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('#scanBar'))open()});
})();
