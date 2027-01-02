/* Zero Fit · push και άνοιγμα χωρίς σήμα */
const C='zf-shell-1';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('zf-shell-')&&k!==C)await caches.delete(k);await self.clients.claim()})()));
const LIB=['cdn.jsdelivr.net','fonts.googleapis.com','fonts.gstatic.com'];
const mine=u=>u.origin===location.origin||LIB.includes(u.hostname);
/* τα βίντεο ζητιούνται σε κομμάτια και δεν μπαίνουν στην κρυφή μνήμη */
const skip=u=>/\.(mp4|webm|mp3|m4a)$/.test(u.pathname)||u.pathname==='/sw.js'||u.pathname.startsWith('/api/');
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||r.headers.has('range'))return;const u=new URL(r.url);if(!mine(u)||skip(u))return;
 if(r.mode==='navigate'){if(u.pathname==='/'||u.pathname==='/index.html')e.respondWith(page(r));return}
 e.respondWith(asset(r,u,e))});
async function page(r){const c=await caches.open(C),old=await c.match('/');if(!old)return fetch(r);
 try{const net=await Promise.race([fetch(r),new Promise((_,j)=>setTimeout(()=>j(new Error('slow')),5000))]);return net.status>=500?old:net}catch(x){return old}}
async function asset(r,u,e){const c=await caches.open(C),hit=await c.match(r.url);
 const net=()=>fetch(r).then(async x=>{if(x.ok&&x.type!=='opaque')await c.put(r.url,x.clone());return x});
 if(!hit)return net();
 /* με ?v= ή από βιβλιοθήκη δεν αλλάζει ποτέ. Τα υπόλοιπα ανανεώνονται στο παρασκήνιο */
 if(!u.searchParams.has('v')&&u.origin===location.origin)e.waitUntil(net().catch(()=>{}));
 return hit}
/* Η σελίδα στέλνει τι φόρτωσε. Το «/» φυλάγεται τελευταίο, ώστε να μη δείχνει ποτέ σε αρχεία που λείπουν */
self.addEventListener('message',e=>{if(e.data&&e.data.t==='warm')e.waitUntil(warm(e.data.urls,e.data.v).catch(()=>{}))});
async function warm(urls,v){const c=await caches.open(C);
 await Promise.all(urls.map(async x=>{const u=new URL(x);if(!mine(u)||skip(u)||u.pathname==='/'||await c.match(x))return;
  /* χωρίς τον κώδικα δεν ανοίγει τίποτα. Μια γραμματοσειρά ή εικόνα που λείπει δεν πειράζει */
  const must=u.searchParams.has('v')||u.hostname==='cdn.jsdelivr.net';
  try{const r=await fetch(x,{mode:'cors',credentials:'omit'});if(!r.ok)throw new Error(x);await c.put(x,r)}catch(err){if(must)throw err}}));
 const h=await fetch('/',{cache:'no-cache'});if(!h.ok||!(await h.clone().text()).includes('__ZV="'+v+'"'))return;await c.put('/',h);
 for(const k of await c.keys()){const u=new URL(k.url),q=u.searchParams.get('v');if(u.origin===location.origin&&q&&q!==v)await c.delete(k)}}
self.addEventListener('push',e=>{let d={};try{d=e.data.json()}catch(x){d={title:'Zero Fit',body:e.data&&e.data.text()}}
 e.waitUntil(self.registration.showNotification(d.title||'Zero Fit',{body:d.body||'',tag:d.tag,icon:'/icon-192.png',badge:'/icon-192.png',data:{url:d.url||'/'}}))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{for(const c of cs){if('focus' in c)return c.focus()}return self.clients.openWindow((e.notification.data&&e.notification.data.url)||'/')}))});
