/* «Τι νέο υπάρχει»: μία φορά σε κάθε συσκευή. Για νέα ανακοίνωση άλλαξε ID, FROM και ITEMS. */
(function(){
const ID='2027-01-02',KEY='zprefNews',FROM=Date.parse('2027-01-02T00:00:00+02:00');
const ITEMS=[
 ['🏷️','Barcode','Σκάναρε μια συσκευασία στο Φαγητό και δες θερμίδες και πρωτεΐνη.'],
 ['📸','Σκανάρισμα πιάτου','Σε ρωτάει για μερίδα και λάδι, για να πέφτει πιο κοντά.'],
 ['✍️','Τι έφαγες;','Γράφεις το φαγητό, βλέπεις την εκτίμηση και μετά το βάζεις σε γεύμα.'],
 ['🏁','Zero Score','Ένας βαθμός κάθε βδομάδα για τη συνέπεια και την πρόοδό σου.'],
 ['📋','Το πρόγραμμά σου','Άλλαξέ το ή φτιάξε δικό σου με οδηγό.'],
 ['💪','Ασκήσεις και συνταγές','Καινούριες κινήσεις, σωστές εικόνες και 20 νέες συνταγές.'],
 ['🩹','Πονάω κάπου','Περισσότερα σημεία και καλύτερες συμβουλές.'],
 ['📴','Χωρίς σήμα','Γράφεις κανονικά στο γυμναστήριο και ανεβαίνουν όλα μόλις βρεις ίντερνετ.'],
 ['🔒','Τα δεδομένα σου','Διαλέγεις τι επιτρέπεις και τα κατεβάζεις όποτε θες.'],
 ['🔑','Ξέχασες τα στοιχεία σου;','Κάνεις αίτημα από την οθόνη σύνδεσης.']];
const get=k=>{try{return localStorage.getItem(k)}catch(e){return ID}};
const done=()=>{try{localStorage.setItem(KEY,ID)}catch(e){}};
if(get(KEY)===ID)return;
const el=(t,c,x)=>{const n=document.createElement(t);if(c)n.className=c;if(x!=null)n.textContent=x;return n};
/* Περιμένει να τελειώσουν σύνδεση, άδειες, εισαγωγή και ξενάγηση */
const ready=()=>window.__ZERO_APP&&window.__jf&&get('jf_intro_seen')&&get('jf_tour_done')&&!document.hidden&&!document.querySelector('#zLogin,.zCn,dialog[open]');
function show(){const d=el('dialog','plQ nwD');if(!d.showModal)return;
 const h=el('h2','','Τι νέο έχει το Zero Fit');h.id='nwT';h.tabIndex=-1;h.autofocus=true;d.setAttribute('aria-labelledby','nwT');
 const u=el('ul','nwL');ITEMS.forEach(([i,t,x])=>{const l=el('li'),e=el('span','nwI',i),b=el('div');e.setAttribute('aria-hidden','true');b.append(el('b','',t),el('span','',x));l.append(e,b);u.append(l)});
 const row=el('div','plB nwB'),ok=el('button','btn hot','Πάμε');ok.type='button';ok.onclick=()=>d.close();row.append(ok);d.append(h,u,row);
 d.addEventListener('close',()=>{done();d.remove()},{once:true});document.body.appendChild(d);d.showModal();d.scrollTop=0}
let calm=0;const t=setInterval(async()=>{calm=ready()?calm+1:0;if(calm<2)return;clearInterval(t);
 /* όποιος γράφτηκε μετά δεν έχει τι να συγκρίνει */
 try{const {data:{session}}=await window.__sb.auth.getSession();if(session&&Date.parse(session.user.created_at)>=FROM){done();return}}catch(e){}
 if(!document.querySelector('dialog[open]'))show()},1000);
})();
