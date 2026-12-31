/* Zero Fit · σύνδεση με Supabase (αντικαθιστά το window.claude του Claude) */
(function(){
const SB_URL='https://epvpsqebeyvibfqgrrnc.supabase.co',SB_KEY='sb_publishable_Dge-3vPVV9BugN3s9gx5QA_JKOCfe2f';
const sb=window.supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true}});
window.__sb=sb;
let UID=null,USERNAME='',IS_ADMIN=false;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function mailOf(name){const n=name.trim().toLowerCase();const b=new TextEncoder().encode('zerofit:'+n);const h=await crypto.subtle.digest('SHA-256',b);return 'u'+[...new Uint8Array(h)].slice(0,10).map(x=>x.toString(16).padStart(2,'0')).join('')+'@zerofit.app'}

/* ---------- db: store.js (χωρίς σήμα) και privacy.js (συγκατάθεση) ---------- */
const store=window.__zStore({sb,uid:()=>UID,ping:async()=>(await fetch(SB_URL+'/auth/v1/health',{headers:{apikey:SB_KEY},cache:'no-store'})).ok});
const privacy=window.__zPrivacy({sb,store,uid:()=>UID,name:()=>USERNAME});
const db=privacy.guard(store.db);

/* ---------- Zero AI ---------- */
async function callZero(body){if(store.isOff()){flashMsg('Ο Zero θέλει ίντερνετ. Όλα τα άλλα δουλεύουν κανονικά.');throw new Error('offline')}await privacy.needAI();const {data:{session}}=await sb.auth.getSession();const r=await fetch(SB_URL+'/functions/v1/zero',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+(session&&session.access_token),apikey:SB_KEY},body:JSON.stringify(body)});let j={};try{j=await r.json()}catch(e){}
 if(!r.ok){const e=new Error(j.error||'error');e.code=j.error==='daily_limit'?'daily_limit':j.error==='month_cap'?'month_cap':j.error||('http_'+r.status);if(e.code==='daily_limit')flashMsg('Έφτασες τις 10 ερωτήσεις στον Zero για σήμερα. Τα λέμε αύριο 💪');if(e.code==='month_cap')flashMsg('Ο Zero ξεκουράζεται μέχρι τον επόμενο μήνα. Όλα τα άλλα δουλεύουν κανονικά.');throw e}return j}
function flashMsg(t){try{window.flash?window.flash(t):alert(t)}catch(e){}}
async function toB64(blob){const buf=new Uint8Array(await blob.arrayBuffer());let s='';for(let i=0;i<buf.length;i+=32768)s+=String.fromCharCode.apply(null,buf.subarray(i,i+32768));return btoa(s)}
async function sample(msgs,opt){opt=opt||{};const tools=opt.tools||[];let messages=msgs.map(m=>({role:m.role,content:m.content}));let text='',first=true,pre='',cont=0;
 for(let i=0;i<10;i++){const r=await callZero({messages,tools:tools.map(t=>({name:t.name,description:t.description,input_schema:t.inputSchema})),first,max_tokens:2500});first=false;
  const part=(r.content||[]).filter(b=>b.type==='text').map(b=>b.text).join('\n').trim();text=pre&&part?pre+' '+part:(pre||part);try{opt.onText&&opt.onText({text})}catch(e){}
  // Αν η απάντηση κόπηκε στο όριο μήκους, ζητάμε συνέχεια αντί να μείνει μισή (έως 2 φορές)
  if(r.stop_reason==='max_tokens'){if(cont>=2||!part){text=text.replace(/[^.!;·\n]*$/,'').trim()||text;break}cont++;pre=text.replace(/[^.!;·\n]*$/,'').trim()||text;text=pre;
   messages.push({role:'assistant',content:[{type:'text',text:pre}]});messages.push({role:'user',content:'Η απάντησή σου κόπηκε. Συνέχισε ακριβώς μετά την τελευταία ολοκληρωμένη πρόταση, χωρίς να επαναλάβεις τίποτα και χωρίς χαιρετισμό. Κλείσε σύντομα.'});continue}
  pre='';messages.push({role:'assistant',content:r.content});
  const tus=(r.content||[]).filter(b=>b.type==='tool_use');if(r.stop_reason!=='tool_use'||!tus.length)break;
  const res=[];for(const tu of tus){const t=tools.find(x=>x.name===tu.name);try{if(!t)throw new Error('άγνωστο εργαλείο');const out=await t.execute(tu.input||{});res.push({type:'tool_result',tool_use_id:tu.id,content:JSON.stringify(out===undefined?{ok:true}:out).slice(0,20000)})}catch(e){res.push({type:'tool_result',tool_use_id:tu.id,content:String(e&&e.message||e),is_error:true})}}
  messages.push({role:'user',content:res})}
 return{text}}
/* ---------- Ερωτήσεις πριν το σκανάρισμα πιάτου ----------
   Η κάμερα δεν βλέπει λάδι, σως και μέγεθος μερίδας. Ρωτάμε πριν φύγει η φωτογραφία,
   ώστε οι απαντήσεις να πάνε στην ίδια κλήση στον Zero (καμία έξτρα χρήση). */
let plateScan=false;
document.addEventListener('change',e=>{const t=e.target;if(t&&(t.id==='scanCam'||t.id==='scanGal')&&t.files&&t.files.length)plateScan=true},true);
const PLATE_Q=[
 {id:'por',q:'Πόση ήταν η μερίδα;',o:[['Μικρή','μικρή, περίπου 70% της κανονικής'],['Κανονική','κανονική'],['Μεγάλη','μεγάλη, περίπου 140% της κανονικής'],['Διπλή','διπλή, περίπου 200% της κανονικής']]},
 {id:'oil',q:'Πόσο λάδι ή βούτυρο έχει το πιάτο;',o:[['Καθόλου','καθόλου'],['1 κουταλιά','περίπου 1 κουταλιά της σούπας (14 γρ.)'],['2 κουταλιές','περίπου 2 κουταλιές της σούπας (28 γρ.)'],['3 και πάνω','3 κουταλιές της σούπας ή παραπάνω (42+ γρ.)']]},
 {id:'hid',q:'Έχει κάτι από αυτά;',multi:true,o:[['Τυρί','τυρί'],['Σως ή μαγιονέζα','σως ή μαγιονέζα'],['Μπεσαμέλ ή κρέμα','μπεσαμέλ ή κρέμα'],['Τηγανητό','είναι τηγανητό'],['Ζάχαρη ή μέλι','ζάχαρη ή μέλι']]},
 {id:'ate',q:'Πόσο έφαγες;',o:[['Όλο','όλο το πιάτο'],['Τα 3/4','τα 3/4 του πιάτου'],['Το μισό','το μισό πιάτο'],['Λίγο','περίπου το 1/4 του πιάτου']]},
 {id:'src',q:'Από πού είναι;',o:[['Σπιτικό','σπιτικό'],['Απ’ έξω','από εστιατόριο ή ντελίβερι']]}];
const PLATE_L={por:'Μερίδα',oil:'Λάδι ή βούτυρο σε όλο το πιάτο',hid:'Περιέχει επίσης',ate:'Έφαγε',src:'Προέλευση'};
function plateNote(a){const L=PLATE_Q.filter(q=>a[q.id]&&a[q.id].length).map(q=>'- '+PLATE_L[q.id]+': '+a[q.id].join(', '));
 if(a.txt)L.push('- Σημείωση του χρήστη για το φαγητό: '+JSON.stringify(a.txt));
 if(!L.length)return '';
 return '\n\nΟ χρήστης απάντησε για πράγματα που δεν φαίνονται στη φωτογραφία. Υπερισχύουν από ό,τι υποθέτεις εσύ από την εικόνα:\n'+L.join('\n')+'\nΟι ποσότητες μερίδας και λαδιού αφορούν ολόκληρο το πιάτο. Υπολόγισε ποσότητες, θερμίδες και μακροθρεπτικά ΜΟΝΟ για όσο έφαγε. Μέτρησε το λάδι ή το βούτυρο μία φορά, ως δικό του υλικό αν η απάντηση έχει λίστα υλικών. Όπου δεν απάντησε, κάνε λογική εκτίμηση. Κράτα ακριβώς τη μορφή JSON που ζητήθηκε.'}
