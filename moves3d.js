/* Δοκιμή: πέντε τεχνικές κινήσεις σε 3D, δίπλα στα σκίτσα. Αν πέσει η υπηρεσία, τα σκίτσα μένουν όπως είναι. */
(function(){
const MOVES=[['snatch','Snatch','αρασέ'],['clean','Clean','επολέ'],['clean-and-jerk','Clean & Jerk','επολέ-ζετέ'],['hang-clean','Hang Clean','επολέ από κρέμαση'],['kettlebell-snatch','Kettlebell Snatch','αρασέ με kettlebell']];
const el=(t,c,x)=>{const n=document.createElement(t);if(c)n.className=c;if(x!=null)n.textContent=x;return n};
const link=(h,x)=>{const a=el('a','',x);a.href=h;a.target='_blank';a.rel='noopener';return a};
function open(m){
 const d=el('dialog','plQ m3D');if(!d.showModal)return;
 const c=new AbortController();let alive=true;
 const h=el('h2','',m[1]);h.id='m3T';h.tabIndex=-1;h.autofocus=true;d.setAttribute('aria-labelledby','m3T');
 const msg=el('p');msg.setAttribute('role','status');const body=el('div'),row=el('div','m3B'),x=el('button','btn','Κλείσιμο');x.type='button';x.onclick=()=>d.close();row.append(x);
 d.append(h,msg,body,row);
 const fail=()=>{if(!alive)return;body.replaceChildren();msg.textContent=navigator.onLine===false?'Το 3D θέλει σήμα. Δοκίμασε όταν συνδεθείς.':'Το 3D δεν είναι διαθέσιμο τώρα. Δοκίμασε ξανά σε λίγο.'};
 async function load(){msg.textContent='Φορτώνω την κίνηση…';
  const t=setTimeout(()=>c.abort(),12000);
  try{const r=await fetch('/api/move3d?id='+m[0],{signal:c.signal});if(!r.ok)throw 0;const j=await r.json();if(!alive)return;
   const v=el('video','m3V');v.muted=v.loop=v.playsInline=v.controls=true;v.setAttribute('playsinline','');v.setAttribute('aria-label',m[1]+' σε 3D');if(j.poster)v.poster=j.poster;
   v.onerror=fail;v.src=j.clip;
   const cr=el('p','note');cr.append(link(j.page,m[1]+' 3D animation'),' από ',link('https://crossfitos.com','CrossFitOS'),', ',link('https://creativecommons.org/licenses/by-sa/4.0/','CC BY-SA 4.0'),'. Ανατομία: Z-Anatomy (CC BY-SA 4.0), BodyParts3D (CC BY 4.0). Σώμα: MakeHuman (CC0).');
   body.replaceChildren(v,cr);msg.textContent='Δείχνει την κίνηση, δεν αντικαθιστά προπονητή.';
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches)v.play().catch(()=>{})}
  catch(e){fail()}finally{clearTimeout(t)}}
 d.addEventListener('close',()=>{alive=false;c.abort();d.remove()},{once:true});
 document.body.appendChild(d);d.showModal();load()}
const box=document.getElementById('m3L');if(!box)return;
for(const m of MOVES){const b=el('button','btn m3I');b.type='button';b.append(el('b','',m[1]),el('span','sub',m[2]));b.onclick=()=>open(m);box.append(b)}
})();
