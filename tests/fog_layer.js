// Terra incognita: the fog is a layer in the panel, a parchment that covers everything for players (map, places, routes, zones)
// except the party token and their own notes, and it follows every step of a move or a zoom (no cut edge).
const {chromium}=require('playwright');const crypto=require('crypto');
let pass=0,fail=0;const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c?'':' '+JSON.stringify(x)));c?pass++:fail++};
const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const srv=await import(require('./paths.js').url('e2e_server.mjs'));await srv.start();const B='http://localhost:8787';
delete srv.env.TABLE_CODE;srv.db.clear();srv.mapClear();
const H=(u,p)=>crypto.createHash('sha256').update(u+'|kleos|'+p).digest('hex');
const put=(k,v)=>srv.db.set(k,{value:v,updated_at:new Date().toISOString()});
put('kacc',{tom:{id:'mj',h:H('tom','gmpassword1'),must:0,off:0},bob:{id:'p1',h:H('bob','bobpassword1'),must:0,off:0}});
put('kch/p1',{name:'Alexios'});
const b=await chromium.launch();const errs=[];
const mk=async(w=1100,h=800)=>{const c=await b.newContext({viewport:{width:w,height:h}});const p=await c.newPage();p.on('pageerror',e=>{errs.push(e.message);console.log('PAGEERROR',e.message)});return p};
const login=async(p,u,pw)=>{await p.goto(B+'/kleos-map.html');await p.waitForSelector('#lu',{timeout:8000});await p.fill('#lu',u);await p.fill('#lp',pw);await p.click('#lgo');
 await p.waitForFunction(()=>typeof ME!=='undefined'&&ME&&document.querySelector('#loading').style.display==='none',null,{timeout:10000})};
const until=async(f,ms=8000)=>{const t=Date.now();while(Date.now()-t<ms){if(await f())return true;await sl(100)}return false};
// alpha of the fog canvas where a place is on the screen (0 = open map, 255 = parchment), null if it is off screen
const alphaAt=(p,lat,lng)=>p.evaluate(([a,o])=>{const q=map.latLngToContainerPoint([a,o]),s=map.getSize();if(q.x<0||q.y<0||q.x>=s.x||q.y>=s.y)return null;const d=fogC.width/s.x;return fogC.getContext('2d').getImageData(Math.round(q.x*d),Math.round(q.y*d),1,1).data[3]},[lat,lng]);
const iptsAt=p=>p.evaluate(()=>group.getLayers().filter(m=>m.options.pane==='ipts').map(m=>[+m.getLatLng().lat.toFixed(1),+m.getLatLng().lng.toFixed(1)]));
const has=(list,lat,lng)=>list.some(q=>q[0]===lat&&q[1]===lng);
// ---- GM
const G=await mk();await login(G,'tom','gmpassword1');
ok(await until(()=>G.evaluate(()=>document.querySelectorAll('#layers details.layer').length>=9)),'GM sees the layer list');
ok(await G.evaluate(()=>{const f=document.querySelector('#layers details.layer summary');return /Terra incognita/.test(f.textContent)&&!!f.querySelector('input[type=checkbox]')}),'Terra incognita is the first layer, with its checkbox');
ok(await G.evaluate(()=>!document.querySelector('#fogsec')&&![...document.querySelectorAll('summary')].some(s=>/Fog of war/.test(s.textContent))),'the old "Fog of war" section is gone');
await G.evaluate(()=>{document.querySelector('#layers details.layer').open=true});
ok(await G.evaluate(()=>{const t=[...document.querySelectorAll('#layers details.layer')[0].querySelectorAll('button')].map(b=>b.textContent);return ['Reveal a zone','Hide a zone','Undo last zone'].every(x=>t.includes(x))}),'its tools are inside the layer: reveal, hide, undo');
const z=await G.evaluate(()=>{const g=n=>+getComputedStyle(map.getPane(n)).zIndex;return{ipts:g('ipts'),ilines:g('ilines'),ilbl:g('ilbl'),fog:g('fog'),lines:g('lines'),marker:g('markerPane'),zones:g('zones')}});
ok(z.ilines<z.fog&&z.ipts<z.fog&&z.ilbl<z.fog&&z.zones<z.fog&&z.fog<z.lines&&z.lines<z.marker,'places, routes, labels and zones sit under the fog; note lines, notes and the token above it',z);
ok(await G.evaluate(()=>fogC.style.opacity==='0.5'&&fogC.style.display===''),'the GM sees the parchment see-through');
// GM unticks the layer: hidden on the GM screen only, remembered
await G.click('#layers details.layer summary input[type=checkbox]');
ok(await G.evaluate(()=>fogC.style.display==='none'&&pref().fogOff===true),'unticking hides it on the GM screen');
await G.click('#layers details.layer summary input[type=checkbox]');
ok(await G.evaluate(()=>fogC.style.display===''&&!pref().fogOff),'ticking shows it again');
// content: a place outside the unknown lands, one inside, a route inside, a zone each
await G.evaluate(()=>{
 const l=S.layers.find(l=>l.id==='politics');l.legend.push({id:'c1',color:'#a8322d',label:'Cat'});
 S.items.push({id:'nc1',layer:'cities',type:'point',name:'Near city',desc:'known',pts:[[38.5,23.5]],vis:'all'},
  {id:'fc1',layer:'cities',type:'point',name:'Far city',desc:'unknown',pts:[[15,70]],vis:'all'},
  {id:'fl1',layer:'roads',type:'line',name:'Far road',desc:'',pts:[[15,70],[16,72],[17,75]],vis:'all'},
  {id:'mx1',layer:'roads',type:'line',name:'Half road',desc:'',pts:[[38.5,23.5],[30,50],[15,70]],vis:'all'},
  {id:'nz1',layer:'politics',type:'zone',name:'Near zone',desc:'known zone',pts:[[37,22],[37,25],[39,25],[39,22]],vis:'all',cat:'c1'},
  {id:'fz1',layer:'politics',type:'zone',name:'Far zone',desc:'unknown zone',pts:[[14,69],[14,72],[17,72],[17,69]],vis:'all',cat:'c1'});save()});