function askPlate(){return new Promise(done=>{
 const d=document.createElement('dialog');if(!d.showModal)return done('');
 d.className='plQ';d.setAttribute('aria-labelledby','plQt');
 d.innerHTML='<form method="dialog"><h2 id="plQt" tabindex="-1" autofocus>Τι δεν βλέπει η κάμερα;</h2><p>Απάντησε όσα ξέρεις, τα άλλα άφησέ τα κενά.</p>'+PLATE_Q.map(q=>`<fieldset><legend>${q.q}</legend><div class="plO">${q.o.map((o,i)=>`<label><input type="${q.multi?'checkbox':'radio'}" name="${q.id}" value="${i}"><span>${o[0]}</span></label>`).join('')}</div></fieldset>`).join('')+'<label class="plT">Κάτι άλλο;<input class="in" name="txt" maxlength="160" autocomplete="off" placeholder="π.χ. 200 γρ. κοτόπουλο"></label><div class="plB"><button type="button" class="btn" data-skip>Παράλειψη</button><button class="btn hot" value="ok">Υπολόγισε</button></div></form>';
 const f=d.querySelector('form');
 // Δεύτερο πάτημα σε ήδη διαλεγμένη απάντηση την καθαρίζει
 let was=null;f.addEventListener('pointerdown',e=>{const l=e.target.closest('.plO label');const i=l&&l.querySelector('input[type=radio]');was=i&&i.checked?i:null});
 f.addEventListener('click',e=>{if(was&&e.target===was){was.checked=false;was=null}});
 d.querySelector('[data-skip]').onclick=()=>d.close('');
 d.addEventListener('close',()=>{let note='';if(d.returnValue==='ok'){const a={txt:f.elements.txt.value.trim()};PLATE_Q.forEach(q=>{a[q.id]=[...f.querySelectorAll(`input[name="${q.id}"]:checked`)].map(x=>q.o[+x.value][1])});note=plateNote(a)}d.remove();done(note)},{once:true});
 document.body.appendChild(d);d.showModal();d.scrollTop=0})}

sample.json=async function(msgs,opt){opt=opt||{};const m=msgs.map(x=>({role:x.role,content:x.content}));const last=m[m.length-1];
 if(plateScan&&opt.images&&opt.images.length){plateScan=false;last.content=String(last.content)+await askPlate()}
 let content=[{type:'text',text:String(last.content)+'\n\nΑπάντησε ΜΟΝΟ με έγκυρο JSON, χωρίς άλλο κείμενο.'}];
 if(opt.images&&opt.images.length){const imgs=[];for(const b of opt.images.slice(0,3))imgs.push({type:'image',source:{type:'base64',media_type:b.type||'image/jpeg',data:await toB64(b)}});content=[...imgs,...content]}
 last.content=content;const r=await callZero({messages:m,first:true,max_tokens:2000});const t=(r.content||[]).filter(b=>b.type==='text').map(b=>b.text).join('');
 const a=t.indexOf('{'),z=t.lastIndexOf('}');let data=null;try{data=JSON.parse(t.slice(a,z+1))}catch(e){}return{data}};
sample.limits=async()=>({images:true});

/* ---------- user / downloads ---------- */
const user={id:async()=>UID,me:async()=>({id:UID}),profiles:async ids=>{const o={};(ids||[]).forEach(i=>{if(i===UID)o[i]={name:USERNAME}});return o},can:async()=>true,canEdit:async()=>IS_ADMIN,isOwner:async()=>IS_ADMIN};
const downloads={save:async({filename,data})=>{const u=URL.createObjectURL(data instanceof Blob?data:new Blob([data]));const a=document.createElement('a');a.href=u;a.download=filename||'zero-fit';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)}};
window.claude={use:async n=>({db,user,sample,downloads}[n]||null)};

/* ---------- μέτρηση τεστ: μέρα χρήσης και πρόσκληση ---------- */
const INV='zinv';
(function(){try{const u=new URL(location.href),c=u.searchParams.get('i');if(!c)return;if(/^[a-z0-9]{10}$/i.test(c))localStorage.setItem(INV,c.toLowerCase());u.searchParams.delete('i');history.replaceState(null,'',u.pathname+u.search+u.hash)}catch(e){}})();
const invGet=()=>{try{return localStorage.getItem(INV)||''}catch(e){return''}};
let pinged='';
async function ping(){const d=new Date().toLocaleDateString('en-CA',{timeZone:'Europe/Athens'});if(!UID||pinged===d)return;pinged=d;try{const {error}=await sb.rpc('zf_ping');if(error)pinged=''}catch(e){pinged=''}}
async function claimInvite(){const c=invGet();if(!c)return;try{const {error}=await sb.rpc('zf_claim_invite',{p_code:c});if(!error)localStorage.removeItem(INV)}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')ping()});
function usageNotice(){try{if(localStorage.getItem('zusage')||document.getElementById('zUse'))return;const n=document.createElement('div');n.id='zUse';n.setAttribute('role','status');
 n.style.cssText='position:fixed;left:12px;right:12px;bottom:calc(84px + env(safe-area-inset-bottom));z-index:9990;max-width:496px;margin:0 auto;background:#fff;color:#111;border:3px solid #111;border-radius:14px;padding:10px 12px;font:14px/1.4 system-ui,-apple-system,sans-serif;display:flex;gap:10px;align-items:center;box-shadow:3px 3px 0 #111';
 n.innerHTML='<span style="flex:1">Κρατάμε ποιες μέρες ανοίγεις την εφαρμογή και ποιος σε κάλεσε, για να δούμε αν αξίζει να συνεχίσει.</span><button style="font:inherit;font-weight:800;padding:9px 12px;border:2px solid #111;border-radius:12px;background:#ffd23f;color:#111">Εντάξει</button>';
 n.querySelector('button').onclick=()=>{localStorage.setItem('zusage','1');n.remove()};document.body.appendChild(n)}catch(e){}}

/* ---------- σύνδεση ---------- */
function loginUI(msg){let el=document.getElementById('zLogin');if(!el){el=document.createElement('div');el.id='zLogin';document.body.appendChild(el)}
 el.innerHTML=`<div class="zlBox"><img src="fx/jarvis.webp" alt="" class="zlAv"><div class="zlLogo">ZERO<b>FIT</b></div><p class="zlSub">Η προπόνηση της παρέας 💪</p>
 <div class="zlTabs"><button data-zt="in" class="on">Έχω λογαριασμό</button><button data-zt="up">Είμαι νέος</button></div>
 <form id="zlF"><input id="zlN" autocomplete="username" maxlength="20" placeholder="Όνομα χρήστη (π.χ. Νίκος)" required><input id="zlP" type="password" autocomplete="current-password" minlength="6" placeholder="Κωδικός (τουλάχιστον 6)" required><input id="zlP2" type="password" autocomplete="new-password" minlength="6" placeholder="Ξανά ο κωδικός" hidden><input id="zlI" maxlength="10" autocomplete="off" autocapitalize="none" placeholder="Κωδικός πρόσκλησης (αν έχεις)" hidden><button class="zlGo" id="zlGo">Μπες</button></form>
 <button class="zlLink" id="zlForgot">Ξέχασα τα στοιχεία μου</button>
 <p class="zlMsg" id="zlM">${msg?esc(msg):''}</p><p class="zlNote">Το όνομα χρήστη φαίνεται στην κατάταξη. Τον κωδικό θα τον χρειαστείς αν μπεις από άλλη συσκευή.</p><p class="zlFree">Δωρεάν και χωρίς όρια σε προπονήσεις, ασκήσεις και ιστορικό.</p><button class="zlLink" id="zlPriv">Τι κρατάμε για σένα</button></div>`;document.getElementById('zlPriv').onclick=()=>privacy.info();
 document.getElementById('zlI').value=invGet();document.getElementById('zlForgot').onclick=forgotUI;
 let mode='in';el.querySelectorAll('[data-zt]').forEach(b=>b.onclick=()=>{mode=b.dataset.zt;el.querySelectorAll('[data-zt]').forEach(x=>x.classList.toggle('on',x===b));document.getElementById('zlP2').hidden=mode!=='up';document.getElementById('zlI').hidden=mode!=='up';document.getElementById('zlGo').textContent=mode==='up'?'Φτιάξε λογαριασμό':'Μπες';document.getElementById('zlP').autocomplete=mode==='up'?'new-password':'current-password'});
 document.getElementById('zlF').onsubmit=async e=>{e.preventDefault();const n=document.getElementById('zlN').value.trim(),p=document.getElementById('zlP').value,m=document.getElementById('zlM'),go=document.getElementById('zlGo');
  if(n.length<2)return m.textContent='Γράψε όνομα χρήστη.';if(p.length<6)return m.textContent='Ο κωδικός θέλει τουλάχιστον 6 χαρακτήρες.';
  go.disabled=true;m.textContent='Ένα λεπτό…';const email=await mailOf(n);
  try{if(mode==='up'){if(p!==document.getElementById('zlP2').value){go.disabled=false;return m.textContent='Οι δύο κωδικοί δεν είναι ίδιοι.'}
    const rr=await fetch(SB_URL+'/functions/v1/signup',{method:'POST',headers:{'Content-Type':'application/json',apikey:SB_KEY},body:JSON.stringify({email,password:p,username:n})});const jj=await rr.json().catch(()=>({}));if(!rr.ok)throw new Error(jj.error==='exists'?'already registered':(jj.detail||jj.error||'signup failed'));const r=await sb.auth.signInWithPassword({email,password:p});if(r.error)throw r.error;
    const ic=document.getElementById('zlI').value.trim().toLowerCase();try{ic?localStorage.setItem(INV,ic):localStorage.removeItem(INV)}catch(e){}await claimInvite()}
   else{const {error}=await sb.auth.signInWithPassword({email,password:p});if(error)throw error}
   start()}catch(err){go.disabled=false;const s=String(err&&err.message||err);m.textContent=/already registered|exists/i.test(s)?'Αυτό το όνομα υπάρχει ήδη. Διάλεξε άλλο ή πάτα «Έχω λογαριασμό».':/Invalid login/i.test(s)?'Λάθος όνομα ή κωδικός. Αν είσαι καινούριος, πάτα «Είμαι νέος».':'Κάτι δεν πήγε καλά: '+s}};
}
/* ---------- ξέχασα τα στοιχεία μου ---------- */
async function recover(body){const r=await fetch(SB_URL+'/functions/v1/recover',{method:'POST',headers:{'Content-Type':'application/json',apikey:SB_KEY},body:JSON.stringify(body)});const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||('http_'+r.status));return j}
function loginBox(html){let el=document.getElementById('zLogin');if(!el){el=document.createElement('div');el.id='zLogin';document.body.appendChild(el)}el.innerHTML=`<div class="zlBox"><div class="zlLogo">ZERO<b>FIT</b></div>${html}</div>`;return el}
function forgotUI(){const el=loginBox(`<p class="zlSub">Τι ξέχασες;</p>
 <div class="zlTabs three"><button data-k="password" class="on" aria-pressed="true">Κωδικό</button><button data-k="username" aria-pressed="false">Όνομα χρήστη</button><button data-k="both" aria-pressed="false">Και τα δύο</button></div>
 <form id="zlF"><input id="zfU" autocomplete="username" maxlength="20" placeholder="Όνομα χρήστη" aria-label="Όνομα χρήστη" required><input id="zfW" autocomplete="name" maxlength="60" minlength="2" placeholder="Ποιος είσαι (ονοματεπώνυμο)" aria-label="Ονοματεπώνυμο" required><input id="zfC" maxlength="80" minlength="3" placeholder="Κινητό ή Instagram" aria-label="Κινητό ή Instagram" required><button class="zlGo" id="zlGo">Στείλε αίτημα</button></form>
 <p class="zlMsg" id="zlM" role="status"></p><p class="zlNote">Το αίτημα πάει στον διαχειριστή και θα σου απαντήσει εκεί που έγραψες. Μη γράψεις πουθενά τον κωδικό σου.</p><button class="zlLink" id="zlBack">Πίσω στη σύνδεση</button>`);
 let kind='password';const U=el.querySelector('#zfU');
 el.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{kind=b.dataset.k;el.querySelectorAll('[data-k]').forEach(x=>{x.classList.toggle('on',x===b);x.setAttribute('aria-pressed',x===b)});U.hidden=U.disabled=kind!=='password'});
 el.querySelector('#zlBack').onclick=()=>loginUI();
 el.querySelector('#zlF').onsubmit=async e=>{e.preventDefault();const go=el.querySelector('#zlGo'),m=el.querySelector('#zlM');go.disabled=true;m.textContent='Στέλνω…';
  try{await recover({action:'request',kind,username:U.value,who:el.querySelector('#zfW').value,contact:el.querySelector('#zfC').value});
   loginBox('<p class="zlSub" role="status">Το αίτημα έφυγε ✅</p><p>Θα σου απαντήσει ο διαχειριστής. Αν ξέχασες τον κωδικό, θα πάρεις έναν σύνδεσμο για να βάλεις καινούριο.</p><button class="zlGo" id="zlBack">Εντάξει</button>').querySelector('#zlBack').onclick=()=>loginUI()}
  catch(x){go.disabled=false;m.textContent=x.message==='too_many'?'Έχουν σταλεί πολλά αιτήματα. Δοκίμασε ξανά σε μία ώρα.':x.message==='bad_input'?'Συμπλήρωσε όλα τα πεδία.':'Δεν στάλθηκε. Έλεγξε τη σύνδεσή σου και ξαναδοκίμασε.'}}}
