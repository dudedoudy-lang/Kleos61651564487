// Interactive map page against the real Worker (fake Supabase): login, starter content, filtered views, live sync, saving, preview.
const {chromium}=require('playwright');const crypto=require('crypto');
let pass=0,fail=0;const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c?'':' '+JSON.stringify(x)));c?pass++:fail++};
const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const srv=await import(require('./paths.js').url('e2e_server.mjs'));await srv.start();const B='http://localhost:8787';
delete srv.env.TABLE_CODE;srv.db.clear();srv.mapClear();
// what the server must end up with after the first GM visit: the starter content plus the places from the vault
const W=await import(require('./paths.js').rootUrl('worker/index.js'));
const fin=new Map(W.starterRows().map(r=>[r.id,r]));{const c=W.loreChanges([...fin.values()]);c.dels.forEach(k=>fin.delete(k));c.puts.forEach(r=>fin.set(r.id,r))}
const EXP={rows:fin.size,layers:[...fin.values()].filter(r=>r.kind==='layer').length,items:[...fin.values()].filter(r=>r.kind==='item').length};
const pubL=new Set([...fin.values()].filter(r=>r.kind==='layer'&&r.data.pub).map(r=>r.data.id));
EXP.visible=[...fin.values()].filter(r=>r.kind==='item'&&pubL.has(r.data.layer)&&r.data.vis==='all').length;
const HID=[...fin.values()].filter(r=>r.kind==='item'&&!(pubL.has(r.data.layer)&&r.data.vis==='all')).map(r=>r.data.name);
const REV=[...fin.values()].find(r=>r.kind==='item'&&pubL.has(r.data.layer)&&Array.isArray(r.data.vis)&&r.data.vis.length===0&&[...fin.values()].filter(x=>x.kind==='item'&&x.data.name===r.data.name).length===1).data.name;
const GMN=[...fin.values()].filter(r=>r.kind==='item'&&r.data.gm).map(r=>r.data.gm.slice(0,40));
const H=(u,p)=>crypto.createHash('sha256').update(u+'|kleos|'+p).digest('hex');
const put=(k,v)=>srv.db.set(k,{value:v,updated_at:new Date().toISOString()});
put('kacc',{tom:{id:'mj',h:H('tom','gmpassword1'),must:0,off:0},bob:{id:'p1',h:H('bob','bobpassword1'),must:0,off:0},cy:{id:'p2',h:H('cy','cypassword12'),must:0,off:0}});
put('kch/p1',{name:'Alexios'});put('kch/p2',{name:'Brienne'});put('kch/p3',{name:'Cleon'});
const b=await chromium.launch();let errs=[];
const mk=async(w=1100)=>{const c=await b.newContext({viewport:{width:w,height:800}});const p=await c.newPage();p.on('pageerror',e=>{errs.push(e.message);console.log('PAGEERROR',e.message)});return p};
const login=async(p,u,pw)=>{await p.goto(B+'/kleos-map.html');await p.waitForSelector('#lu',{timeout:8000});await p.fill('#lu',u);await p.fill('#lp',pw);await p.click('#lgo');
 await p.waitForFunction(()=>typeof ME!=='undefined'&&ME&&document.querySelector('#loading').style.display==='none',null,{timeout:10000})};
