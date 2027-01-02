/* Zero Fit · συγκατάθεση, «Τι κρατάμε» και εξαγωγή δεδομένων */
(function(){
/* Αν αλλάξει κάτι ουσιαστικό σε όσα ζητάμε, ανέβασε το V και θα ξαναρωτηθούν όλοι */
const V=1,HEALTH=/^u\/[^/]+\/(body|food|mealplan)\/|^u\/[^/]+\/meta\/stack$/;
const KEEP=`<ul><li><b>Λογαριασμός:</b> το όνομα χρήστη. Ο κωδικός αποθηκεύεται κρυπτογραφημένος και δεν τον βλέπει κανείς.</li>
 <li><b>Τα βασικά:</b> προπονήσεις, σετ, πρόγραμμα, προφίλ (ηλικία, φύλο, ύψος, στόχος) και ήρωας.</li>
 <li><b>Δεδομένα υγείας, μόνο με την άδειά σου:</b> ζυγίσεις και μέση, φαγητό, συμπληρώματα, τραυματισμοί και θέματα υγείας, φωτογραφίες προόδου.</li>
 <li><b>Κατάταξη:</b> όνομα, ήρωας, επίπεδο, σερί και ρεκόρ. Αυτά τα βλέπει όλη η παρέα. Κιλά σώματος, φαγητό και συμπληρώματα δεν φαίνονται σε κανέναν.</li>
 <li><b>Zero, μόνο με την άδειά σου:</b> οι ερωτήσεις, οι φωτογραφίες πιάτων και όσα από τα στοιχεία σου χρειάζονται για την απάντηση πάνε στο Claude (Anthropic) για να απαντηθούν. Εμείς κρατάμε μόνο πόσες έκανες τη μέρα, για το όριο των 10.</li>
 <li><b>Barcode:</b> όταν σκανάρεις συσκευασία, η εικόνα μένει στη συσκευή σου. Στο Open Food Facts, που δίνει τις τιμές, πάει ο αριθμός του barcode. Όπως κάθε σελίδα που ανοίγεις, βλέπει και τη διεύθυνση IP σου, όχι όμως το όνομά σου ή άλλα στοιχεία από το Zero Fit.</li>
 <li><b>Παρέα:</b> οι προπονήσεις σου (τίτλος, σετ, συνολικά κιλά) και τα νέα σου ρεκόρ φαίνονται στην παρέα, μαζί με αντιδράσεις και σχόλια. Κιλά σώματος, φαγητό και συμπληρώματα όχι.</li>
 <li><b>Χρήση:</b> ποιες μέρες άνοιξες την εφαρμογή και ποιος σε κάλεσε. Όχι τι έκανες μέσα. Τα βλέπει μόνο ο διαχειριστής.</li>
 <li><b>Φωτογραφίες προόδου:</b> τις βλέπεις μόνο εσύ, με προσωρινούς ιδιωτικούς συνδέσμους.</li>
 <li><b>Ανάκτηση στοιχείων:</b> αν ζητήσεις βοήθεια για τη σύνδεση, το όνομα και το κινητό ή Instagram που έγραψες. Τα βλέπει μόνο ο διαχειριστής και σβήνονται μετά από έναν μήνα περίπου.</li>
 <li><b>Μηνύματα στον διαχειριστή:</b> ό,τι του γράφεις και πού θες να σου απαντήσει. Τα βλέπει μόνο εκείνος.</li>
 <li><b>Ειδοποιήσεις:</b> μόνο το «κανάλι» της συσκευής σου, αν τις ενεργοποιήσεις.</li></ul>`;
const css=`.zCn{position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,.55);display:grid;place-items:end center}
.zCn .in2{width:min(520px,100%);max-height:92dvh;overflow:auto;box-sizing:border-box;background:#fff6dc;color:#141414;border:3px solid #141414;border-bottom:0;border-radius:22px 22px 0 0;padding:20px 18px calc(18px + env(safe-area-inset-bottom));font:15px/1.5 Inter,system-ui,-apple-system,sans-serif}
.zCn h3{font:400 30px/1.1 Bangers,Impact,sans-serif;letter-spacing:.5px;margin:0 0 6px}.zCn p{margin:0 0 12px}
.zCn .tx{width:100%;box-sizing:border-box;height:auto;font:16px/1.4 Inter,system-ui,sans-serif;padding:12px;border:2px solid #141414;border-radius:12px;background:#fff;color:#141414;margin:0 0 10px}
.zCn label{display:grid;grid-template-columns:28px 1fr;gap:4px 12px;background:#fff;border:2px solid #141414;border-radius:14px;padding:12px;margin:0 0 10px;cursor:pointer}
.zCn label b{font-size:16px}.zCn label small{grid-column:2;font-size:14px;line-height:1.45;color:#4a4a4a}.zCn input{width:24px;height:24px;margin:0;accent-color:#e8222a}
.zCn button{font:800 16px/1.2 Inter,system-ui,sans-serif;min-height:48px;padding:10px 14px;border:2px solid #141414;border-radius:12px;background:#fff;color:#141414;cursor:pointer}
.zCn .go{width:100%;background:#e8222a;color:#fff;box-shadow:3px 3px 0 #141414;margin-bottom:10px}.zCn .lk{background:none;border:0;text-decoration:underline;font-weight:700;padding:10px 4px}
.zCn .er{font-weight:700;color:#b3141b;min-height:1.4em;margin:4px 0 8px}.zCn ul{padding-left:20px;margin:0 0 12px}.zCn li{margin-bottom:8px}`;
function sheet(html,label){if(!document.getElementById('zCnCss')){const s=document.createElement('style');s.id='zCnCss';s.textContent=css;document.head.appendChild(s)}
 const el=document.createElement('div');el.className='zCn';el.innerHTML=`<div class="in2" role="dialog" aria-modal="true" aria-label="${label}">${html}</div>`;document.body.appendChild(el);return el}
let send=null; /* ορίζεται όταν υπάρχει συνδεδεμένος χρήστης */
function info(){const el=sheet(`<h3>Τι κρατάμε για σένα</h3>${KEEP}<p>Τα δεδομένα είναι σε server της Supabase στην Ευρώπη (Ιρλανδία) και η εφαρμογή ανοίγει μέσα από τη Vercel. Ο διαχειριστής έχει τεχνική πρόσβαση στη βάση για να τη συντηρεί. Δεν πουλάμε τίποτα σε κανέναν.</p><p>Τα κρατάμε όσο έχεις λογαριασμό. Από τις Ρυθμίσεις τα κατεβάζεις, αλλάζεις τις άδειες ή σβήνεις τα πάντα.</p><div class="msgB"></div><button data-x style="width:100%">Κλείσιμο</button>`,'Τι κρατάμε');contact(el.querySelector('.msgB'));
 el.onclick=e=>{if(e.target===el||e.target.dataset.x!=null)el.remove()}}

function contact(box){if(!send||!send.ok()){box.innerHTML='<p><b>Θες κάτι για τα δεδομένα σου;</b> Μπες στον λογαριασμό σου και γράψε στον διαχειριστή από εδώ. Αν δεν μπορείς να μπεις, πάτα «Ξέχασα τα στοιχεία μου» στην οθόνη σύνδεσης.</p>';return}
 box.innerHTML='<button data-m style="width:100%;margin-bottom:12px">Γράψε στον διαχειριστή</button>';
 box.querySelector('[data-m]').onclick=()=>{box.innerHTML=`<form><p><b>Γράψε στον διαχειριστή</b><br>Για ερώτηση ή αίτημα για τα δεδομένα σου. Το βλέπει μόνο εκείνος.</p>
  <textarea class="tx" name="t" rows="4" maxlength="1000" required aria-label="Το μήνυμά σου" placeholder="Το μήνυμά σου"></textarea>
  <input class="tx" name="c" maxlength="100" required aria-label="Πού να σου απαντήσει" placeholder="Πού να σου απαντήσει (κινητό, email ή Instagram)">
  <p class="er" role="alert"></p><button class="go">Στείλε</button></form>`;
  const f=box.querySelector('form');f.t.focus();
  f.onsubmit=async e=>{e.preventDefault();const t=f.t.value.trim(),c=f.c.value.trim(),er=f.querySelector('.er'),b=f.querySelector('button');if(!t||!c){er.textContent='Γράψε το μήνυμα και πού να σου απαντήσει.';return}
   b.disabled=true;er.textContent='';try{const late=await send.go(t,c);box.innerHTML=`<p role="status"><b>${late?'Κρατήθηκε. Θα φύγει μόλις βρεις σήμα.':'Το μήνυμα στάλθηκε ✅'}</b></p>`}
   catch(x){b.disabled=false;er.textContent='Δεν στάλθηκε. Ξαναδοκίμασε σε λίγο.'}}}}

/* ---- zip χωρίς συμπίεση, για την εξαγωγή ---- */
const T=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
const crc=b=>{let c=0xFFFFFFFF;for(const x of b)c=T[(c^x)&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0};
function zip(files){const parts=[],cen=[];let at=0;
 for(const f of files){const n=new TextEncoder().encode(f.name),d=f.data,c=crc(d);
  const h=(sig,extra)=>{const v=new DataView(new ArrayBuffer(extra?46:30));let i=0;const w=x=>{v.setUint16(i,x,true);i+=2},l=x=>{v.setUint32(i,x,true);i+=4};
   l(sig);if(extra)w(20);w(20);w(0x800);w(0);w(0);w(0x21);l(c);l(d.length);l(d.length);w(n.length);w(0);if(extra){w(0);w(0);w(0);l(0);l(at)}return new Uint8Array(v.buffer)};
  const L=h(0x04034b50,false);cen.push(h(0x02014b50,true),n);parts.push(L,n,d);at+=L.length+n.length+d.length}
 const size=cen.reduce((a,x)=>a+x.length,0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,size,true);e.setUint32(16,at,true);
 return new Blob([...parts,...cen,new Uint8Array(e.buffer)],{type:'application/zip'})}
/* κελί για Excel: κόμμα στα δεκαδικά, και κείμενο που μοιάζει με τύπο δεν εκτελείται */
const cell=v=>{if(v==null)return'';if(typeof v==='number')return String(v).replace('.',',');let s=String(v);if(/^[=+\-@\t\r]/.test(s))s="'"+s;return/[;"\n\r]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};
const csv=rows=>'\ufeff'+rows.map(r=>r.map(cell).join(';')).join('\r\n');
function tables(docs){const w=[['Ημερομηνία','Προπόνηση','Άσκηση','Σετ','Κιλά','Επαναλήψεις','Έγινε']],b=[['Ημερομηνία','Βάρος (kg)','Μέση (cm)']];
 for(const d of docs.slice().sort((x,y)=>x.path<y.path?-1:1)){const[, ,c,day]=d.path.split('/'),o=d.data||{};
  if(c==='sessions')for(const[n,sets]of Object.entries(o.ex||{}))(Array.isArray(sets)?sets:[]).forEach((s,i)=>s&&w.push([day,o.day,n,i+1,s.kg,s.reps,s.done?'ναι':'όχι']));
  if(c==='body')b.push([day,o.weight,o.waist])}
 return{w,b}}

window.__zPrivacy=function({sb,store,uid,name}){
 let con=null,open=null,asked=0;const path=()=>'u/'+uid()+'/meta/consent';
 const LS=()=>'zcon:'+uid();
 const good=c=>c&&c.v===V&&c.age16;
 async function load(){try{const d=await store.db.doc(path()).get();con=d.exists?d.data():null;con?localStorage.setItem(LS(),JSON.stringify(con)):localStorage.removeItem(LS())}
  catch(e){try{con=JSON.parse(localStorage.getItem(LS()))}catch(x){}}}
 async function save(c){const o={v:V,at:new Date().toISOString(),age16:true,health:!!c.health,ai:!!c.ai};await store.db.doc(path()).set(o);con=o;try{localStorage.setItem(LS(),JSON.stringify(o))}catch(e){}}
 const healthDocs=async()=>{const out=[];for(const c of['body','food','mealplan'])for(const d of(await store.db.collection('u/'+uid()+'/'+c).get()).docs)out.push('u/'+uid()+'/'+c+'/'+d.id);
  const s=await store.db.doc('u/'+uid()+'/meta/stack').get();if(s.exists)out.push('u/'+uid()+'/meta/stack');return out};
 /* βγάζει τα στοιχεία υγείας από έγγραφα που έχουν κι άλλα πράγματα μέσα */
 function strip(p,o){if(!o||typeof o!=='object')return o;
  if(/\/meta\/profile$/.test(p)&&'inj'in o){o={...o};delete o.inj}
  if(/\/program\//.test(p)&&o.quiz&&typeof o.quiz==='object'){const q={...o.quiz};for(const k of['health','inj','w','gw'])delete q[k];o={...o,quiz:q}}return o}
 async function eraseHealth(){for(const p of await healthDocs())await store.db.doc(p).delete();
  for(const p of['meta/profile','program/main','program/prev']){const f='u/'+uid()+'/'+p,d=await store.db.doc(f).get();if(d.exists){const n=strip(f,d.data());if(JSON.stringify(n)!==JSON.stringify(d.data()))await store.db.doc(f).set(n)}}
  for(;;){const{data,error}=await sb.storage.from('photos').list(uid(),{limit:100});if(error)throw error;if(!data||!data.length)break;const x=await sb.storage.from('photos').remove(data.map(f=>uid()+'/'+f.name));if(x.error)throw x.error;if(!x.data||!x.data.length)throw new Error('photos')}}
 /* must: πρώτη φορά, χωρίς κουμπί κλεισίματος */
 function ask(must,why){if(open)return open;const first=!good(con),c=con||{};
  return open=new Promise(done=>{const el=sheet(`<h3>${must?'Πριν ξεκινήσουμε':'Οι άδειές μου'}</h3><p>${why||'Διάλεξε τι θες να κρατάμε. Η εφαρμογή ανοίγει ό,τι κι αν διαλέξεις, και το αλλάζεις όποτε θες από τις Ρυθμίσεις.'}</p>
   <label><input type="checkbox" data-c="health"><b>Δεδομένα υγείας</b><small>Βάρος, μέση, φαγητό, συμπληρώματα, τραυματισμοί, φωτογραφίες προόδου. Χωρίς αυτό δεν αποθηκεύονται, και το πρόγραμμα δεν προσαρμόζεται σε τραυματισμούς.</small></label>
   <label><input type="checkbox" data-c="ai"><b>Ο Zero με τεχνητή νοημοσύνη</b><small>Ό,τι τον ρωτάς, οι φωτογραφίες πιάτων και όσα στοιχεία σου χρειάζεται πάνε στην Anthropic (Claude) στις ΗΠΑ για να απαντήσει. Χωρίς αυτό δεν απαντά και δεν υπολογίζει θερμίδες.</small></label>
   ${first?'<label><input type="checkbox" data-c="age16"><b>Είμαι 16 και πάνω</b><small>Χρειάζεται για να συνεχίσεις.</small></label>':''}
   <p class="er" role="alert"></p><button class="go">Συνέχεια</button><button class="lk" data-i>Τι κρατάμε αναλυτικά</button>${must?'<button class="lk" data-o>Αποσύνδεση</button>':'<button class="lk" data-x>Άκυρο</button>'}`,must?'Πριν ξεκινήσουμε':'Οι άδειές μου');
   const q=k=>el.querySelector(`[data-c=${k}]`),er=el.querySelector('.er'),go=el.querySelector('.go'),end=v=>{el.remove();open=null;done(v)};
   q('health').checked=!first&&!!c.health;q('ai').checked=!first&&!!c.ai;
   el.querySelector('[data-i]').onclick=info;const x=el.querySelector('[data-x]');if(x)x.onclick=()=>end(false);
   const lo=el.querySelector('[data-o]');if(lo)lo.onclick=()=>sb.auth.signOut({scope:'local'}).catch(()=>{}).then(()=>location.reload());
   go.onclick=async()=>{if(first&&!q('age16').checked){er.textContent='Για να συνεχίσεις πρέπει να είσαι 16 και πάνω.';return}
    const n={health:q('health').checked,ai:q('ai').checked};go.disabled=true;er.textContent='';
    try{let wipe=false;
     if(!n.health&&(first||c.health)){let has=true;try{has=(await healthDocs()).length>0||!!(await sb.storage.from('photos').list(uid(),{limit:1})).data?.length}catch(e){}
      if(has){if(store.isOff())throw new Error('off');if(!confirm('Έχεις ήδη δεδομένα υγείας στην εφαρμογή. Για να αποσύρεις την άδεια πρέπει να σβηστούν, και δεν γυρίζουν πίσω. Να σβηστούν τώρα;')){go.disabled=false;return}wipe=true}}
     if(wipe)await eraseHealth();await save(n);end(true);if(wipe&&!must)location.reload()}
    catch(e){go.disabled=false;er.textContent=e.message==='off'?'Για να σβηστούν τα δεδομένα υγείας χρειάζεται ίντερνετ.':'Δεν ολοκληρώθηκε. Έλεγξε τη σύνδεσή σου και ξαναδοκίμασε.'}}})}
 async function need(k,why){if(con&&con[k])return true;
  /* ρωτάμε μόνο αν το προκάλεσε πάτημα, όχι σε αυτόματες αποθηκεύσεις */
  const act=navigator.userActivation?navigator.userActivation.isActive:true;
  if(open||(act&&Date.now()-asked>20000)){await ask(false,why);asked=Date.now()}
  return!!(con&&con[k])}
 const guard=db=>{const ok=async p=>{if(HEALTH.test(p)&&!await need('health','Για να το κρατήσουμε, χρειάζεται η άδειά σου για δεδομένα υγείας.'))throw Object.assign(new Error('Δεν αποθηκεύτηκε, γιατί δεν έχεις δώσει άδεια για δεδομένα υγείας.'),{code:'consent'})};
  const cut=(p,o)=>con&&con.health?o:strip(p,o);
  return{collection:c=>db.collection(c),doc:p=>{const d=db.doc(p);return{get:d.get,onSnapshot:d.onSnapshot,delete:d.delete,set:async o=>{await ok(p);return d.set(cut(p,o))},update:async o=>{await ok(p);return d.update(cut(p,o))}}}}};

 async function exportAll(say){if(store.isOff())throw new Error('off');await store.flush();const me=uid(),all=[];
  for(let i=0;;i+=1000){const{data,error}=await sb.from('docs').select('path,data,updated_at').or(`path.like.u/${me}/%,path.eq.lb/${me},path.eq.fb/${me}`).order('path').range(i,i+999);if(error)throw error;all.push(...data);if(data.length<1000)break}
  const{data:soc,error:se}=await sb.from('social').select('*').eq('user_id',me);if(se)throw se;
  const enc=s=>new TextEncoder().encode(s),t=tables(all.filter(d=>d.path.startsWith('u/')));
  const files=[{name:'proponiseis.csv',data:enc(csv(t.w))},{name:'zygiseis.csv',data:enc(csv(t.b))},{name:'ola-ta-dedomena.json',data:enc(JSON.stringify({efarmogi:'Zero Fit',onoma:name(),imerominia:new Date().toISOString(),eggrafa:all,parea:soc},null,1))}];
  const ph=[];for(let o=0;;o+=100){const{data,error}=await sb.storage.from('photos').list(me,{limit:100,offset:o});if(error)throw error;ph.push(...data);if(data.length<100)break}
  for(let i=0;i<ph.length;i++){say(`Φωτογραφία ${i+1} από ${ph.length}…`);const{data,error}=await sb.storage.from('photos').download(me+'/'+ph[i].name);if(error)throw error;files.push({name:'fotografies/'+ph[i].name,data:new Uint8Array(await data.arrayBuffer())})}
  return new File([zip(files)],'zero-fit-'+new Date().toLocaleDateString('en-CA',{timeZone:'Europe/Athens'})+'.zip',{type:'application/zip'})}
 function deliver(f){const a=document.createElement('a'),u=URL.createObjectURL(f);a.href=u;a.download=f.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)}
 function bind(root){root.querySelector('#zsPriv').onclick=info;root.querySelector('#zsCon').onclick=()=>ask(false);
  const b=root.querySelector('#zsExp'),m=root.querySelector('#zsEM');let ready=null;
  b.onclick=async()=>{
   /* στο iPhone το μενού κοινοποίησης ανοίγει μόνο αμέσως μετά από πάτημα, γι' αυτό θέλει δεύτερο */
   if(ready){try{await navigator.share({files:[ready]})}catch(e){if(e.name!=='AbortError')deliver(ready)}return}
   b.disabled=true;m.textContent='Μαζεύω τα δεδομένα σου…';
   try{const f=await exportAll(s=>m.textContent=s),ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
    if(ios&&navigator.canShare&&navigator.canShare({files:[f]})){ready=f;b.textContent='Αποθήκευση αρχείου';m.textContent='Έτοιμο. Πάτα ξανά για να το αποθηκεύσεις.'}else{deliver(f);m.textContent='Έτοιμο. Κατέβηκε ένα αρχείο ZIP που ανοίγει και στο Excel.'}}
   catch(e){m.textContent=e.message==='off'?'Για την εξαγωγή χρειάζεται ίντερνετ.':'Δεν βγήκε το αρχείο. Ξαναδοκίμασε σε λίγο.'}
   b.disabled=false}}
 /* ένα έγγραφο ανά χρήστη, το διαβάζουν μόνο ο ίδιος και ο διαχειριστής (κανόνες fb στη βάση) */
 send={ok:()=>!!uid(),go:async(t,c)=>{const d=store.db.doc('fb/'+uid()),g=await d.get(),o=g.exists?g.data():{};await d.set({...o,msgs:[...(Array.isArray(o.msgs)?o.msgs:[]),{t,c,n:name(),at:new Date().toISOString()}].slice(-20)});return store.isOff()}};
 window.__zeroPrivacy={bind,info,needHealth:async()=>!!(con&&con.health)||(await ask(false,'Για να κρατήσουμε φωτογραφίες προόδου, χρειάζεται η άδειά σου για δεδομένα υγείας.'),!!(con&&con.health)),wipe:async()=>{try{localStorage.removeItem(LS())}catch(e){}await store.wipe()}};
 return{guard,info,gate:async()=>{await load();if(!good(con))await ask(true)},needAI:async()=>{if(!await need('ai','Για να απαντήσει ο Zero, χρειάζεται η άδειά σου.'))throw Object.assign(new Error('Ο Zero χρειάζεται την άδειά σου. Τη δίνεις από τις Ρυθμίσεις.'),{code:'consent'})}}
};
window.__zPrivacy.test={zip,csv,tables};
})();