function resetUI(token){const el=loginBox(`<p class="zlSub">Βάλε καινούριο κωδικό</p>
 <form id="zlF"><input id="zrP" type="password" autocomplete="new-password" minlength="6" maxlength="72" placeholder="Νέος κωδικός (τουλάχιστον 6)" aria-label="Νέος κωδικός" required><input id="zrP2" type="password" autocomplete="new-password" minlength="6" maxlength="72" placeholder="Ξανά ο κωδικός" aria-label="Ξανά ο κωδικός" required><button class="zlGo" id="zlGo">Αποθήκευση</button></form><p class="zlMsg" id="zlM" role="status"></p><button class="zlLink" id="zlBack">Πίσω στη σύνδεση</button>`);
 const leave=()=>{history.replaceState(null,'','/');start()};
 el.querySelector('#zlBack').onclick=leave;
 el.querySelector('#zlF').onsubmit=async e=>{e.preventDefault();const p=el.querySelector('#zrP').value,go=el.querySelector('#zlGo'),m=el.querySelector('#zlM');
  if(p!==el.querySelector('#zrP2').value)return m.textContent='Οι δύο κωδικοί δεν είναι ίδιοι.';
  go.disabled=true;m.textContent='Ένα λεπτό…';
  try{const r=await recover({action:'reset',token,password:p});history.replaceState(null,'','/');await sb.auth.signInWithPassword({email:r.email,password:p});
   loginBox(`<p class="zlSub" role="status">Έτοιμος ✅</p><p>Το όνομα χρήστη σου είναι <b>${esc(r.username)}</b>.</p><p class="zlNote">Αν έχεις το Zero Fit στην οθόνη Αφετηρίας, άνοιξέ το από εκεί και μπες με αυτό το όνομα και τον νέο κωδικό.</p><button class="zlGo" id="zlBack" style="margin-top:14px">Μπες</button>`).querySelector('#zlBack').onclick=leave}
  catch(x){go.disabled=false;m.textContent=x.message==='bad_token'?'Ο σύνδεσμος έληξε ή έχει χρησιμοποιηθεί. Ζήτα καινούριο.':'Δεν άλλαξε ο κωδικός. Ξαναδοκίμασε.'}}}
/* ειδοποίηση μέσα στην εφαρμογή, για την περίπτωση που δεν φανεί το push */
async function recoveryNotice(){if(!IS_ADMIN)return;const {data}=await sb.rpc('zf_recovery_list');const n=data?data.requests.length:0,k=await window.__zeroNewMsgs();let b=document.getElementById('zRec');
 if(!n&&!k){if(b)b.remove();return}
 if(!b){b=document.createElement('button');b.id='zRec';b.onclick=()=>{b.remove();window.__zeroAdmin()};document.body.appendChild(b)}
 b.textContent=[n&&(n===1?'🔑 1 αίτημα για στοιχεία σύνδεσης':`🔑 ${n} αιτήματα για στοιχεία σύνδεσης`),k&&(k===1?'✉️ 1 νέο μήνυμα':`✉️ ${k} νέα μηνύματα`)].filter(Boolean).join(' · ')}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')recoveryNotice()});
