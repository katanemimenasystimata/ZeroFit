/* Zero Fit · σύνδεση με Supabase (αντικαθιστά το window.claude του Claude) */
(function(){
const SB_URL='https://epvpsqebeyvibfqgrrnc.supabase.co',SB_KEY='sb_publishable_Dge-3vPVV9BugN3s9gx5QA_JKOCfe2f';
const sb=window.supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true}});
window.__sb=sb;
let UID=null,USERNAME='',IS_ADMIN=false;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function mailOf(name){const n=name.trim().toLowerCase();const b=new TextEncoder().encode('zerofit:'+n);const h=await crypto.subtle.digest('SHA-256',b);return 'u'+[...new Uint8Array(h)].slice(0,10).map(x=>x.toString(16).padStart(2,'0')).join('')+'@zerofit.app'}

/* ---------- db ---------- */
const snap=(row,path)=>({id:path.split('/').pop(),exists:!!row,data:()=>row?row.data:undefined,metadata:{fromCache:false}});
let chN=0;
const db={
 doc(path){return{
  async get(){const {data,error}=await sb.from('docs').select('path,data').eq('path',path).maybeSingle();if(error)throw error;return snap(data,path)},
  async set(obj){const {error}=await sb.from('docs').upsert({path,owner:UID,data:obj,updated_at:new Date().toISOString()});if(error)throw error},
  async update(obj){const g=await this.get();return this.set({...(g.exists?g.data():{}),...obj})},
  async delete(){const {error}=await sb.from('docs').delete().eq('path',path);if(error)throw error},
  onSnapshot(cb,err){let alive=true;this.get().then(s=>alive&&cb(s)).catch(e=>err&&err(e));const ch=sb.channel('d'+(++chN)).on('postgres_changes',{event:'*',schema:'public',table:'docs',filter:'path=eq.'+path},p=>{cb(snap(p.eventType==='DELETE'?null:p.new,path))}).subscribe();return()=>{alive=false;sb.removeChannel(ch)}}
 }},
 collection(coll){const self={
  async get(){const {data,error}=await sb.from('docs').select('path,data').eq('coll',coll);if(error)throw error;return{docs:(data||[]).map(r=>snap(r,r.path)),metadata:{fromCache:false}}},
  onSnapshot(cb,err){const rows=new Map();let alive=true;const emit=()=>alive&&cb({docs:[...rows.values()].map(r=>snap(r,r.path)),metadata:{fromCache:false}});
   self.get().then(s=>{s.docs.forEach(d=>rows.set(coll+'/'+d.id,{path:coll+'/'+d.id,data:d.data()}));emit()}).catch(e=>err&&err(e));
   const ch=sb.channel('c'+(++chN)).on('postgres_changes',{event:'*',schema:'public',table:'docs',filter:'coll=eq.'+coll},p=>{if(p.eventType==='DELETE'){if(p.old&&p.old.path)rows.delete(p.old.path)}else rows.set(p.new.path,{path:p.new.path,data:p.new.data});emit()}).subscribe();
   return()=>{alive=false;sb.removeChannel(ch)}}};return self}
};

/* ---------- Zero AI ---------- */
async function callZero(body){const {data:{session}}=await sb.auth.getSession();const r=await fetch(SB_URL+'/functions/v1/zero',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+(session&&session.access_token),apikey:SB_KEY},body:JSON.stringify(body)});let j={};try{j=await r.json()}catch(e){}
 if(!r.ok){const e=new Error(j.error||'error');e.code=j.error==='daily_limit'?'daily_limit':j.error==='month_cap'?'month_cap':j.error||('http_'+r.status);if(e.code==='daily_limit')flashMsg('Έφτασες τις 10 ερωτήσεις στον Zero για σήμερα. Τα λέμε αύριο 💪');if(e.code==='month_cap')flashMsg('Ο Zero ξεκουράζεται μέχρι τον επόμενο μήνα. Όλα τα άλλα δουλεύουν κανονικά.');throw e}return j}
function flashMsg(t){try{window.flash?window.flash(t):alert(t)}catch(e){}}
async function toB64(blob){const buf=new Uint8Array(await blob.arrayBuffer());let s='';for(let i=0;i<buf.length;i+=32768)s+=String.fromCharCode.apply(null,buf.subarray(i,i+32768));return btoa(s)}
async function sample(msgs,opt){opt=opt||{};const tools=opt.tools||[];let messages=msgs.map(m=>({role:m.role,content:m.content}));let text='',first=true;
 for(let i=0;i<8;i++){const r=await callZero({messages,tools:tools.map(t=>({name:t.name,description:t.description,input_schema:t.inputSchema})),first,max_tokens:1500});first=false;
  messages.push({role:'assistant',content:r.content});text=(r.content||[]).filter(b=>b.type==='text').map(b=>b.text).join('\n').trim();try{opt.onText&&opt.onText({text})}catch(e){}
  const tus=(r.content||[]).filter(b=>b.type==='tool_use');if(r.stop_reason!=='tool_use'||!tus.length)break;
  const res=[];for(const tu of tus){const t=tools.find(x=>x.name===tu.name);try{if(!t)throw new Error('άγνωστο εργαλείο');const out=await t.execute(tu.input||{});res.push({type:'tool_result',tool_use_id:tu.id,content:JSON.stringify(out===undefined?{ok:true}:out).slice(0,20000)})}catch(e){res.push({type:'tool_result',tool_use_id:tu.id,content:String(e&&e.message||e),is_error:true})}}
  messages.push({role:'user',content:res})}
 return{text}}
