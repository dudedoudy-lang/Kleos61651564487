// The Map tab of the site: lazy frame, login handed over, pause when hidden, cleaned at logout.
const {chromium}=require('playwright');const crypto=require('crypto');
let pass=0,fail=0;const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c?'':' '+JSON.stringify(x)));c?pass++:fail++};
const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const srv=await import(require('./paths.js').url('e2e_server.mjs'));await srv.start();const B='http://localhost:8787';
delete srv.env.TABLE_CODE;srv.db.clear();srv.mapClear();
const H=(u,p)=>crypto.createHash('sha256').update(u+'|kleos|'+p).digest('hex');
const put=(k,v)=>srv.db.set(k,{value:v,updated_at:new Date().toISOString()});
put('kacc',{tom:{id:'mj',h:H('tom','gmpassword1'),must:0,off:0},bob:{id:'p1',h:H('bob','bobpassword1'),must:0,off:0}});
put('kch/p1',{name:'Alexios'});put('kch/p2',{name:'Brienne'});
const b=await chromium.launch();const errs=[];
const mk=async(w=1100,h=800)=>{const c=await b.newContext({viewport:{width:w,height:h}});const p=await c.newPage();p.on('pageerror',e=>{errs.push(e.message);console.log('PAGEERROR',e.message)});p.reqs=[];p.on('request',r=>p.reqs.push(r.url()));return p};
const until=async(f,ms=9000)=>{const t=Date.now();while(Date.now()-t<ms){if(await f())return true;await sl(100)}return false};
const login=async(p,u,pw)=>{await p.goto(B+'/');await p.waitForSelector('#lu');await p.fill('#lu',u);await p.fill('#lp',pw);await p.click('#lgo');await p.waitForFunction(()=>!!S.me&&!!document.querySelector('#nav button'))};
const frame=p=>p.frames().find(f=>f.url().includes('kleos-map.html'));
// ---- GM
const G=await mk();await login(G,'tom','gmpassword1');
ok(await G.evaluate(()=>[...document.querySelectorAll('#nav button')].map(b=>b.textContent).join().includes('Map')),'GM has a Map tab');
ok(await G.evaluate(()=>{const t=[...document.querySelectorAll('#nav button')].map(b=>b.dataset.t);return t.indexOf('map')===t.indexOf('quests')+1}),'…right after Quests');
ok(!G.reqs.some(u=>u.includes('kleos-map')),'the map is not loaded until the tab is opened (lazy)');
ok(await until(()=>G.evaluate(()=>{try{return !!JSON.parse(localStorage.getItem('kleos_map_tok')).t}catch(e){return false}})),'the login handed a map token to the browser');
await G.click('#nav [data-t="map"]');
ok(await until(()=>!!frame(G)),'opening the tab loads the map in a frame');
const F=frame(G);await F.waitForFunction(()=>typeof ME!=='undefined'&&ME&&document.querySelector('#loading').style.display==='none',null,{timeout:12000});
ok(await F.evaluate(()=>ME.gm===true&&!document.querySelector('.ov')),'the map is already logged in as the GM (no second login)');
const box=await G.evaluate(()=>{const f=document.querySelector('#mapf').getBoundingClientRect(),h=document.querySelector('header').getBoundingClientRect(),n=document.querySelector('#nav').getBoundingClientRect();return{ft:f.top,fb:f.bottom,hb:h.bottom,nt:n.top,w:f.width,iw:innerWidth}});
ok(Math.abs(box.ft-box.hb)<2&&Math.abs(box.fb-box.nt)<2&&box.w===box.iw,'the frame fills the space between the header and the tabs',box);
await F.evaluate(()=>{window.__mark=1});
await G.evaluate(()=>draw());await sl(300);
ok(await F.evaluate(()=>window.__mark===1),'a redraw of the site does not reload the map');
await G.click('#nav [data-t="quests"]');await sl(300);
ok(await G.evaluate(()=>!document.body.classList.contains('onmap')&&getComputedStyle(document.querySelector('#mapf')).display==='none'),'another tab hides the map');
ok(await F.evaluate(()=>paused===true),'…and the map stops polling');
await G.click('#nav [data-t="map"]');await sl(300);
ok(await F.evaluate(()=>paused===false)&&await G.evaluate(()=>document.body.classList.contains('onmap')),'coming back shows it again and resumes');
ok(await F.evaluate(()=>S.layers.length>=9),'the map has its content (starter map and places)');
// ---- player
const P=await mk(390,780);await login(P,'bob','bobpassword1');
ok(await P.evaluate(()=>[...document.querySelectorAll('#nav button')].some(b=>b.dataset.t==='map')),'a player has the Map tab');
await P.evaluate(()=>{const n=document.querySelector('#nav');n.querySelector('[data-t="map"]').click()});
ok(await until(()=>!!frame(P)),'player opens the map');
const FP=frame(P);await FP.waitForFunction(()=>typeof ME!=='undefined'&&ME&&document.querySelector('#loading').style.display==='none',null,{timeout:12000});
const rows=[...srv.mapdb.ent.values()],pubL=new Set(rows.filter(r=>r.kind==='layer'&&r.data.pub).map(r=>r.data.id)),NV=rows.filter(r=>r.kind==='item'&&pubL.has(r.data.layer)&&r.data.vis==='all').length,NA=rows.filter(r=>r.kind==='item').length;
ok(await FP.evaluate(n=>ME.id==='p1'&&ME.gm===false&&S.items.length===n,NV)&&NV<NA,'logged in as the player, sees '+NV+' of '+NA+' elements');
ok(await P.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'phone width: no horizontal overflow on the site');
// ---- logout
await G.evaluate(()=>document.querySelector('#exit').click());await sl(500);
ok(await G.evaluate(()=>localStorage.getItem('kleos_map_tok')===null&&!document.body.classList.contains('onmap')&&!document.querySelector('#mapf').dataset.on),'Exit: token removed, frame unloaded, map hidden');
ok(await G.evaluate(()=>!!document.querySelector('#lu')),'…and the login screen is visible');
// ---- a session older than the feature (no token): the map asks for the password itself
const R=await mk();await login(R,'bob','bobpassword1');await sl(800);
await R.evaluate(()=>localStorage.removeItem('kleos_map_tok'));await R.reload();await R.waitForFunction(()=>!!S.me&&!!document.querySelector('#nav button'));
await R.evaluate(()=>document.querySelector('#nav [data-t="map"]').click());
const FR=await (async()=>{await until(()=>!!frame(R));return frame(R)})();
ok(await until(async()=>{try{return await FR.evaluate(()=>!!document.querySelector('.ov #lu'))}catch(e){return false}}),'resumed session without a token: the map shows its own login');
ok(errs.length===0,'no page errors',errs);
console.log(`\nPASS ${pass} FAIL ${fail}`);await b.close();srv.stop();process.exit(fail?1:0)})();