const resetToken=()=>(/^#r=([0-9a-f]{64})$/.exec(location.hash)||[])[1];
addEventListener('hashchange',()=>{if(resetToken())location.reload()});
/* Χωρίς σήμα το getSession προσπαθεί να ανανεώσει το κλειδί και αργεί. Τότε μένουμε στον χρήστη που ήταν ήδη μέσα */
async function sessionNow(){const kept=()=>{try{const s=JSON.parse(localStorage.getItem('sb-'+new URL(SB_URL).hostname.split('.')[0]+'-auth-token'));return s&&s.user?s:null}catch(e){return null}};
 if(store.isOff())return kept();
 try{const {data:{session},error}=await window.__zStore.limit(sb.auth.getSession(),6000);if(session||!error)return session;
  if(/fetch|network|Retryable/i.test(error.name+' '+error.message)){store.setOff(true);return kept()}return null}
 catch(e){if(!e.__net)throw e;store.setOff(true);return kept()}}
/* μικρή ταμπέλα για το σήμα */
function netBar(s){let b=document.getElementById('zNet');const n=s.pending,al=n===1?'1 αλλαγή':n+' αλλαγές';
 const t=s.off?'📴 Χωρίς σήμα. '+(n?al+(n===1?' κρατιέται':' κρατιούνται')+' στη συσκευή.':'Γράφε κανονικά, δεν χάνεται τίποτα.'):s.failed?'⚠️ Δεν ανέβηκε '+al+'. Πάτα να ξαναδοκιμάσω.':n?'⬆️ Ανεβάζω '+al+'…':'';
 if(!t||!UID||document.getElementById('zLogin')){if(b)b.remove();return}
 if(!b){b=document.createElement('button');b.id='zNet';b.setAttribute('role','status');b.onclick=()=>store.probe();document.body.appendChild(b)}b.textContent=t}
store.watch(netBar);
/* αφού φορτώσουν όλα, ο service worker φυλάει ό,τι χρειάζεται για να ανοίγει χωρίς σήμα */
function warm(){if(!('serviceWorker' in navigator)||store.isOff())return;navigator.serviceWorker.ready.then(r=>r.active&&r.active.postMessage({t:'warm',v:window.__ZV,urls:[...new Set([...performance.getEntriesByType('resource').map(x=>x.name),location.origin+'/manifest.json',location.origin+'/icon-192.png'])].filter(u=>/^https?:/.test(u))}))}
async function start(){const rt=resetToken();if(rt){resetUI(rt);return}
 const session=await sessionNow();if(!session){loginUI(store.isOff()?'Δεν υπάρχει σύνδεση. Για να μπεις πρώτη φορά χρειάζεται ίντερνετ.':'');return}
 UID=session.user.id;USERNAME=(session.user.user_metadata&&session.user.user_metadata.username)||'';
 const AK='zadm:'+UID;try{IS_ADMIN=localStorage.getItem(AK)==='1'}catch(e){}
 /* χωρίς σήμα κρατάμε την τελευταία απάντηση. Αφορά μόνο το τι δείχνει η οθόνη, τα δικαιώματα τα ελέγχει ο server */
 if(!store.isOff())try{const {data,error}=await window.__zStore.limit(sb.from('admins').select('user_id').eq('user_id',UID).maybeSingle(),8000);if(!error){IS_ADMIN=!!data;localStorage.setItem(AK,IS_ADMIN?'1':'0')}}catch(e){if(e.__net)store.setOff(true)}
 if(!store.isOff())await store.flush();
 await privacy.gate();
 window.__ZERO_HIS=IS_ADMIN?UID:'-';window.__ZERO_ADMIN=IS_ADMIN;window.__ZERO_APP=true;window.__zeroLogout=async()=>{await store.probe();if(store.state().pending&&!confirm('Έχεις αλλαγές που δεν έχουν ανέβει ακόμα και θα χαθούν. Να βγεις;'))return;await store.wipe();localStorage.removeItem(AK);await sb.auth.signOut({scope:'local'}).catch(()=>{});location.reload()};
 const l=document.getElementById('zLogin');if(l)l.remove();
 ping();usageNotice();recoveryNotice();
 const s=document.createElement('script');s.src='app.js?v='+(window.__ZV||'1');s.onload=()=>setTimeout(warm,4000);document.body.appendChild(s)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
/* τράβα προς τα κάτω για ανανέωση */
(function(){let y0=null,d=0,el=null;
 const ind=()=>{if(el)return el;el=document.createElement('div');el.id='zPull';el.style.cssText='position:fixed;left:50%;top:0;z-index:9998;transform:translate(-50%,-60px);width:44px;height:44px;border-radius:50%;background:#ffd23f;border:3px solid #111;display:grid;place-items:center;font:900 22px system-ui;transition:transform .15s';el.textContent='↻';document.body.appendChild(el);return el};
 addEventListener('touchstart',e=>{if(scrollY<=0&&!document.getElementById('zLogin')&&e.touches.length===1){y0=e.touches[0].clientY;d=0}else y0=null},{passive:true});
 addEventListener('touchmove',e=>{if(y0==null)return;d=Math.max(0,e.touches[0].clientY-y0);if(scrollY>0){y0=null;d=0}const i=ind();i.style.transition='none';i.style.transform=`translate(-50%,${Math.min(d,110)-60}px) rotate(${d*3}deg)`;i.style.background=d>90?'#e8262d':'#ffd23f';i.style.color=d>90?'#fff':'#111'},{passive:true});
 addEventListener('touchend',()=>{if(y0==null)return;const i=ind();i.style.transition='transform .15s';if(d>90){i.style.transform='translate(-50%,40px)';i.animate([{rotate:'0deg'},{rotate:'360deg'}],{duration:600,iterations:Infinity});setTimeout(()=>location.reload(),250)}else i.style.transform='translate(-50%,-60px)';y0=null;d=0});
 window.__zeroRefresh=()=>location.reload();
})();
/* ---------- Ρυθμίσεις: ειδοποιήσεις, τι κρατάμε, διαγραφή ---------- */
(function(){
const SB='https://epvpsqebeyvibfqgrrnc.supabase.co/functions/v1/';
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const ios=/iPhone|iPad|iPod/.test(navigator.userAgent);
async function tok(){const {data:{session}}=await window.__sb.auth.getSession();return session&&session.access_token}
async function call(fn,body){const t=await tok();const r=await fetch(SB+fn,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+t},body:JSON.stringify(body)});let j={};try{j=await r.json()}catch(e){}if(!r.ok)throw new Error(j.error||('http_'+r.status));return j}
const b64u=s=>{const p='='.repeat((4-s.length%4)%4);const b=atob((s+p).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(b,c=>c.charCodeAt(0))};
const PK='zpref';const prefs=()=>{let p;try{p=JSON.parse(localStorage.getItem(PK))}catch(e){}return Object.assign({sup:true,train:true,social:true},p||{})};
async function curSub(){if(!('serviceWorker' in navigator)||!('PushManager' in window))return null;const reg=await navigator.serviceWorker.getRegistration('/');return reg?reg.pushManager.getSubscription():null}
async function swReady(){await navigator.serviceWorker.register('/sw.js');return Promise.race([navigator.serviceWorker.ready,new Promise((_,j)=>setTimeout(()=>j(new Error('sw')),8000))])}
async function enable(){
 if(!('Notification' in window)||!('PushManager' in window))throw new Error(ios&&!standalone()?'home':'nosupport');
 const perm=await Notification.requestPermission();if(perm!=='granted')throw new Error('denied');
 const reg=await swReady();const {key}=await (await fetch(SB+'push')).json();
 let sub=await reg.pushManager.getSubscription();if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64u(key)});
 await call('push',{action:'subscribe',sub:sub.toJSON(),prefs:prefs()});
}
async function disable(){const s=await curSub();if(s)await s.unsubscribe().catch(()=>{});await call('push',{action:'off'}).catch(()=>{})}
const css=`#zSet{position:fixed;inset:0;z-index:9997;background:rgba(0,0,0,.55);display:grid;place-items:end center}
#zSet .zs{width:min(520px,100%);max-height:88vh;overflow:auto;background:#fff;border:3px solid #111;border-radius:22px 22px 0 0;padding:18px 18px calc(18px + env(safe-area-inset-bottom));font:15px/1.45 system-ui,-apple-system,sans-serif;color:#111}
#zSet h3{margin:4px 0 10px;font-size:20px}#zSet h4{margin:16px 0 6px;font-size:16px}
#zSet .zb{font:inherit;font-weight:800;padding:11px 14px;border:2px solid #111;border-radius:12px;background:#ffd23f;margin:4px 6px 4px 0}
#zSet .zb.red{background:#e8262d;color:#fff}#zSet .zb.gh{background:#fff}
#zSet .zn{font-size:13px;opacity:.75}#zSet label{display:flex;gap:8px;align-items:center;margin:6px 0}#zSet input[type=checkbox]{width:20px;height:20px}
#zSet input[type=text]{font:inherit;padding:10px;border:2px solid #111;border-radius:10px;width:100%;box-sizing:border-box;margin:6px 0}
#zSet ul{margin:6px 0;padding-left:20px}#zSet .zm{font-weight:700;min-height:1.2em;margin:6px 0}`;
function open(tab){let el=document.getElementById('zSet');if(el)el.remove();if(!document.getElementById('zSetCss')){const s=document.createElement('style');s.id='zSetCss';s.textContent=css;document.head.appendChild(s)}
 el=document.createElement('div');el.id='zSet';el.innerHTML=`<div class="zs"><div style="display:flex;justify-content:space-between;align-items:center"><h3>⚙️ Ρυθμίσεις</h3><button class="zb gh" data-x>✕</button></div>
 ${window.__ZERO_ADMIN?'<p><button class="zb" data-adm>👑 Πίνακας διαχειριστή</button></p>':''}<h4>🤝 Κάλεσε φίλο</h4><p class="zn">Στείλε το δικό σου link. Έτσι ξέρουμε ότι ήρθε από σένα.</p><button class="zb" id="zsInv">Στείλε πρόσκληση</button><p class="zm" id="zsIM" role="status"></p>
 <h4>🔔 Ειδοποιήσεις</h4><div id="zsN"></div>
 <label><input type="checkbox" id="zsT"> Η προπόνηση της ημέρας (09:30)</label>
 <label><input type="checkbox" id="zsS"> Τα συμπληρώματα στην ώρα τους</label>
 <label><input type="checkbox" id="zsC"> Η παρέα: αντιδράσεις, σχόλια, «σε πέρασε ο τάδε»</label>
 <p class="zm" id="zsM"></p>
 <h4>🔒 Τα δεδομένα σου</h4><p class="zn">Τι κρατάμε, σε τι έχεις συμφωνήσει, και πώς το αλλάζεις.</p>
 <button class="zb gh" id="zsPriv">Τι κρατάμε</button><button class="zb gh" id="zsCon">Οι άδειές μου</button><button class="zb" id="zsExp">Κατέβασε τα δεδομένα μου</button><p class="zm" id="zsEM" role="status"></p>
 <p class="zn">Το Zero Fit είναι δωρεάν, χωρίς όριο σε προπονήσεις, ασκήσεις και ιστορικό. Μόνο ο Zero έχει όριο, 10 ερωτήσεις τη μέρα.</p>
 <h4>🗑️ Διαγραφή λογαριασμού</h4><p class="zn">Σβήνει για πάντα τον λογαριασμό και όλα σου τα δεδομένα. Δεν γυρίζει πίσω. Γράψε <b>ΔΙΑΓΡΑΦΗ</b> για να ενεργοποιηθεί το κουμπί.</p>
 <input type="text" id="zsD" placeholder="ΔΙΑΓΡΑΦΗ" autocomplete="off"><button class="zb red" id="zsDel" disabled>Διαγραφή για πάντα</button><p class="zm" id="zsDM"></p></div>`;
 document.body.appendChild(el);el.onclick=e=>{if(e.target===el||e.target.dataset.x!=null)el.remove()};const ab=el.querySelector('[data-adm]');if(ab)ab.onclick=()=>{el.remove();window.__zeroAdmin()};
 window.__zeroPrivacy.bind(el);
 el.querySelector('#zsInv').onclick=async()=>{const IM=el.querySelector('#zsIM');IM.textContent='Ένα λεπτό…';
  const {data:code,error}=await window.__sb.rpc('zf_invite_code');if(error||!code){IM.textContent='Δεν βγήκε το link. Δοκίμασε ξανά σε λίγο.';return}
  const url=location.origin+'/?i='+code;IM.textContent='Κωδικός: '+code;
  if(navigator.share){try{await navigator.share({title:'Zero Fit',text:'Έλα στο Zero Fit. Αν σου ζητήσει κωδικό πρόσκλησης: '+code,url});return}catch(e){if(e.name==='AbortError')return}}
  try{await navigator.clipboard.writeText(url);IM.textContent='Το link αντιγράφηκε. Κωδικός: '+code}catch(e){IM.textContent=url}};
 const p=prefs();el.querySelector('#zsT').checked=p.train;el.querySelector('#zsS').checked=p.sup;el.querySelector('#zsC').checked=p.social;
 const M=el.querySelector('#zsM'),N=el.querySelector('#zsN');
 const saveP=async()=>{const np={train:el.querySelector('#zsT').checked,sup:el.querySelector('#zsS').checked,social:el.querySelector('#zsC').checked};localStorage.setItem(PK,JSON.stringify(np));if(await curSub())await call('push',{action:'prefs',prefs:np}).catch(()=>{});M.textContent='Αποθηκεύτηκε.'};
 el.querySelector('#zsT').onchange=saveP;el.querySelector('#zsC').onchange=saveP;el.querySelector('#zsS').onchange=saveP;
 const err=e=>{const m=String(e&&e.message||e);M.textContent=m==='home'?'Στο iPhone οι ειδοποιήσεις δουλεύουν μόνο όταν η εφαρμογή είναι στην οθόνη Αφετηρίας: Safari → Κοινή χρήση → «Προσθήκη στην οθόνη Αφετηρίας», και άνοιξέ την από εκεί.':m==='denied'?'Τις έχεις μπλοκάρει. Άνοιξε Ρυθμίσεις iPhone → Ειδοποιήσεις → Zero Fit → Να επιτρέπονται.':m==='nosupport'?'Αυτή η συσκευή δεν υποστηρίζει ειδοποιήσεις από εφαρμογές web.':'Κάτι δεν πήγε καλά: '+m};
 const paint=async()=>{const s=await curSub().catch(()=>null);const on=!!s&&Notification.permission==='granted';
  N.innerHTML=on?'<p>Είναι <b>ενεργές</b> σε αυτή τη συσκευή.</p><button class="zb" id="zsTest">Στείλε δοκιμαστική</button><button class="zb gh" id="zsOff">Απενεργοποίηση</button>':'<p>Είναι <b>κλειστές</b>.'+(ios&&!standalone()?' Πρώτα βάλε την εφαρμογή στην οθόνη Αφετηρίας.':'')+'</p><button class="zb" id="zsOn">Ενεργοποίηση</button>';
  const on1=N.querySelector('#zsOn');if(on1)on1.onclick=async()=>{M.textContent='Ένα λεπτό…';try{await enable();M.textContent='Έτοιμο! Θα έρθουν στην ώρα τους.';paint()}catch(e){err(e)}};
  const t=N.querySelector('#zsTest');if(t)t.onclick=async()=>{M.textContent='Στέλνω…';try{const r=await call('push',{action:'test'});M.textContent=r.sent?'Στάλθηκε. Αν δεν ήρθε σε λίγα δευτερόλεπτα, κλείσε την εφαρμογή και ξαναδοκίμασε.':'Δεν βρέθηκε συσκευή. Πάτα Απενεργοποίηση και ξανά Ενεργοποίηση.'}catch(e){err(e)}};
  const o=N.querySelector('#zsOff');if(o)o.onclick=async()=>{await disable();M.textContent='Απενεργοποιήθηκαν.';paint()}};
 paint();
 const D=el.querySelector('#zsD'),B=el.querySelector('#zsDel'),DM=el.querySelector('#zsDM');
 D.oninput=()=>B.disabled=D.value.trim()!=='ΔΙΑΓΡΑΦΗ';
 B.onclick=async()=>{if(!confirm('Σίγουρα; Θα σβηστούν όλα και δεν γυρίζουν πίσω.'))return;B.disabled=true;DM.textContent='Σβήνω…';
  try{await disable().catch(()=>{});await call('delete-account',{confirm:'ΔΙΑΓΡΑΦΗ'});Object.keys(localStorage).filter(k=>/^(jf|zpref|zadm|sb-)/.test(k)).forEach(k=>localStorage.removeItem(k));await window.__zeroPrivacy.wipe();await window.__sb.auth.signOut().catch(()=>{});DM.textContent='Ο λογαριασμός σβήστηκε.';setTimeout(()=>location.reload(),1200)}
  catch(e){B.disabled=false;DM.textContent=String(e.message)==='admin'?'Ο λογαριασμός του διαχειριστή δεν σβήνεται από εδώ.':'Δεν σβήστηκε: '+e.message}};
}
window.__zeroSettings=open;
})();
/* ---------- Παρέα, Φωτογραφίες, Διαχειριστής ---------- */
(function(){
const FN='https://epvpsqebeyvibfqgrrnc.supabase.co/functions/v1/';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sb=()=>window.__sb;
async function tok(){const {data:{session}}=await sb().auth.getSession();return session&&session.access_token}
async function fn(name,body){const r=await fetch(FN+name,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+await tok()},body:JSON.stringify(body)});const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||('http_'+r.status));return j}
const css=`.zP{position:fixed;inset:0;z-index:9996;background:rgba(0,0,0,.55);display:grid;place-items:end center}
.zP .zs{width:min(560px,100%);height:min(92vh,900px);overflow:auto;background:#fff6dc;border:3px solid #111;border-radius:22px 22px 0 0;padding:16px 14px calc(16px + env(safe-area-inset-bottom));font:15px/1.4 system-ui,-apple-system,sans-serif;color:#111}
.zP h3{margin:2px 0 8px;font-size:21px}.zP h4{margin:14px 0 6px;font-size:16px}
.zP .hd{display:flex;justify-content:space-between;align-items:center;position:sticky;top:-16px;background:#fff6dc;padding:4px 0 6px;z-index:2}
.zP .zb{font:inherit;font-weight:800;padding:9px 12px;border:2px solid #111;border-radius:12px;background:#ffd23f}.zP .gh{background:#fff}.zP .red{background:#e8262d;color:#fff}
.zP .card{background:#fff;border:2px solid #111;border-radius:14px;padding:10px 12px;margin:8px 0;box-shadow:3px 3px 0 #111}
.zP .row{display:flex;gap:10px;align-items:center}.zP .av{width:38px;height:38px;border-radius:50%;border:2px solid #111;object-fit:cover;background:#ffd23f;flex:none}
.zP .mut{opacity:.65;font-size:13px}.zP .zpr{color:#c0262d;font-weight:900}
.zP .rx{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}.zP .rx button{font:inherit;padding:5px 9px;border:2px solid #111;border-radius:999px;background:#fff}.zP .rx button.on{background:#ffd23f}
.zP .cm{font-size:14px;margin:4px 0 0;padding-left:8px;border-left:3px solid #ffd23f}.zP .cin{display:flex;gap:6px;margin-top:6px}.zP .cin input{flex:1;font:inherit;padding:8px;border:2px solid #111;border-radius:10px;min-width:0}
.zP .bd{display:grid;grid-template-columns:28px 1fr auto;gap:8px;align-items:center;padding:6px 0;border-bottom:1px dashed #999}.zP .bd.me{font-weight:900}
.zP .gal{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.zP .gal div{position:relative}.zP .gal img{width:100%;aspect-ratio:3/4;object-fit:cover;border:2px solid #111;border-radius:10px;display:block}.zP .gal div.sel img{outline:4px solid #e8262d}
.zP .gal span{position:absolute;left:4px;bottom:4px;background:#111;color:#fff;font-size:11px;padding:1px 5px;border-radius:6px}
.zP .cmp{position:relative;width:100%;aspect-ratio:3/4;border:3px solid #111;border-radius:14px;overflow:hidden;background:#000}.zP .cmp img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.zP .cmp .top{clip-path:inset(0 50% 0 0)}
.zP .cmp input{position:absolute;left:0;right:0;bottom:10px;width:90%;margin:0 5%}.zP .cmp b{position:absolute;top:8px;background:#111;color:#fff;font-size:12px;padding:2px 6px;border-radius:6px}
.zP table{width:100%;border-collapse:collapse;font-size:13px}.zP td,.zP th{padding:6px 4px;border-bottom:1px solid #ddd;text-align:left}`;
function panel(id,title){if(!document.getElementById('zPcss')){const s=document.createElement('style');s.id='zPcss';s.textContent=css;document.head.appendChild(s)}
 let el=document.getElementById(id);if(el)el.remove();el=document.createElement('div');el.id=id;el.className='zP';
 el.innerHTML=`<div class="zs"><div class="hd"><h3>${title}</h3><button class="zb gh" data-x aria-label="Κλείσιμο">✕</button></div><div class="bdy">Φορτώνει…</div></div>`;
 document.body.appendChild(el);el.addEventListener('click',e=>{if(e.target===el||e.target.closest('[data-x]'))el.remove()});return el.querySelector('.bdy')}