const until=async(f,ms=8000)=>{const t=Date.now();while(Date.now()-t<ms){if(await f())return true;await sl(100)}return false};
const names=p=>p.evaluate(()=>S.items.map(i=>i.name).sort());
// ---- GM: login screen, starter content
const G=await mk();
await G.goto(B+'/kleos-map.html');await G.waitForSelector('#lu');
ok(await G.evaluate(()=>!!document.querySelector('.ov')),'not logged in: the map asks for a login (nothing loads before)');
await G.fill('#lu','tom');await G.fill('#lp','wrong');await G.click('#lgo');await G.waitForFunction(()=>/Wrong/.test(document.querySelector('#lm').textContent));
ok(true,'wrong password: message shown, overlay stays');
await G.fill('#lp','gmpassword1');await G.click('#lgo');
await G.waitForFunction(()=>typeof ME!=='undefined'&&ME&&document.querySelector('#loading').style.display==='none',null,{timeout:10000});
ok(await G.evaluate(()=>ME.gm===true&&who==='gm'&&!!TOKEN),'GM logged in');
ok(await until(()=>srv.mapdb.ent.size===EXP.rows),'an empty map gets the starter content and the places once ('+EXP.rows+' rows: '+srv.mapdb.ent.size+')');
const kinds=k=>[...srv.mapdb.ent.values()].filter(r=>r.kind===k).length;
ok(kinds('layer')===EXP.layers&&kinds('layer')===9&&kinds('item')===EXP.items&&kinds('fog')===1&&kinds('pawn')===1,'9 layers (with Legendary peoples and Heroes\' places), '+EXP.items+' elements, a fog zone, a token',[kinds('layer'),kinds('item')]);
ok(await until(()=>G.evaluate(()=>document.querySelectorAll('#layers details.layer').length>=9&&[...document.querySelectorAll('.gm')].every(e=>e.style.display!=='none'))),'GM sees the layer list and the GM tools');
ok(await G.evaluate(()=>document.querySelector('#map canvas, #map .leaflet-tile-container')!==null),'the map itself is drawn');
await G.reload();await G.waitForFunction(()=>typeof ME!=='undefined'&&ME&&document.querySelector('#loading').style.display==='none',null,{timeout:10000});await sl(1200);
ok(srv.mapdb.ent.size===EXP.rows,'reload: the token is kept and the starter content is not added twice');
// ---- fog zones keep the order they were drawn (the server sends them sorted by id): older zones first, new ones by time
const fo=await G.evaluate(async()=>{const a=fogId();await new Promise(r=>setTimeout(r,5));const b=fogId();const keep=S.fog;S.fog=[{id:'zz',reveal:true,pts:[]},{id:b,reveal:true,pts:[]},{id:'f1',reveal:true,pts:[]},{id:a,reveal:false,pts:[]}];const o=fogOrder().map(z=>z.id);S.fog=keep;return{a,b,o}});
ok(fo.a.length===11&&fo.a<fo.b&&JSON.stringify(fo.o)===JSON.stringify(['f1','zz',fo.a,fo.b]),'fog zones: earlier zones first, new ones in the order they were drawn',fo);
await G.evaluate(()=>{map.setView([15,70],5,{animate:false});document.querySelector('#fogsec').closest('details').open=true});await sl(300);
const nf0=await G.evaluate(()=>S.fog.length);
const drawZone=async btn=>{await G.click('#fogsec button:has-text("'+btn+'")');const q=await G.evaluate(()=>{const p=map.latLngToContainerPoint([15,70]),r=map.getContainer().getBoundingClientRect();return[r.left+p.x,r.top+p.y]});
 const pts=[[-70,-70],[0,-85],[70,-70],[85,0],[70,70],[0,85],[-70,70],[-85,0],[-70,-70]];await G.mouse.move(q[0]+pts[0][0],q[1]+pts[0][1]);await G.mouse.down();for(const[a,c]of pts.slice(1))await G.mouse.move(q[0]+a,q[1]+c,{steps:4});await G.mouse.up();await sl(200)};
