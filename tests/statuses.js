const {chromium}=require('playwright');const {mod,sv}=require('./edh.js');
// Admin > Catalog (Perks moved there, Resources, States) and the "Resources and states" section on sheets:
// the GM defines in the Catalog and applies from the Table; a player sees only what the GM shows.
(async()=>{const b=await chromium.launch();let fails=0;
const ok=(n,c,x)=>{console.log((c?"PASS ":"FAIL ")+n+(c?"":" "+JSON.stringify(x)));if(!c)fails++};
for(const W of [320,1000]){
const p=await b.newPage({viewport:{width:W,height:900}});
await p.addInitScript(()=>{const m={};window.storage={get:async k=>m[k]?{value:m[k]}:Promise.reject(new Error('none')),set:async(k,v)=>{m[k]=v}}});
p.on('pageerror',e=>{fails++;console.log('PAGEERR',e.message)});
await p.addInitScript(require('./openall.js'));await p.goto(require('./paths.js').HTML_URL);await p.waitForTimeout(300);
await p.fill('#gu','tom');await p.fill('#g1','gmpassword1');await p.fill('#g2','gmpassword1');await p.click('#ggo');await p.waitForTimeout(250);
await p.evaluate(async()=>{ACC.u.x={id:'p1',h:'x',must:0,off:0};await saveAcc()});
const T=W+" ";
await p.evaluate(async()=>{S.ch.p1.name="Alexios";S.ch.p2.name="Brienne";S.user="x";S.role="mj";S.me="mj";S.spy=null;S.tab="table";await save();draw()});await p.waitForTimeout(150);
const gm=async tab=>{await p.evaluate(t=>{S.role="mj";S.me="mj";S.spy=null;S.tab=t;draw()},tab);await p.waitForTimeout(150)};
const pl=async(me,tab)=>{await p.evaluate(([m,t])=>{S.role="player";S.me=m;S.spy=null;S.tab=t||"combat";draw()},[me,tab]);await p.waitForTimeout(150)};
const openAll=()=>p.evaluate(()=>document.querySelectorAll("#app details").forEach(d=>d.open=true));
const rest=async k=>{await gm("table");await p.click('[data-rtall]');await p.click(`[data-r="${k}"]`);await p.waitForTimeout(300)};

// ---- 1. navigation: GM has five tabs, Admin has five sub-tabs with Catalog between Rules and Log
const navs=await p.evaluate(()=>[...document.querySelectorAll('#nav button')].map(b=>b.textContent.replace(/\d+$/,'')));
ok(T+"GM tabs: Table, Quests, Map, Create, Admin (Perks tab gone)",JSON.stringify(navs)==='["Table","Quests","Map","Create","Admin"]',navs);
await gm("acc");
ok(T+"Admin sub-tabs: Accounts, Server, Rules, Catalog, Log",await p.$$eval('#app .subt button',x=>x.map(b=>b.textContent).join(","))==="Accounts,Server,Rules,Catalog,Log");
await p.evaluate(()=>{S.tab="pks";draw()});await p.waitForTimeout(150);
ok(T+"an old 'pks' tab opens Admin on Catalog",await p.evaluate(()=>S.tab==="acc"&&document.querySelector('#app .subt .on').dataset.adm==="cat"));
ok(T+"Catalog: Perks, Resources, States, Lists, Custom fields dropdowns, all closed",await p.$$eval('#app>details.cdd>summary',x=>x.map(e=>e.childNodes[0].textContent.trim()).join(","))==="Perks,Resources,States,Lists,Custom fields"&&await p.$$eval('#app>details.cdd[open]',x=>x.length)===0);
ok(T+"Catalog > Perks keeps the four categories",await p.$$eval('#app>details.cdd:first-of-type>details.cdd',x=>x.length)===4);
ok(T+"Rules sub-tab is untouched (rule texts and game numbers, nothing from the Catalog)",await (async()=>{await p.click('[data-adm="rules"]');await p.waitForTimeout(250);const r=await p.evaluate(()=>/Game numbers/.test(document.querySelector('#app').textContent)&&/Export all rules/.test(document.querySelector('#app').textContent)&&!!document.querySelector('[data-ke]')&&!document.querySelector('#rsok,[data-rse],[data-pke]'));await p.click('[data-adm="cat"]');await p.waitForTimeout(200);return r})());

// ---- 2. define resources and states in the Catalog
await openAll();await p.waitForTimeout(100);
const mk=async(n,mx,z,shape,vis,ed)=>{await p.fill('#rsn',n);await p.fill('#rsm',String(mx));await p.fill('#rsz',String(z));await p.selectOption('#rss',shape);await p.selectOption('#rsv',vis);await p.selectOption('#rse',ed);await p.click('#rsok');await p.waitForTimeout(300);await openAll();await p.waitForTimeout(100)};
await mk("Fate",3,3,"pips","gm","1");await mk("Corruption",10,0,"bar","pl","0");await mk("Doom clock",6,0,"pips","gm","0");
const rs=await p.evaluate(()=>JSON.parse(JSON.stringify(S.cfg.rs)).map(d=>({n:d.n,max:d.max,v0:d.v0,st:d.st,dv:d.dv,de:d.de})));
ok(T+"three resources stored with their defaults",JSON.stringify(rs)==='[{"n":"Fate","max":3,"v0":3,"st":"pips","dv":"gm","de":1},{"n":"Corruption","max":10,"v0":0,"st":"bar","dv":"pl","de":0},{"n":"Doom clock","max":6,"v0":0,"st":"pips","dv":"gm","de":0}]',rs);
ok(T+"empty name is refused",await (async()=>{await p.fill('#rsn','');await p.click('#rsok');await p.waitForTimeout(200);return await p.evaluate(()=>S.cfg.rs.length)===3})());
await p.fill('#sxn','Poisoned');await p.selectOption('#sxu','rounds');await p.fill('#sxr','3');await p.selectOption('#sxv','gm');await p.click('#sxok');await p.waitForTimeout(300);await openAll();
await p.fill('#sxn','Blessed');await p.selectOption('#sxu','long');await p.selectOption('#sxv','pl');await p.click('#sxok');await p.waitForTimeout(300);await openAll();
await p.fill('#sxn','Dazed');await p.selectOption('#sxu','short');await p.selectOption('#sxv','pl');await p.click('#sxok');await p.waitForTimeout(300);await openAll();
const sx=await p.evaluate(()=>S.cfg.sx.map(d=>[d.n,d.un,d.r,d.dv].join("|")));
ok(T+"three states stored",JSON.stringify(sx)==='["Poisoned|rounds|3|gm","Blessed|long|3|pl","Dazed|short|3|pl"]',sx);
ok(T+"catalog rows show on how many sheets each is used",/On 0 sheets/.test(await p.innerText('#app')));
const id=await p.evaluate(()=>({fate:S.cfg.rs[0].id,cor:S.cfg.rs[1].id,doom:S.cfg.rs[2].id,poi:S.cfg.sx[0].id,ble:S.cfg.sx[1].id,daz:S.cfg.sx[2].id}));

// ---- 3. apply from the Table
await gm("table");await openAll();await p.waitForTimeout(100);
ok(T+"Table: each sheet has a 'Resources and states' section (closed by default)",await p.$$eval('details.pkc.sub[data-fold^="rs_"]',x=>x.length)===await p.evaluate(()=>Object.keys(S.ch).length));
await p.selectOption('[data-rsg="ra|p1"]',id.fate);await p.waitForTimeout(300);await openAll();
await p.selectOption('[data-rsg="ra|p1"]',id.cor);await p.waitForTimeout(300);await openAll();
await p.selectOption('[data-rsg="sa|p1"]',id.poi);await p.waitForTimeout(300);await openAll();
await p.selectOption('[data-rsg="sa|p1"]',id.ble);await p.waitForTimeout(300);await openAll();
const c1=await p.evaluate(()=>JSON.parse(JSON.stringify([S.ch.p1.rs,S.ch.p1.sx])));
ok(T+"applied: starting values and the catalog's default visibility",JSON.stringify(c1)===`[[{"i":"${id.fate}","v":3,"s":"gm","e":1},{"i":"${id.cor}","v":0,"s":"pl","e":0}],[{"i":"${id.poi}","r":3,"s":"gm"},{"i":"${id.ble}","r":0,"s":"pl"}]]`,c1);
ok(T+"an applied item leaves the 'add' list",await p.$$eval('[data-rsg="ra|p1"] option',x=>x.map(o=>o.textContent).join("|"))==="+ Add resource ▾|Doom clock");
ok(T+"the log records it",await p.evaluate(()=>S.log.some(l=>/resource added: “Fate”/.test(l[2]))&&S.log.some(l=>/state added: “Poisoned”/.test(l[2]))));

// ---- 4. what the player sees
await pl("p1");
ok(T+"player: window is closed by default, with a short summary",await p.evaluate(()=>{const d=document.querySelector('details[data-cd="status"]');return !!d&&!d.open&&/1 state/.test(d.querySelector('summary').textContent)}));
ok(T+"player: window sits between Abilities and Benefits",await p.evaluate(()=>{const k=[...document.querySelectorAll('#app details.cdd[data-cd]')].map(x=>x.dataset.cd);return k.indexOf("abil")<k.indexOf("status")&&k.indexOf("status")<k.indexOf("perks")}));
await p.evaluate(()=>{S.cd.status=true;draw()});await p.waitForTimeout(150);
const seen=await p.innerText('details[data-cd="status"]');
ok(T+"player sees the shown resource and state only",/Corruption/.test(seen)&&/Blessed/.test(seen)&&!/Fate/.test(seen)&&!/Poisoned/.test(seen)&&!/Doom/.test(seen),seen);
ok(T+"a resource the player may not edit has no buttons; its bar shows the value",await p.$$eval('[data-rsp]',x=>x.length)===0&&/0 \/ 10/.test(seen));
ok(T+"state shown with its duration",/Blessed · until long rest/.test(seen));
await pl("p2");
ok(T+"a player with nothing shown has no such window at all",await p.$$eval('details[data-cd="status"]',x=>x.length)===0);
// GM shows Fate; player may edit it
await gm("table");await openAll();await p.selectOption('[data-rsg="rs|p1|0"]','pl');await p.waitForTimeout(300);
await pl("p1");await p.evaluate(()=>{S.cd.status=true;draw()});await p.waitForTimeout(150);
ok(T+"after the GM shows Fate, the player sees it with − and +",await p.$$eval('[data-rsp^="0|"]',x=>x.length)===2&&/1 state/.test(await p.$eval('details[data-cd="status"] summary',e=>e.textContent)));
await p.click('[data-rsp="0|-1"]');await p.waitForTimeout(250);await p.click('[data-rsp="0|-1"]');await p.waitForTimeout(250);
ok(T+"the player lowers Fate: 3 → 1 (no log entry for a player)",await p.evaluate(()=>S.ch.p1.rs[0].v)===1&&await p.evaluate(()=>!S.log.some(l=>/resource “Fate”: \d\/3/.test(l[2]))));
await p.click('[data-rsp="0|1"]');await p.waitForTimeout(200);await p.click('[data-rsp="0|1"]');await p.waitForTimeout(200);await p.click('[data-rsp="0|1"]');await p.waitForTimeout(200);
ok(T+"the maximum is respected",await p.evaluate(()=>S.ch.p1.rs[0].v)===3);
await p.click('[data-rsp="0|-1"]');await p.click('[data-rsp="0|-1"]');await p.click('[data-rsp="0|-1"]');await p.click('[data-rsp="0|-1"]');await p.waitForTimeout(300);
ok(T+"the minimum is respected",await p.evaluate(()=>S.ch.p1.rs[0].v)===0);
ok(T+"a player cannot change a resource that is GM-edited, even by forcing the click",await (async()=>{await p.evaluate(()=>{const b=document.createElement("button");b.dataset.rsp="1|1";b.id="forced";document.body.appendChild(b);bind()});await p.click('#forced');await p.waitForTimeout(250);return await p.evaluate(()=>S.ch.p1.rs[1].v)===0})());
if(W===320){await p.evaluate(()=>{S.cd.status=true;draw();document.querySelector('details[data-cd="status"]').scrollIntoView()});await p.waitForTimeout(150);await p.screenshot({path:'status_player_320.png'})}

// ---- 5. GM adjusts from the Table
await gm("table");await openAll();
await p.click('[data-rsk="rv|p1|1|1"]');await p.waitForTimeout(250);await openAll();await p.click('[data-rsk="rv|p1|1|1"]');await p.waitForTimeout(250);await openAll();
ok(T+"GM raises Corruption with + (logged)",await p.evaluate(()=>S.ch.p1.rs[1].v)===2&&await p.evaluate(()=>S.log.some(l=>/resource “Corruption”: 2\/10/.test(l[2]))));
await p.click('[data-rsk="sr|p1|0|-1"]');await p.waitForTimeout(250);await openAll();
ok(T+"GM counts a round down on a timed state",await p.evaluate(()=>S.ch.p1.sx[0].r)===2&&/2 rounds/.test(await p.innerText('details[data-fold="rs_p1"]')));
await p.selectOption('[data-rsg="re|p1|1"]','1');await p.waitForTimeout(250);
ok(T+"GM lets the player edit Corruption",await p.evaluate(()=>S.ch.p1.rs[1].e)===1);
// ---- 6. rests end the matching states
await p.evaluate(async d=>{S.ch.p1.sx=[{i:d.poi,r:2,s:"pl"},{i:d.ble,r:0,s:"pl"},{i:d.daz,r:0,s:"pl"}];S.ch.p2.sx=[{i:d.daz,r:0,s:"gm"}];await save()},id);
await rest("combat");ok(T+"end of combat: only the round-based state ends",await p.evaluate(()=>S.ch.p1.sx.map(x=>x.i).join(","))===`${id.ble},${id.daz}`&&await p.evaluate(()=>S.ch.p2.sx.length)===1);
await rest("short");ok(T+"short rest: the 'until short rest' state ends, the long one stays",await p.evaluate(()=>S.ch.p1.sx.map(x=>x.i).join(","))===id.ble&&await p.evaluate(()=>S.ch.p2.sx.length)===0);
await rest("long");ok(T+"long rest: the long-rest state ends",await p.evaluate(()=>S.ch.p1.sx.length)===0);
await p.evaluate(async d=>{S.ch.p1.sx=[{i:d.ble,r:0,s:"pl"}];await save()},id);await rest("adventure");
ok(T+"resources are not touched by rests",await p.evaluate(()=>S.ch.p1.rs.length)===2);
// ---- 7. editing a definition: max shrinks, instances stay inside it
await p.evaluate(async d=>{S.ch.p1.rs.find(r=>r.i===d.fate).v=3;await save()},id);
await gm("acc");await p.click('[data-adm="cat"]');await p.waitForTimeout(200);await openAll();
await mod(p,`[data-rse="${id.fate}|max"]`);await p.fill(`[data-rse="${id.fate}|max"]`,'2');await p.press(`[data-rse="${id.fate}|max"]`,'Tab');await p.waitForTimeout(250);await sv(p);
ok(T+"lowering the maximum clamps what sheets show",await p.evaluate(d=>{const c=S.ch.p1,r=c.rs.find(x=>x.i===d.fate);return S.cfg.rs[0].max===2&&rsVal(r,rsDef(d.fate))===2},id));
await openAll();await mod(p,`[data-rse="${id.fate}|n"]`);await p.fill(`[data-rse="${id.fate}|n"]`,'Fate points');await p.press(`[data-rse="${id.fate}|n"]`,'Tab');await p.waitForTimeout(250);await sv(p);
ok(T+"renaming a resource renames it on every sheet",await p.evaluate(()=>S.cfg.rs[0].n==="Fate points"));
// give to all
await openAll();await p.click(`[data-rsall="${id.doom}"]`);await p.waitForTimeout(300);
ok(T+"'Give to all players' adds it everywhere it is missing, hidden by default",await p.evaluate(d=>Object.values(S.ch).every(c=>c.rs.some(r=>r.i===d.doom&&r.s==="gm"&&r.v===0)),id));
await p.click(`[data-rsall="${id.doom}"]`);await p.waitForTimeout(300);
ok(T+"…and never twice",await p.evaluate(d=>Object.values(S.ch).every(c=>c.rs.filter(r=>r.i===d.doom).length===1),id));
// ---- 8. deletion
await openAll();await p.click(`[data-rsd="${id.cor}"]`);await p.waitForTimeout(250);
ok(T+"delete asks first and says how many sheets lose it",/1 sheet/.test(await p.innerText('#modal')));
await p.click('#modal button:has-text("Delete")');await p.waitForTimeout(350);
ok(T+"deleting a resource removes it from the catalog and from the sheets",await p.evaluate(d=>!S.cfg.rs.some(x=>x.id===d.cor)&&!Object.values(S.ch).some(c=>c.rs.some(r=>r.i===d.cor)),id));
await openAll();await p.click(`[data-sxd="${id.ble}"]`);await p.waitForTimeout(250);await p.click('#modal button:has-text("Delete")');await p.waitForTimeout(350);
ok(T+"deleting a state removes it from the sheets too",await p.evaluate(d=>!S.cfg.sx.some(x=>x.id===d.ble)&&!Object.values(S.ch).some(c=>c.sx.some(x=>x.i===d.ble)),id));
// ---- 9. old data and damaged data
const dm=await p.evaluate(()=>JSON.parse(JSON.stringify(norm({name:"T",rs:[{i:"a",v:"x",s:"zz",e:1},null,{v:3},{i:"b",v:5000}],sx:[{i:"b",r:500,s:"pl"},{r:2}]}))));
ok(T+"damaged resources and states are cleaned",JSON.stringify([dm.rs,dm.sx])==='[[{"i":"a","v":0,"s":"gm","e":1},{"i":"b","v":999,"s":"gm","e":0}],[{"i":"b","r":99,"s":"pl"}]]',[dm.rs,dm.sx]);
ok(T+"a sheet saved before this feature gets empty lists",await p.evaluate(()=>{const c=newChar("Old");delete c.rs;delete c.sx;norm(c);return Array.isArray(c.rs)&&Array.isArray(c.sx)&&!c.rs.length}));
// ---- 10. layout
await gm("acc");await p.click('[data-adm="cat"]');await p.waitForTimeout(200);await openAll();await p.waitForTimeout(100);
ok(T+"Catalog fully open: no horizontal overflow",!(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)));
if(W===320)await p.screenshot({path:'status_catalog_320.png'});
await gm("table");await openAll();await p.waitForTimeout(100);
ok(T+"Table with the sections open: no horizontal overflow",!(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)));
if(W===320){await p.evaluate(()=>document.querySelector('details[data-fold="rs_p1"]').scrollIntoView());await p.waitForTimeout(100);await p.screenshot({path:'status_table_320.png'})}
await pl("p1");await p.evaluate(()=>{S.cd.status=true;draw()});await p.waitForTimeout(150);
ok(T+"Primary with the window open: no horizontal overflow",!(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)));
await p.close()}
console.log(fails?"FAILS "+fails:"ALL OK");await b.close()})();
