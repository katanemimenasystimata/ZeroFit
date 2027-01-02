// node tests/move3d_api.test.js
const a=require('assert'),h=require('../api/move3d.js');
const run=async(id,method='GET')=>{const o={h:{}};await h({method,query:{id}},{setHeader(k,v){o.h[k]=v},status(s){o.s=s;return this},json(b){o.b=b}});return o};
const good=(x={})=>({data:{clip:{url:'https://crossfitos.com/c.mp4'},frames:[{url:'https://crossfitos.com/p.webp'}],page_url:'https://crossfitos.com/exercises/snatch',media_expires_at:new Date(Date.now()+864e5).toISOString(),...x}});
(async()=>{let calls=[],rep={ok:true,status:200,j:good()};global.fetch=async(u,o)=>{calls.push([u,o]);return{ok:rep.ok,status:rep.status,json:async()=>rep.j}};
 delete process.env.CROSSFITOS_KEY;a.equal((await run('snatch')).s,503);process.env.CROSSFITOS_KEY='test-key';
 a.equal((await run('../usage')).s,404);a.equal((await run('snatch','POST')).s,405);a.equal(calls.length,0);
 let r=await run('snatch');a.equal(r.s,200);a.equal(calls[0][1].headers.Authorization,'Bearer test-key');a(!JSON.stringify(r).includes('test-key'));a(r.h['Cache-Control'].includes('s-maxage=3600'));
 rep.j=good({media_expires_at:new Date(Date.now()+300e3).toISOString()});a(+(await run('snatch')).h['Cache-Control'].match(/s-maxage=(\d+)/)[1]<300);
 for(const x of[{media_expires_at:'x'},{clip:{url:'https://evil.test/c.mp4'}},{clip:null}]){rep.j=good(x);r=await run('snatch');a.equal(r.s,502);a.equal(r.h['Cache-Control'],'no-store')}
 rep.ok=false;rep.status=429;a.equal((await run('snatch')).s,502);console.log('OK')})().catch(e=>{console.error(e);process.exit(1)});