await drawZone('Reveal a zone');await sl(50);await drawZone('Hide a zone');
ok(await G.evaluate(n=>{const o=fogOrder(),l=o[o.length-1],p=o[o.length-2];return S.fog.length===n+2&&l.reveal===false&&p.reveal===true&&l.id>p.id&&l.id.length===11},nf0),'a zone to reveal, then one to hide drawn over it: both kept, the hiding one last');
ok(await until(()=>[...srv.mapdb.ent.values()].filter(r=>r.kind==='fog').length===nf0+2),'…and both saved on the server');
await G.reload();await G.waitForFunction(()=>typeof ME!=='undefined'&&ME&&document.querySelector('#loading').style.display==='none',null,{timeout:10000});await sl(800);
ok(await G.evaluate(()=>{const o=fogOrder();return o.length>=3&&o[o.length-1].reveal===false&&o[o.length-2].reveal===true}),'after a reload the hiding zone is still the last one');
await G.evaluate(()=>{document.querySelector('#fogsec').closest('details').open=true});
await G.click('#fogsec button:has-text("Undo last zone")');
ok(await G.evaluate(n=>{const o=fogOrder();return S.fog.length===n+1&&o[o.length-1].reveal===true},nf0),'"Undo last zone" takes back the last zone drawn, not the first');
await G.click('#fogsec button:has-text("Undo last zone")');
ok(await until(()=>[...srv.mapdb.ent.values()].filter(r=>r.kind==='fog').length===nf0)&&await G.evaluate(n=>S.fog.length===n,nf0),'…and the earlier one too: back to the starting zone');
// ---- player
const P1=await mk();await login(P1,'bob','bobpassword1');
ok(await P1.evaluate(()=>ME.gm===false&&who==='p1'),'player logged in as player 1');
const n1=await names(P1);
ok(n1.length===EXP.visible&&!n1.some(n=>HID.includes(n)),'player 1 gets '+EXP.visible+' of the '+EXP.items+' elements: nothing hidden ('+n1.length+')');
ok(await P1.evaluate(()=>[...document.querySelectorAll('.gm')].every(e=>e.style.display==='none')&&document.querySelector('#whorow').style.display==='none'),'player sees no GM tools and no "view as"');
ok(await P1.evaluate(h=>{const t=JSON.stringify(S);return !h.some(n=>t.includes(JSON.stringify(n).slice(1,-1)))},HID),'hidden names are not even in the page memory');
ok(await P1.evaluate(g=>{const t=JSON.stringify(S);return !('gm' in (S.items[0]||{}))&&!S.items.some(i=>'gm' in i)&&!g.some(x=>t.includes(JSON.stringify(x).slice(1,-1)))},GMN),'GM notes are not in the player page memory, nor the page source');
ok(await P1.evaluate(g=>!g.some(x=>document.documentElement.innerHTML.includes(x)),GMN)&&!GMN.some(x=>require('fs').readFileSync(require('path').join(__dirname,'..','app','kleos-map.html'),'utf8').includes(x)),'GM notes are not in the map page file either');
// ---- live sync: GM reveals one element to player 1
await G.evaluate(n=>{const it=S.items.find(i=>i.name===n);it.vis=['p1'];save()},REV);
ok(await until(()=>{const r=[...srv.mapdb.ent.values()].find(r=>r.data.name===REV);return r&&Array.isArray(r.data.vis)&&r.data.vis[0]==='p1'}),'GM change is saved on the server');
await P1.evaluate(()=>sync());ok(await until(async()=>(await names(P1)).includes(REV)),'player 1 receives it with the next poll');
const P2=await mk();await login(P2,'cy','cypassword12');
ok(!(await names(P2)).includes(REV),'player 2 does not');
// ---- notes: private, then shared
await P1.evaluate(()=>{S.notes.push({id:'nn1',owner:who,type:'point',name:'My secret',desc:'for me',pts:[[38,23]],share:[]});save()});
ok(await until(()=>srv.mapdb.ent.has('note:nn1')&&srv.mapdb.ent.get('note:nn1').owner==='p1'),'a player note is saved with its owner');
await G.evaluate(()=>sync());await P2.evaluate(()=>sync());await sl(400);
ok(await G.evaluate(()=>!S.notes.some(n=>n.id==='nn1'))&&await P2.evaluate(()=>!S.notes.some(n=>n.id==='nn1')),'a private note is invisible to the GM and to other players');
await P1.evaluate(()=>{S.notes.find(n=>n.id==='nn1').share=['gm'];save()});
ok(await until(()=>{const r=srv.mapdb.ent.get('note:nn1');return r&&r.data.share[0]==='gm'}),'player shares it with the GM only');
await G.evaluate(()=>sync());ok(await until(()=>G.evaluate(()=>S.notes.some(n=>n.id==='nn1'))),'GM now sees it');
await P2.evaluate(()=>sync());await sl(300);ok(await P2.evaluate(()=>!S.notes.some(n=>n.id==='nn1')),'player 2 still does not');
// ---- GM draws a zone note-free: colours reach everybody
await G.evaluate(()=>{S.players[0].color='#112233';save()});
ok(await until(()=>srv.mapdb.meta.cfg.pcolors&&srv.mapdb.meta.cfg.pcolors.p1==='#112233'),'GM changes a player colour');
await P2.evaluate(()=>sync());ok(await until(()=>P2.evaluate(()=>S.players.find(p=>p.id==='p1').color==='#112233')),'…and others receive it');
// ---- GM notes in the element window: the GM reads and edits them, they are saved, players never get them
await G.evaluate(()=>{const it=S.items.find(i=>i.name==='Athens');L.popup().setLatLng(it.pts[0]).setContent(gmPopup(it)).openOn(map)});await sl(300);
const gmTa=await G.evaluate(()=>{const ta=[...document.querySelectorAll('.leaflet-popup-content textarea')];return {n:ta.length,hint:/GM notes \(never shown to players\)/.test(document.querySelector('.leaflet-popup-content').textContent),desc:ta[0]&&ta[0].value,gm:ta[ta.length-1].value,ph:ta[0]&&ta[0].placeholder}});
ok(gmTa.n===2&&gmTa.hint&&/Athena/.test(gmTa.desc)&&/Tension/.test(gmTa.gm)&&/players can read/.test(gmTa.ph),'the GM window shows the description (players can read it) and the GM notes, both filled',gmTa);
await G.evaluate(()=>{const ta=[...document.querySelectorAll('.leaflet-popup-content textarea')].pop();ta.value='Secret: the oracle lies.';ta.dispatchEvent(new Event('input',{bubbles:true}))});
ok(await until(()=>{const r=srv.mapdb.ent.get('item:'+[...srv.mapdb.ent.keys()].find(k=>srv.mapdb.ent.get(k).data.name==='Athens').slice(5));return r&&r.data.gm==='Secret: the oracle lies.'}),'an edited GM note is saved on the server');
await P1.evaluate(()=>sync());await sl(500);
ok(await P1.evaluate(()=>!JSON.stringify(S).includes('the oracle lies')&&!document.documentElement.innerHTML.includes('the oracle lies')),'…and the player does not receive it');
await P1.evaluate(()=>{const it=S.items.find(i=>i.name==='Athens');L.popup().setLatLng(it.pts[0]).setContent(readPopup(it.name,it.desc,'Cities')).openOn(map)});await sl(200);
ok(await P1.evaluate(()=>!document.querySelector('.leaflet-popup-content textarea')&&/Athena/.test(document.querySelector('.leaflet-popup-content').textContent)),'a player opening the same place reads the description only, with no field for notes');
await G.evaluate(()=>map.closePopup());await sl(300);
// ---- an open popup holds back incoming changes, then they arrive
await G.evaluate(()=>{L.popup().setLatLng([38,23]).setContent('editing').openOn(map)});
await P1.evaluate(()=>{S.notes.find(n=>n.id==='nn1').name='Renamed';save()});
ok(await until(()=>srv.mapdb.ent.get('note:nn1').data.name==='Renamed'),'player renames the note');
await G.evaluate(()=>sync());await sl(300);
ok(await G.evaluate(()=>S.notes.find(n=>n.id==='nn1').name!=='Renamed'&&!!pending),'GM has a popup open: the new state waits');
await G.evaluate(()=>map.closePopup());
ok(await until(()=>G.evaluate(()=>S.notes.find(n=>n.id==='nn1').name==='Renamed')),'…and is applied when the popup closes');
// ---- preview as a player (GM only), read-only
await G.selectOption('#who','p2');
ok(await until(()=>G.evaluate(()=>pvm===true&&S.items.length>0&&S.items.every(i=>!('vis' in i)))),'GM previews as player 2');
ok(!(await names(G)).some(n=>HID.includes(n))&&(await names(G)).length===EXP.visible&&await G.evaluate(()=>!S.items.some(i=>'gm' in i)),'the preview shows what player 2 sees ('+(await names(G)).length+')');
ok(await G.evaluate(()=>[...document.querySelectorAll('.gm')].every(e=>e.style.display==='none')&&/read-only/.test(document.querySelector('#pvbar').textContent)),'GM tools are hidden and a banner says it is read-only');
const before=JSON.stringify([...srv.mapdb.ent.keys()].sort());
await G.evaluate(()=>{S.items[0].name='VANDAL';save()});await sl(1000);
ok([...srv.mapdb.ent.values()].every(r=>r.data.name!=='VANDAL'),'nothing is saved from the preview');
await G.selectOption('#who','gm');
ok(await until(()=>G.evaluate(n=>pvm===false&&S.items.length===n,EXP.items)),'back to GM: everything again');
ok(await G.evaluate(()=>!S.items.some(i=>i.name==='VANDAL')),'…and the preview edit is gone');
// ---- session end and table code
await P2.evaluate(()=>{TOKEN='broken';setTimeout(()=>sync(true),0)});
ok(await until(()=>P2.evaluate(()=>!!document.querySelector('.ov #lu'))),'an invalid token brings the login back');
srv.env.TABLE_CODE='tablecode123';srv.mapReset();
const C=await mk();await C.goto(B+'/kleos-map.html');
await C.waitForSelector('#lu');await C.fill('#lu','bob');await C.fill('#lp','bobpassword1');await C.click('#lgo');
ok(await until(()=>C.evaluate(()=>!!document.querySelector('#gc'))),'with a table code set, the map asks for it when logging in');
await C.fill('#gc','wrongcode123');await C.click('#gok');
ok(await until(()=>C.evaluate(()=>/Wrong code/.test((document.querySelector('#gm')||{}).textContent||''))),'a wrong code is refused');
await C.fill('#gc','tablecode123');await C.click('#gok');
await C.waitForFunction(()=>typeof ME!=='undefined'&&ME&&document.querySelector('#loading').style.display==='none',null,{timeout:10000});
ok(await C.evaluate(()=>ME.id==='p1'&&localStorage.getItem('kleos-gate')==='tablecode123'),'code accepted and remembered, login works');
delete srv.env.TABLE_CODE;
// ---- token handed over by the site
const tokRes=await fetch(B+'/api/map/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({u:'cy',p:'cypassword12'})}).then(r=>r.json());
const ctx=await b.newContext({viewport:{width:390,height:800}});await ctx.addInitScript(t=>localStorage.setItem('kleos_map_tok',JSON.stringify(t)),{t:tokRes.token,u:'cy',e:tokRes.exp});
const M=await ctx.newPage();M.on('pageerror',e=>{errs.push(e.message);console.log('PAGEERROR',e.message)});await M.goto(B+'/kleos-map.html');
await M.waitForFunction(()=>typeof ME!=='undefined'&&ME&&document.querySelector('#loading').style.display==='none',null,{timeout:10000});
ok(await M.evaluate(()=>ME.id==='p2'&&!document.querySelector('.ov')),'a token left by the site opens the map straight away, no second login');
ok(await M.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'phone width: no horizontal overflow');
await M.click('#toggle');ok(await M.evaluate(()=>document.querySelector('#panel').classList.contains('open')),'phone: the menu button opens the menu');
await M.mouse.click(195,60);await sl(250);
ok(await M.evaluate(()=>!document.querySelector('#panel').classList.contains('open')),'phone: tapping the map puts the open menu away');
// ---- pause message from the site
await M.evaluate(()=>postMessage({kleosMap:'hide'},location.origin));await sl(100);
const reads0=srv.st.mapReads;await sl(4600);ok(srv.st.mapReads===reads0,'while the site hides the map tab, it stops polling');
await M.evaluate(()=>postMessage({kleosMap:'show'},location.origin));await sl(300);
ok(await M.evaluate(()=>paused===false),'…and resumes when shown');
ok(errs.length===0,'no page errors',errs);
console.log(`\nPASS ${pass} FAIL ${fail}`);await b.close();srv.stop();process.exit(fail?1:0)})();