ok(await until(()=>srv.mapdb.ent.has('item:fz1')&&srv.mapdb.ent.has('item:fc1')),'GM saved the test places');
await G.evaluate(()=>{map.setView([38.5,23.5],8,{animate:false})});await sl(300);
ok(has(await iptsAt(G),15,70)&&has(await iptsAt(G),38.5,23.5),'GM sees every place, also in the unknown lands');
// ---- player
const P=await mk();await login(P,'bob','bobpassword1');
ok(await P.evaluate(()=>who==='p1'&&fogC.style.opacity==='1'&&fogC.style.display===''),'player: the parchment is opaque');
ok(await until(()=>P.evaluate(()=>S.items.some(i=>i.name==='Far city'))),'the server sends the player the places that are visible to the table (the fog is not what hides them)');
await P.evaluate(()=>{map.setView([38.5,23.5],8,{animate:false})});await sl(400);
let pl=await iptsAt(P);
ok(has(pl,38.5,23.5)&&!has(pl,15,70),'a place in the open map is drawn, the same kind of place in the unknown lands is not',pl);
ok(await P.evaluate(()=>{const t=document.querySelector('#layers').textContent;return /Near city/.test(t)&&!/Far city/.test(t)&&!/Far road/.test(t)&&/Half road/.test(t)}),'the layer list shows only what is not entirely in the unknown lands');
ok(await P.evaluate(()=>{const first=group.getLayers().filter(m=>m.options.pane==='ilines').map(m=>m.getLatLngs()[0]);return !first.some(q=>Math.abs(q.lat-15)<.01)&&first.some(q=>Math.abs(q.lat-38.5)<.01&&Math.abs(q.lng-23.5)<.01)}),'a route entirely in the unknown lands is not drawn; one that is partly in the open is');
// zones: the click on the map opens a zone window only where the map is open
await P.evaluate(()=>{pref().zone='politics';refresh()});
const clickAt=(lat,lng)=>P.evaluate(([a,o])=>{map.closePopup();map.fire('click',{latlng:L.latLng(a,o)});return !!(map._popup&&map._popup.isOpen&&map._popup.isOpen())},[lat,lng]);
ok(await clickAt(38,23.5)===true,'clicking a zone in the open map opens its window');
ok(await clickAt(15.5,70.5)===false,'clicking a zone in the unknown lands does nothing');
await P.evaluate(()=>map.closePopup());
// the token and the player's own notes stay above the parchment
ok(await P.evaluate(()=>{const e=document.querySelector('.pawn');return !!e&&e.closest('.leaflet-pane').classList.contains('leaflet-marker-pane')}),'the party token is in the pane above the fog');
await P.evaluate(()=>{S.notes.push({id:'pn1',owner:who,type:'point',name:'My guess',desc:'',pts:[[15,70]],share:[]},{id:'pn2',owner:who,type:'line',name:'My line',desc:'',pts:[[15,70],[16,72]],share:[]});save();render()});await sl(300);
ok(await P.evaluate(()=>group.getLayers().some(m=>m.options.pane==='markerPane'&&m.getLatLng&&Math.abs(m.getLatLng().lat-15)<.01)&&group.getLayers().some(m=>m.options.pane==='lines')),'the player\'s own note and line are drawn in the unknown lands, above the fog');
// the fog follows each step of a zoom and a move: the same pixel stays open or covered, with no wait for the end of the gesture
const steps=await P.evaluate(async()=>{const out=[];const al=(a,o)=>{const q=map.latLngToContainerPoint([a,o]),s=map.getSize();if(q.x<0||q.y<0||q.x>=s.x||q.y>=s.y)return null;const d=fogC.width/s.x;return fogC.getContext('2d').getImageData(Math.round(q.x*d),Math.round(q.y*d),1,1).data[3]};
 for(const zm of [4,4.5,5,6,7]){map.setView([45.5,10],zm,{animate:false});out.push(['zoom '+zm,al(43,10),al(48.5,10)])}
 map.setView([45.5,10],5,{animate:false});for(const dx of [150,250,-400]){map.panBy([dx,0],{animate:false});out.push(['pan '+dx,al(43,10),al(48.5,10)])}
 return out});