const avImg=av=>`<img class="av" src="fx/av/${esc(av||'zero')}1.webp" onerror="this.src='fx/jarvis.webp'" alt="">`;
const dd=d=>{const [y,m,x]=d.split('-');return `${+x}/${+m}`};
const kg=n=>Number(n||0).toLocaleString('el-GR');
const EM=['🔥','💪','😂','💀'];

/* --- Παρέα --- */
let ch=null;
async function openSocial(){const B=panel('zSoc','🔥 Η παρέα');
 const load=async()=>{let d;try{d=await fn('social',{action:'feed'})}catch(e){B.textContent='Δεν φόρτωσε: '+e.message;return}
  const ids=d.feed.map(f=>f.id);let soc=[];if(ids.length){const r=await sb().from('social').select('id,target,user_id,emoji,body,created_at').in('target',ids).order('created_at');soc=r.data||[]}
  const nm=u=>esc((d.names[u]||{}).name||'—'),me=d.me;
  const active=d.board.filter(b=>b.ton>0),myI=d.board.findIndex(b=>b.uid===me);
  let h=`<div class="card"><b>🏆 Πρόκληση βδομάδας: ποιος σηκώνει τους περισσότερους τόνους</b><div class="mut">Από Δευτέρα ${dd(d.week)}. Μετράνε τα σετ με κιλά × επαναλήψεις.</div>`;
  h+=d.board.slice(0,20).map((b,i)=>`<div class="bd ${b.uid===me?'me':''}"><span>${b.ton>0?(i===0?'🥇':i===1?'🥈':i===2?'🥉':i+1):'·'}</span><span class="row">${avImg((d.names[b.uid]||{}).av)} ${nm(b.uid)}${b.uid===me?' (εσύ)':''}</span><span>${b.ton?kg(b.ton)+' kg':'—'}<span class="mut"> · ${b.n} προπ.</span></span></div>`).join('');
  if(!active.length)h+='<p class="mut">Κανείς ακόμα αυτή τη βδομάδα. Πάρε την πρωτιά 💪</p>';
  h+='</div><h4>Τελευταία</h4>';
  if(!d.feed.length)h+='<p class="mut">Ακόμα τίποτα. Μόλις κάποιος γράψει προπόνηση, εμφανίζεται εδώ.</p>';
  for(const f of d.feed){const rs=soc.filter(s=>s.target===f.id),cms=rs.filter(s=>s.body);
   const cnt=e=>rs.filter(s=>s.emoji===e).length,mine=e=>rs.some(s=>s.emoji===e&&s.user_id===me);
   const what=f.type==='pr'?`<span class="zpr">🏅 Νέο ρεκόρ!</span> ${esc(f.ex)} · ${kg(f.kg)} kg × ${f.r}`:`${f.cardio&&!f.sets?'🏃 Cardio':'🏋️ '+esc(f.title)}${f.sets?` · ${f.sets} σετ · ${kg(f.ton)} kg`:''}`;
   h+=`<div class="card"><div class="row">${avImg((d.names[f.uid]||{}).av)}<div><b>${nm(f.uid)}</b> <span class="mut">${dd(f.day)}</span><div>${what}</div></div></div>
   <div class="rx">${EM.map(e=>`<button class="${mine(e)?'on':''}" data-rx="${esc(f.id)}" data-tu="${esc(f.uid)}" data-e="${e}">${e} ${cnt(e)||''}</button>`).join('')}</div>
   ${cms.map(c=>`<p class="cm"><b>${nm(c.user_id)}:</b> ${esc(c.body)}${c.user_id===me||d.admin?` <button class="lnk mut" data-del="${c.id}" style="border:0;background:none;text-decoration:underline">σβήσε</button>`:''}</p>`).join('')}
   <div class="cin"><input maxlength="280" placeholder="Γράψε κάτι… (τρολ επιτρέπεται 😄)" data-cin="${esc(f.id)}" data-tu="${esc(f.uid)}"><button class="zb" data-send="${esc(f.id)}">➤</button></div></div>`}
  B.innerHTML=h;
  B.querySelectorAll('[data-rx]').forEach(b=>b.onclick=async()=>{b.disabled=true;const t=b.dataset.rx,e=b.dataset.e;const ex=soc.find(s=>s.target===t&&s.emoji===e&&s.user_id===me);
   if(ex)await sb().from('social').delete().eq('id',ex.id);else await sb().from('social').insert({target:t,target_user:b.dataset.tu,emoji:e});load()});
  B.querySelectorAll('[data-send]').forEach(b=>b.onclick=async()=>{const i=B.querySelector(`[data-cin="${CSS.escape(b.dataset.send)}"]`);const v=i.value.trim();if(!v)return;b.disabled=true;await sb().from('social').insert({target:b.dataset.send,target_user:i.dataset.tu,body:v.slice(0,280)});load()});
  B.querySelectorAll('[data-del]').forEach(b=>b.onclick=async()=>{await sb().from('social').delete().eq('id',+b.dataset.del);load()});
 };
 await load();
 if(ch)sb().removeChannel(ch);ch=sb().channel('soc').on('postgres_changes',{event:'*',schema:'public',table:'social'},()=>{if(document.getElementById('zSoc')&&!document.activeElement?.dataset?.cin)load()}).subscribe();
}

