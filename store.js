/* Zero Fit · αποθήκευση που αντέχει χωρίς σήμα.
   Κάθε έγγραφο κρατιέται και στη συσκευή (IndexedDB). Χωρίς δίκτυο οι αλλαγές μπαίνουν σε ουρά
   και ανεβαίνουν μόνες τους μόλις γυρίσει. Αν στο μεταξύ άλλαξε το ίδιο έγγραφο από άλλη συσκευή, ενώνονται. */
(function(){
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
/* base: τι είχαμε πριν, mine: τι έγραψα εγώ, theirs: τι έχει ο server */
function merge(base,mine,theirs){
 if(!obj(mine)||!obj(theirs))return same(mine,base)?theirs:mine;
 const b=obj(base)?base:{},o={};
 for(const k of new Set([...Object.keys(theirs),...Object.keys(mine)])){
  const m=k in mine,t=k in theirs,h=k in b;
  if(m&&t)o[k]=same(mine[k],theirs[k])?mine[k]:merge(b[k],mine[k],theirs[k]);
  else if(m){if(!h||!same(mine[k],b[k]))o[k]=mine[k]}
  else if(!h||!same(theirs[k],b[k]))o[k]=theirs[k];
 }
 return o}
const isNet=e=>!!e&&(e.__net||(!e.code&&/failed to fetch|networkerror|load failed|network|timeout|aborted/i.test(String(e.message||e))));
const netErr=()=>Object.assign(new Error('Δεν υπάρχει σύνδεση'),{__net:true});
const limit=(p,ms)=>Promise.race([p,new Promise((_,j)=>setTimeout(()=>j(netErr()),ms))]);

/* ---- IndexedDB ---- */
let dbp=null;
const idb=()=>dbp||(dbp=new Promise((ok,no)=>{const r=indexedDB.open('zerofit',1);
 r.onupgradeneeded=()=>{r.result.createObjectStore('docs');r.result.createObjectStore('queue')};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}).catch(e=>{dbp=null;throw e}));
async function tx(store,mode,fn){const d=await idb();return new Promise((ok,no)=>{const t=d.transaction(store,mode),q=fn(t.objectStore(store));t.oncomplete=()=>ok(q&&q.result);t.onerror=t.onabort=()=>no(t.error)})}
const range=p=>IDBKeyRange.bound(p,p+'\uffff');
const S={
 get:(s,k)=>tx(s,'readonly',o=>o.get(k)),
 put:(s,k,v)=>tx(s,'readwrite',o=>o.put(v,k)),
 del:(s,k)=>tx(s,'readwrite',o=>o.delete(k)),
 all:(s,p)=>tx(s,'readonly',o=>o.getAll(range(p))),
 clear:(s,p)=>tx(s,'readwrite',o=>o.delete(range(p)))
};
const quiet=p=>p.catch(()=>undefined);

window.__zStore=function({sb,uid,ping}){
 const K=p=>uid()+'|'+p,coll=p=>p.replace(/\/[^/]+$/,'');
 const snap=(path,data)=>({id:path.split('/').pop(),exists:data!=null,data:()=>data==null?undefined:data,metadata:{fromCache:off}});
 let off=!navigator.onLine,chN=0,flushing=null,state={off,pending:0,failed:0};
 const live=new Set(),watchers=new Set();
 async function paint(){const q=await quiet(S.all('queue',uid()+'|'))||[];state={off,pending:q.length,failed:q.filter(x=>x.failed).length};watchers.forEach(f=>f(state))}
 function setOff(v){if(off!==v){off=v;paint()}}
 /* μία κλήση στον server: χωρίς δίκτυο δεν περιμένουμε καθόλου */
 async function remote(fn){if(off)throw netErr();
  try{const r=await limit(fn(),8000);if(r.error)throw r.error;return r.data}
  catch(e){if(isNet(e)){setOff(true);throw netErr()}throw e}}
 const keep=r=>quiet(S.put('docs',K(r.path),{path:r.path,data:r.data,ts:r.updated_at}));
 const pend=p=>quiet(S.get('queue',K(p)));
 const tell=(path,data)=>live.forEach(l=>l.local(path,data));

 async function readDoc(path){const q=await pend(path);if(q)return snap(path,q.data);
  try{const r=await remote(()=>sb.from('docs').select('path,data,updated_at').eq('path',path).maybeSingle());
   await keep(r||{path,data:null,updated_at:null});return snap(path,r?r.data:null)}
  catch(e){if(!e.__net)throw e;/* άλλο «δεν υπάρχει», άλλο «δεν το ξέρω»: στο δεύτερο δεν λέμε ποτέ ότι λείπει */
   const c=await quiet(S.get('docs',K(path)));if(!c)throw e;return snap(path,c.data)}}
 async function readColl(c){const pre=K(c+'/'),own=x=>coll(x.path)===c,rows=new Map();
  try{const r=await remote(()=>sb.from('docs').select('path,data,updated_at').eq('coll',c));
   await quiet(S.clear('docs',pre));for(const x of r||[]){rows.set(x.path,x.data);await keep(x)}await keep({path:'~'+c,data:null,updated_at:null})}
  catch(e){if(!e.__net||!await quiet(S.get('docs',K('~'+c))))throw e;(await quiet(S.all('docs',pre))||[]).filter(own).forEach(x=>x.data!=null&&rows.set(x.path,x.data))}
  (await quiet(S.all('queue',pre))||[]).filter(own).forEach(x=>x.data==null?rows.delete(x.path):rows.set(x.path,x.data));
  return rows}
 /* data=null σημαίνει διαγραφή */
 async function write(path,data){
  const q=await pend(path);
  if(!off&&!q){try{const ts=new Date().toISOString();
    await remote(()=>data==null?sb.from('docs').delete().eq('path',path):sb.from('docs').upsert({path,owner:uid(),data,updated_at:ts}));
    data==null?await quiet(S.del('docs',K(path))):await keep({path,data,updated_at:ts});return}catch(e){if(!e.__net)throw e}}
  const c=q?null:await quiet(S.get('docs',K(path)));
  /* αν δεν γράφεται ούτε στη συσκευή, το λέμε: το put πετάει λάθος */
  await S.put('queue',K(path),{path,data,at:Date.now(),base:q?q.base:c?c.data:null,ts:q?q.ts:c?c.ts:null});
  tell(path,data);paint();if(!off)flush()}

 async function flushAll(){
  for(const q of (await S.all('queue',uid()+'|')).sort((a,b)=>a.at-b.at)){
   try{const cur=await remote(()=>sb.from('docs').select('path,data,updated_at').eq('path',q.path).maybeSingle());
    const moved=cur&&(!q.ts||Date.parse(cur.updated_at)!==Date.parse(q.ts));
    let out=q.data;
    if(q.data==null){if(cur&&!moved)await remote(()=>sb.from('docs').delete().eq('path',q.path));else if(cur)out=cur.data}
    else{if(moved)out=merge(q.base,q.data,cur.data);const ts=new Date().toISOString();
     await remote(()=>sb.from('docs').upsert({path:q.path,owner:uid(),data:out,updated_at:ts}));await keep({path:q.path,data:out,updated_at:ts})}
    if(out==null)await quiet(S.del('docs',K(q.path)));
    /* αν γράφτηκε κάτι νεότερο όσο ανέβαινε, μένει στην ουρά με νέα βάση */
    const now=await S.get('queue',K(q.path));
    if(now&&now.at!==q.at){const c=await S.get('docs',K(q.path));await S.put('queue',K(q.path),{...now,base:c?c.data:null,ts:c?c.ts:null})}
    else{await S.del('queue',K(q.path));if(moved)tell(q.path,out)}
   }catch(e){if(e.__net)return;console.warn('Zero Fit: δεν ανέβηκε',q.path,e);await quiet(S.put('queue',K(q.path),{...q,failed:true}))}}}
 function flush(){if(flushing||!uid())return flushing;const run=()=>quiet(flushAll());
  return flushing=(navigator.locks?navigator.locks.request('zf-flush',run):run()).finally(()=>{flushing=null;paint()})}
 async function probe(){if(!uid())return;const was=off;let ok=false;try{ok=await limit(ping(),6000)}catch(e){}
  setOff(!ok);if(!ok)return;await flush();if(was)live.forEach(l=>l.reload())}
 addEventListener('online',probe);addEventListener('offline',()=>setOff(true));
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&(off||state.pending))probe()});
 setInterval(()=>{if(document.visibilityState==='visible'&&(off||state.pending))probe()},15000);

 function listen(filter,mine,reload,change){const l={reload,local:(p,d)=>{if(mine(p))change(p,d)}};live.add(l);
  const ch=sb.channel('z'+(++chN)).on('postgres_changes',{event:'*',schema:'public',table:'docs',filter},async p=>{
   const path=(p.eventType==='DELETE'?p.old:p.new).path;if(!path||await pend(path))return;
   if(p.eventType==='DELETE'){await quiet(S.del('docs',K(path)));change(path,null)}else{await keep(p.new);change(path,p.new.data)}}).subscribe();
  return()=>{live.delete(l);sb.removeChannel(ch)}}
 const api={
  doc:path=>({get:()=>readDoc(path),set:o=>write(path,o),delete:()=>write(path,null),
   async update(o){const g=await readDoc(path);return write(path,{...(g.exists?g.data():{}),...o})},
   onSnapshot(cb,err){let on=true;const load=()=>readDoc(path).then(s=>on&&cb(s)).catch(e=>err&&err(e));load();
    const stop=listen('path=eq.'+path,p=>p===path,load,(p,d)=>on&&cb(snap(p,d)));return()=>{on=false;stop()}}}),
  collection:c=>{const list=rows=>({docs:[...rows].map(([p,d])=>snap(p,d)),metadata:{fromCache:off}});return{
   get:async()=>list(await readColl(c)),
   onSnapshot(cb,err){let on=true,rows=new Map();const load=()=>readColl(c).then(r=>{rows=r;on&&cb(list(rows))}).catch(e=>err&&err(e));load();
    const stop=listen('coll=eq.'+c,p=>coll(p)===c,load,(p,d)=>{d==null?rows.delete(p):rows.set(p,d);on&&cb(list(rows))});return()=>{on=false;stop()}}}}
 };
 return{db:api,flush,probe,watch(f){watchers.add(f);paint()},state:()=>state,isOff:()=>off,setOff,
  wipe:async()=>{await quiet(S.clear('docs',uid()+'|'));await quiet(S.clear('queue',uid()+'|'))}}
};
window.__zStore.merge=merge;window.__zStore.limit=limit;
})();