ok(steps.every(s=>(s[1]===0||s[1]===null)&&(s[2]===255||s[2]===null))&&steps.filter(s=>s[1]===0&&s[2]===255).length>=6,'zoom and pan: the open map stays open and the parchment stays on, checked right after each step',steps);
// a real drag, held down: the parchment still covers the whole screen (before, its edge showed until you let go)
await P.evaluate(()=>{map.setView([37,27.5],4.75,{animate:false});window.__me=0;map.on('moveend',()=>window.__me++)});await sl(400);
await P.mouse.move(1000,500);await P.mouse.down();for(let i=1;i<=30;i++)await P.mouse.move(1000-i*28,500);
const dr=await P.evaluate(()=>{const f=fogC.getBoundingClientRect(),m=map.getContainer().getBoundingClientRect(),s=map.getSize(),d=fogC.width/s.x,c=fogC.getContext('2d');
 const px=(x,y)=>c.getImageData(Math.min(fogC.width-1,Math.round(x*d)),Math.min(fogC.height-1,Math.round(y*d)),1,1).data[3];
 return{moveend:window.__me,l:Math.round(f.left-m.left),t:Math.round(f.top-m.top),r:Math.round(m.right-f.right),bt:Math.round(m.bottom-f.bottom),corners:[px(0,0),px(s.x-1,0),px(0,s.y-1),px(s.x-1,s.y-1)]}});