/* --- Φωτογραφίες --- */
async function shrink(file){const img=await createImageBitmap(file);const s=Math.min(1,1280/Math.max(img.width,img.height));const c=document.createElement('canvas');c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);c.getContext('2d').drawImage(img,0,0,c.width,c.height);return new Promise(r=>c.toBlob(r,'image/jpeg',.85))}
async function openPhotos(){const B=panel('zPho','📸 Φωτογραφίες προόδου');const {data:{session}}=await sb().auth.getSession();const uid=session.user.id;let sel=[];
 const load=async()=>{const {data:list,error}=await sb().storage.from('photos').list(uid,{limit:200,sortBy:{column:'name',order:'desc'}});if(error){B.textContent='Δεν φόρτωσε: '+error.message;return}
  const files=(list||[]).filter(f=>/\.(jpe?g|png|webp)$/i.test(f.name));let urls={};
  if(files.length){const {data:s}=await sb().storage.from('photos').createSignedUrls(files.map(f=>uid+'/'+f.name),3600);(s||[]).forEach((x,i)=>urls[files[i].name]=x.signedUrl)}
  const dl=n=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(n);return m?`${+m[3]}/${+m[2]}/${m[1].slice(2)}`:''};
  let h=`<p class="mut">Μόνο εσύ τις βλέπεις. Τράβα με το ίδιο φως και την ίδια στάση για σωστή σύγκριση.</p><label class="zb" style="display:inline-block">➕ Νέα φωτογραφία<input type="file" accept="image/*" id="zPhIn" hidden></label> <span id="zPhM" class="mut"></span>`;
  if(files.length>=2)h+=`<p class="mut">Διάλεξε 2 για πριν/μετά.</p>`;
  h+=`<div id="zCmp"></div><div class="gal">${files.map(f=>`<div data-f="${esc(f.name)}" class="${sel.includes(f.name)?'sel':''}"><img src="${esc(urls[f.name]||'')}" alt="Φωτογραφία ${dl(f.name)}"><span>${dl(f.name)}</span></div>`).join('')}</div>`;
  if(!files.length)h+='<p class="mut">Καμία ακόμα. Βγάλε την πρώτη σήμερα: σε έναν μήνα θα χαίρεσαι που την έχεις.</p>';
  if(files.length)h+=`<p style="margin-top:12px"><button class="zb gh" id="zPhDel" ${sel.length?'':'disabled'}>🗑️ Σβήσε τις επιλεγμένες</button></p>`;
  B.innerHTML=h;
  const cmp=()=>{const C=B.querySelector('#zCmp');if(sel.length!==2){C.innerHTML='';return}const [a,b]=[...sel].sort();C.innerHTML=`<div class="cmp"><img src="${esc(urls[b])}" alt="Μετά"><img class="top" src="${esc(urls[a])}" alt="Πριν"><b style="left:8px">Πριν ${dl(a)}</b><b style="right:8px">Μετά ${dl(b)}</b><input type="range" min="0" max="100" value="50" aria-label="Σύγκριση"></div>`;
   const r=C.querySelector('input'),t=C.querySelector('.top');r.oninput=()=>t.style.clipPath=`inset(0 ${100-r.value}% 0 0)`};
  B.querySelectorAll('[data-f]').forEach(d=>d.onclick=()=>{const n=d.dataset.f;sel=sel.includes(n)?sel.filter(x=>x!==n):[...sel,n].slice(-2);B.querySelectorAll('[data-f]').forEach(x=>x.classList.toggle('sel',sel.includes(x.dataset.f)));const del=B.querySelector('#zPhDel');if(del)del.disabled=!sel.length;cmp()});
  cmp();
  const del=B.querySelector('#zPhDel');if(del)del.onclick=async()=>{if(!confirm('Να σβηστούν '+sel.length+' φωτογραφίες;'))return;await sb().storage.from('photos').remove(sel.map(n=>uid+'/'+n));sel=[];load()};
  B.querySelector('#zPhIn').onchange=async e=>{const f=e.target.files[0];if(!f)return;const M=B.querySelector('#zPhM');if(!await window.__zeroPrivacy.needHealth()){M.textContent='Δεν ανέβηκε, χρειάζεται η άδειά σου.';return}M.textContent='Ανεβαίνει…';
   try{const blob=await shrink(f);const d=new Date();const name=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}_${d.getTime()}.jpg`;
    const {error}=await sb().storage.from('photos').upload(uid+'/'+name,blob,{contentType:'image/jpeg'});if(error)throw error;load()}catch(x){M.textContent='Δεν ανέβηκε: '+(x.message||x)}};
 };load()}

/* --- Τεστ 4 εβδομάδων (στόχος: 8 σταθεροί, 3 νέοι από πρόσκληση) --- */
async function testCard(C){const {data:t,error}=await sb().rpc('zf_test_summary');if(error||!t){C.textContent='Το τεστ δεν φόρτωσε.';return}
 C.innerHTML=`<b>📊 Τεστ παρέας</b><div class="mut">${t.users} χρήστες χωρίς εσένα. Σταθερός: άνοιξε την εφαρμογή 3+ μέρες στη βδομάδα. Στόχος: 8.</div>
 ${t.weeks.length?`<table><tr><th>Βδομάδα από</th><th>Μπήκαν</th><th>Σταθεροί</th></tr>${t.weeks.map(w=>`<tr><td>${dd(w.week)}</td><td>${w.active}</td><td><b>${w.steady}</b></td></tr>`).join('')}</table>`:'<p class="mut">Δεν υπάρχει ακόμα μέτρηση.</p>'}
 <p style="margin:10px 0 0"><b>Από πρόσκληση: ${t.invited.length}</b> <span class="mut">Στόχος: 3 που δεν ξέρεις.</span></p>${t.invited.map(i=>`<div class="mut">${esc(i.name)}, από ${esc(i.by)}, ${dd(i.on)}</div>`).join('')}`}

/* --- Ποιοι μένουν: ανά μήνα εγγραφής, τι ποσοστό άνοιξε την εφαρμογή κάθε επόμενο μήνα --- */
async function cohortCard(C){const {data:t,error}=await sb().rpc('zf_cohorts');if(error||!Array.isArray(t)){C.textContent='Ο πίνακας ανά μήνα δεν φόρτωσε.';return}
 const M=['Ιαν','Φεβ','Μάρ','Απρ','Μάι','Ιούν','Ιούλ','Αύγ','Σεπ','Οκτ','Νοέ','Δεκ'],mx=Math.max(1,...t.map(r=>r.active.length));
 C.innerHTML=`<b>📅 Ποιοι μένουν</b><div class="mut">Από όσους γράφτηκαν κάθε μήνα, πόσοι άνοιξαν την εφαρμογή τους επόμενους. Μ0 είναι ο μήνας εγγραφής. Μετράει από 22/12/2026.</div>
 ${t.length?`<div style="overflow-x:auto"><table><tr><th>Γράφτηκαν</th><th>Άτομα</th>${Array.from({length:mx},(_,i)=>`<th>Μ${i}</th>`).join('')}</tr>${t.map(r=>`<tr><td>${M[+r.month.slice(5,7)-1]} ${r.month.slice(2,4)}</td><td>${r.size}</td>${r.active.map(a=>{const p=r.size?a/r.size:0;return `<td style="background:rgba(29,155,74,${(p*.6).toFixed(2)})"><b>${Math.round(p*100)}%</b></td>`}).join('')}</tr>`).join('')}</table></div>`:'<p class="mut">Δεν υπάρχει ακόμα μέτρηση.</p>'}`}

/* --- Αιτήματα «Ξέχασα τα στοιχεία μου» --- */
async function recoveryCard(C){const {data:t,error}=await sb().rpc('zf_recovery_list');if(error||!t){C.textContent='Τα αιτήματα σύνδεσης δεν φόρτωσαν.';return}
 if(!t.requests.length){C.innerHTML='<b>🔑 Ξέχασα τα στοιχεία μου</b><div class="mut">Κανένα ανοιχτό αίτημα.</div>';return}
 const K={password:'Ξέχασε τον κωδικό',username:'Ξέχασε το όνομα χρήστη',both:'Ξέχασε όνομα και κωδικό'},low=s=>String(s||'').trim().toLowerCase();
 C.innerHTML=`<b>🔑 Ξέχασαν τα στοιχεία τους (${t.requests.length})</b><div class="mut">Πριν στείλεις κάτι, σιγουρέψου ότι είναι όντως αυτός: απάντησε σε κινητό ή λογαριασμό που ήδη ξέρεις.</div>${t.requests.map(r=>`<div data-req="${r.id}" style="border-top:2px dashed #999;margin-top:10px;padding-top:10px"><b>${esc(r.who)}</b> · ${K[r.kind]}<div>📞 ${esc(r.contact)}</div>${r.username?`<div class="mut">Έγραψε όνομα χρήστη: ${esc(r.username)}</div>`:''}
 <select aria-label="Λογαριασμός" style="font:inherit;font-size:16px;width:100%;padding:9px;border:2px solid #111;border-radius:10px;background:#fff;margin:8px 0"><option value="">Διάλεξε τον λογαριασμό του…</option>${t.users.map(u=>`<option value="${u.uid}"${r.username&&low(u.user)===low(r.username)?' selected':''}>${esc(u.user)}</option>`).join('')}</select>
 <div style="display:flex;gap:6px;flex-wrap:wrap">${r.kind!=='password'?'<button class="zb gh" data-a="name">Δώσε όνομα</button>':''}${r.kind!=='username'?'<button class="zb" data-a="link">Σύνδεσμος για νέο κωδικό</button>':''}<button class="zb gh" data-a="done">Έκλεισε ✓</button></div><div data-out role="status"></div></div>`).join('')}`;
 C.querySelectorAll('[data-req]').forEach(q=>{const S=q.querySelector('select'),O=q.querySelector('[data-out]');
  S.onchange=()=>O.textContent='';
  const give=text=>{O.innerHTML='<p style="overflow-wrap:anywhere;margin:8px 0"></p><button class="zb">Στείλε το</button>';O.querySelector('p').textContent=text;const b=O.querySelector('button');
   b.onclick=async()=>{if(navigator.share){try{await navigator.share({text});return}catch(e){if(e.name==='AbortError')return}}try{await navigator.clipboard.writeText(text);b.textContent='Αντιγράφηκε ✓'}catch(e){b.textContent='Αντέγραψέ το από πάνω'}}};
  q.querySelectorAll('[data-a]').forEach(b=>b.onclick=async()=>{const a=b.dataset.a,u=t.users.find(x=>x.uid===S.value);
   if(a==='done'){b.disabled=true;const {error}=await sb().rpc('zf_recovery_done',{p_id:+q.dataset.req});if(error){b.disabled=false;O.textContent='Δεν έκλεισε. Ξαναδοκίμασε.';return}return recoveryCard(C)}
   if(!u){O.textContent='Διάλεξε πρώτα τον λογαριασμό του.';return}
   if(a==='name')return give(`Το όνομα χρήστη σου στο Zero Fit είναι: ${u.user}`);
   b.disabled=true;const {data:tok,error}=await sb().rpc('zf_recovery_link',{p_user:u.uid});b.disabled=false;
   if(error||!tok){O.textContent='Δεν βγήκε σύνδεσμος. Ξαναδοκίμασε.';return}
   give(`Zero Fit: το όνομα χρήστη σου είναι ${u.user}. Βάλε καινούριο κωδικό εδώ (ισχύει 24 ώρες, για μία φορά): ${location.origin}/#r=${tok}`)})})}

/* --- Μηνύματα προς τον διαχειριστή --- */
const SEEN='zadm:msg';
async function messages(){const {data,error}=await sb().from('docs').select('path,data').eq('coll','fb');if(error)throw error;
 return(data||[]).flatMap(r=>(r.data&&Array.isArray(r.data.msgs)?r.data.msgs:[]).filter(m=>m&&typeof m==='object').map(m=>({n:m.n,t:m.t,c:m.c,at:Math.min(Date.parse(m.at)||0,Date.now())}))).sort((a,b)=>b.at-a.at)}
const seen=()=>{try{return+localStorage.getItem(SEEN)||0}catch(e){return 0}};
async function msgCard(C){let l;try{l=await messages()}catch(e){C.textContent='Δεν φόρτωσαν τα μηνύματα.';return}const s=seen();
 C.innerHTML=`<b>✉️ Μηνύματα</b>`+(l.length?l.map(m=>`<div data-msg style="border-top:2px solid #111;margin-top:10px;padding-top:10px;overflow-wrap:anywhere">${m.at>s?'<span class="zpr">νέο</span> ':''}<b>${esc(m.n)}</b> <span class="mut">${m.at?new Date(m.at).toLocaleString('el-GR',{dateStyle:'short',timeStyle:'short'}):''}</span><p style="white-space:pre-wrap;margin:4px 0">${esc(m.t)}</p><div class="mut">Απάντησε: <b>${esc(m.c)}</b></div></div>`).join(''):'<div class="mut">Κανένα μήνυμα.</div>');
 if(l.length)try{localStorage.setItem(SEEN,String(l[0].at))}catch(e){}}
window.__zeroNewMsgs=async()=>{try{const s=seen();return(await messages()).filter(m=>m.at>s).length}catch(e){return 0}};

/* --- Διαχειριστής --- */
async function openAdmin(){const B=panel('zAdm','👑 Διαχειριστής');
 const load=async()=>{let d;try{d=await fn('social',{action:'admin'})}catch(e){B.textContent='Δεν φόρτωσε: '+e.message;return}
  const ago=t=>{if(!t)return'—';const m=(Date.now()-new Date(t))/6e4;return m<60?Math.round(m)+'′':m<1440?Math.round(m/60)+' ώρ.':Math.round(m/1440)+' μ.'};
  const pct=Math.min(100,d.costMonth/d.capMonth*100);
  B.innerHTML=`<div class="card" id="zReq">Φορτώνουν τα αιτήματα…</div><div class="card" id="zMsg">Φορτώνουν τα μηνύματα…</div><div class="card"><b>Zero AI αυτόν τον μήνα:</b> $${d.costMonth.toFixed(3)} από $${d.capMonth}<div style="height:10px;border:2px solid #111;border-radius:6px;margin-top:6px;background:#fff"><div style="height:100%;width:${pct}%;background:${pct>80?'#e8262d':'#ffd23f'}"></div></div></div>
  <div class="card"><b>${d.users.length} χρήστες</b> · ενεργοί τη βδομάδα: ${d.users.filter(u=>u.lastActive&&Date.now()-new Date(u.lastActive)<7*864e5).length}
  <table><tr><th>Όνομα</th><th>Τελ.</th><th>Προπ. βδ.</th><th>Zero</th><th>🔔</th><th></th></tr>
  ${d.users.map(u=>`<tr><td><b>${esc(u.name||u.user)}</b>${u.name&&u.user&&u.name!==u.user?`<div class="mut">@${esc(u.user)}</div>`:''}${u.banned?'<div class="zpr">ban</div>':''}</td><td>${ago(u.lastActive)}</td><td>${u.sessWeek}</td><td>${u.aiToday}/10<div class="mut">$${u.costMonth}</div></td><td>${u.push?'✓':''}</td><td>${u.me?'εσύ':`<button class="zb ${u.banned?'gh':'red'}" data-ban="${u.uid}" data-b="${u.banned?'unban':'ban'}" style="padding:5px 8px">${u.banned?'Ξε-ban':'Ban'}</button>`}</td></tr>`).join('')}</table></div>
  <div class="card" id="zTest">Φορτώνει το τεστ…</div>
  <div class="card" id="zCoh">Φορτώνει ο πίνακας…</div>
  <p class="mut">Το ban κλειδώνει τον λογαριασμό (δεν μπαίνει, δεν φαίνεται στην παρέα). Δεν σβήνει δεδομένα.</p>`;
  recoveryCard(B.querySelector('#zReq'));msgCard(B.querySelector('#zMsg'));testCard(B.querySelector('#zTest'));cohortCard(B.querySelector('#zCoh'));
  B.querySelectorAll('[data-ban]').forEach(b=>b.onclick=async()=>{const u=d.users.find(x=>x.uid===b.dataset.ban);if(!confirm((b.dataset.b==='ban'?'Ban στον ':'Ξε-ban στον ')+(u.name||u.user)+';'))return;b.disabled=true;try{await fn('social',{action:b.dataset.b,uid:b.dataset.ban})}catch(e){alert('Δεν έγινε: '+e.message)}load()});
 };load()}

window.__zeroSocial=openSocial;window.__zeroPhotos=openPhotos;window.__zeroAdmin=openAdmin;
})();