sample.json=async function(msgs,opt){opt=opt||{};const m=msgs.map(x=>({role:x.role,content:x.content}));const last=m[m.length-1];
 let content=[{type:'text',text:String(last.content)+'\n\nΑπάντησε ΜΟΝΟ με έγκυρο JSON, χωρίς άλλο κείμενο.'}];
 if(opt.images&&opt.images.length){const imgs=[];for(const b of opt.images.slice(0,3))imgs.push({type:'image',source:{type:'base64',media_type:b.type||'image/jpeg',data:await toB64(b)}});content=[...imgs,...content]}
 last.content=content;const r=await callZero({messages:m,first:true,max_tokens:2000});const t=(r.content||[]).filter(b=>b.type==='text').map(b=>b.text).join('');
 const a=t.indexOf('{'),z=t.lastIndexOf('}');let data=null;try{data=JSON.parse(t.slice(a,z+1))}catch(e){}return{data}};
sample.limits=async()=>({images:true});

/* ---------- user / downloads ---------- */
const user={id:async()=>UID,me:async()=>({id:UID}),profiles:async ids=>{const o={};(ids||[]).forEach(i=>{if(i===UID)o[i]={name:USERNAME}});return o},can:async()=>true,canEdit:async()=>IS_ADMIN,isOwner:async()=>IS_ADMIN};
const downloads={save:async({filename,data})=>{const u=URL.createObjectURL(data instanceof Blob?data:new Blob([data]));const a=document.createElement('a');a.href=u;a.download=filename||'zero-fit';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)}};
window.claude={use:async n=>({db,user,sample,downloads}[n]||null)};

/* ---------- σύνδεση ---------- */
function loginUI(msg){let el=document.getElementById('zLogin');if(!el){el=document.createElement('div');el.id='zLogin';document.body.appendChild(el)}
 el.innerHTML=`<div class="zlBox"><img src="fx/jarvis.webp" alt="" class="zlAv"><div class="zlLogo">ZERO<b>FIT</b></div><p class="zlSub">Η προπόνηση της παρέας 💪</p>
 <div class="zlTabs"><button data-zt="in" class="on">Έχω λογαριασμό</button><button data-zt="up">Είμαι νέος</button></div>
 <form id="zlF"><input id="zlN" autocomplete="username" maxlength="20" placeholder="Όνομα χρήστη (π.χ. Νίκος)" required><input id="zlP" type="password" autocomplete="current-password" minlength="6" placeholder="Κωδικός (τουλάχιστον 6)" required><input id="zlP2" type="password" autocomplete="new-password" minlength="6" placeholder="Ξανά ο κωδικός" hidden><button class="zlGo" id="zlGo">Μπες</button></form>
 <p class="zlMsg" id="zlM">${msg?esc(msg):''}</p><p class="zlNote">Το όνομα χρήστη φαίνεται στην κατάταξη. Τον κωδικό θα τον χρειαστείς αν μπεις από άλλη συσκευή.</p></div>`;
 let mode='in';el.querySelectorAll('[data-zt]').forEach(b=>b.onclick=()=>{mode=b.dataset.zt;el.querySelectorAll('[data-zt]').forEach(x=>x.classList.toggle('on',x===b));document.getElementById('zlP2').hidden=mode!=='up';document.getElementById('zlGo').textContent=mode==='up'?'Φτιάξε λογαριασμό':'Μπες';document.getElementById('zlP').autocomplete=mode==='up'?'new-password':'current-password'});
 document.getElementById('zlF').onsubmit=async e=>{e.preventDefault();const n=document.getElementById('zlN').value.trim(),p=document.getElementById('zlP').value,m=document.getElementById('zlM'),go=document.getElementById('zlGo');
  if(n.length<2)return m.textContent='Γράψε όνομα χρήστη.';if(p.length<6)return m.textContent='Ο κωδικός θέλει τουλάχιστον 6 χαρακτήρες.';
  go.disabled=true;m.textContent='Ένα λεπτό…';const email=await mailOf(n);
  try{if(mode==='up'){if(p!==document.getElementById('zlP2').value){go.disabled=false;return m.textContent='Οι δύο κωδικοί δεν είναι ίδιοι.'}
    const rr=await fetch(SB_URL+'/functions/v1/signup',{method:'POST',headers:{'Content-Type':'application/json',apikey:SB_KEY},body:JSON.stringify({email,password:p,username:n})});const jj=await rr.json().catch(()=>({}));if(!rr.ok)throw new Error(jj.error==='exists'?'already registered':(jj.detail||jj.error||'signup failed'));const r=await sb.auth.signInWithPassword({email,password:p});if(r.error)throw r.error}
   else{const {error}=await sb.auth.signInWithPassword({email,password:p});if(error)throw error}
   start()}catch(err){go.disabled=false;const s=String(err&&err.message||err);m.textContent=/already registered|exists/i.test(s)?'Αυτό το όνομα υπάρχει ήδη. Διάλεξε άλλο ή πάτα «Έχω λογαριασμό».':/Invalid login/i.test(s)?'Λάθος όνομα ή κωδικός. Αν είσαι καινούριος, πάτα «Είμαι νέος».':'Κάτι δεν πήγε καλά: '+s}};
}
async function start(){const {data:{session}}=await sb.auth.getSession();if(!session){loginUI();return}
 UID=session.user.id;USERNAME=(session.user.user_metadata&&session.user.user_metadata.username)||'';
 try{const {data}=await sb.from('admins').select('user_id').eq('user_id',UID).maybeSingle();IS_ADMIN=!!data}catch(e){}
 window.__ZERO_HIS=IS_ADMIN?UID:'-';window.__ZERO_APP=true;window.__zeroLogout=async()=>{await sb.auth.signOut();location.reload()};
 const l=document.getElementById('zLogin');if(l)l.remove();
 const s=document.createElement('script');s.src='app.js?v='+(window.__ZV||'1');document.body.appendChild(s)}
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