await P.mouse.up();
ok(dr.moveend===0&&dr.l<=1&&dr.t<=1&&dr.r<=1&&dr.bt<=1&&dr.corners.every(a=>a===255),'long drag with the finger down: the parchment covers the screen at every moment',dr);
// the GM reveals the area around the far city by drawing it: players get it, then the GM hides it again and takes the last step back
await G.evaluate(()=>{map.setView([15,70],5,{animate:false})});await sl(300);
const draw=async(btn,box)=>{await G.evaluate(()=>{document.querySelector('#layers details.layer').open=true});
 await G.click('#layers details.layer .body button:has-text("'+btn+'")');
 const q=await G.evaluate(()=>{const p=map.latLngToContainerPoint([15,70]),r=map.getContainer().getBoundingClientRect();return[r.left+p.x,r.top+p.y]});
 const pts=[[-70,-70],[0,-85],[70,-70],[85,0],[70,70],[0,85],[-70,70],[-85,0],[-70,-70]];
 await G.mouse.move(q[0]+pts[0][0],q[1]+pts[0][1]);await G.mouse.down();for(const[a,c]of pts.slice(1)){await G.mouse.move(q[0]+a,q[1]+c,{steps:4})}await G.mouse.up();await sl(200)};
const n0=await G.evaluate(()=>S.fog.length);
await draw('Reveal a zone');
ok(await G.evaluate(n=>S.fog.length===n+1&&S.fog[S.fog.length-1].reveal===true,n0),'drawing with "Reveal a zone" adds a revealed zone');
ok(await until(()=>srv.mapdb.ent.size&&[...srv.mapdb.ent.values()].filter(r=>r.kind==='fog').length===n0+1),'…saved on the server');
await P.evaluate(()=>sync(true));
ok(await until(()=>P.evaluate(()=>S.fog.length>1)),'the player receives the new zone');
await P.evaluate(()=>{map.setView([15,70],8,{animate:false})});await sl(500);
ok(has(await iptsAt(P),15,70)&&await alphaAt(P,15,70)===0,'the far city is now drawn and the parchment is open there');
ok(await P.evaluate(()=>/Far city/.test(document.querySelector('#layers').textContent)),'…and it appears in the layer list');
ok(await G.evaluate(()=>{const o=fogOrder().map(z=>z.id);return o[o.length-1]===S.fog[S.fog.length-1].id&&o.length===S.fog.length}),'zones are kept in the order they were drawn');
await draw('Hide a zone');
await P.evaluate(()=>sync(true));await until(()=>P.evaluate(()=>S.fog.length>2));await sl(500);
ok(!has(await iptsAt(P),15,70)&&await alphaAt(P,15,70)===255,'a zone drawn with "Hide a zone" covers it again, in order');
await G.click('#layers details.layer .body button:has-text("Undo last zone")');
ok(await G.evaluate(n=>S.fog.length===n+1,n0),'"Undo last zone" takes the last one back');
await P.evaluate(()=>sync(true));await until(()=>P.evaluate(()=>S.fog.length===2));
ok(await until(async()=>has(await iptsAt(P),15,70)&&await alphaAt(P,15,70)===0),'…and the player sees the earlier state');
// GM previews as the player
await G.selectOption('#who','p1');
ok(await until(()=>G.evaluate(()=>pvm===true&&fogC.style.opacity==='1')),'preview as a player: the parchment is opaque');
ok(await until(()=>G.evaluate(()=>{if(!S.items.length)return false;map.setView([38.5,23.5],8,{animate:false});return group.getLayers().filter(m=>m.options.pane==='ipts').length>0})),'…and places show');
await G.evaluate(()=>{map.setView([38.5,23.5],8,{animate:false})});
await G.selectOption('#who','gm');
ok(await until(()=>G.evaluate(()=>pvm===false&&fogC.style.opacity==='0.5')),'back to the GM: see-through again');
ok(errs.length===0,'no page errors',errs);
console.log(`\nPASS ${pass} FAIL ${fail}`);await b.close();srv.stop();process.exit(fail?1:0)})();
