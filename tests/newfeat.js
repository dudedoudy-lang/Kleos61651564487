const {chromium}=require('playwright');const {mod,sv,cx}=require('./edh.js');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{const b=await chromium.launch();
for(const W of [320,390,1000]){
const ctx=await b.newContext({viewport:{width:W,height:900},deviceScaleFactor:1});const p=await ctx.newPage();
await p.addInitScript(()=>{const m={};window.storage={get:async k=>m[k]?{value:m[k]}:Promise.reject(new Error('none')),set:async(k,v)=>{m[k]=v}}});
await p.addInitScript(()=>{try{localStorage.setItem("kleos_ui_fd",JSON.stringify({cr_pow:1,cr_prk:1,cr_gp:1,cr_fra:1,cr_itm:1,gt_fra:1,gt_lock:1,gt_ab:1,gt_sh:1}))}catch(e){}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(require('./openall.js'));await p.goto(require('./paths.js').HTML_URL);await p.waitForTimeout(400);
await p.fill('#gu','tom');await p.fill('#g1','gmpassword1');await p.fill('#g2','gmpassword1');await p.click('#ggo');await p.waitForTimeout(250);
await p.evaluate(async()=>{ACC.u.x={id:'p1',h:'x',must:0,off:0};await saveAcc();S.cfg.spend=true;S.ch.p1.name="Alexios";S.ch.p1.tot=40;await save()});
const tag='['+W+'] ';
// ---------- pool control (GM live sheet)
await p.evaluate(()=>{S.spy="p1";S.me="p1";S.tab="gmt";draw()});await p.waitForTimeout(250);
ok(await p.evaluate(()=>!!document.querySelector('[data-gpl="p1"]')&&S.ch.p1.pool.lvl===2),tag+'GM sees the Activation pool control (starts at 2)');
await p.fill('[data-gpl="p1"]','50');await p.dispatchEvent('[data-gpl="p1"]','change');await p.waitForTimeout(300);
ok(await p.evaluate(()=>S.ch.p1.pool.lvl===50&&S.ch.p1.pool.cur===50),tag+'pool max raised to 50 (current pool follows)');
await p.fill('[data-gpl="p1"]','99');await p.dispatchEvent('[data-gpl="p1"]','change');await p.waitForTimeout(300);
ok(await p.evaluate(()=>S.ch.p1.pool.lvl===50),tag+'99 is clamped to 50');
await p.fill('[data-gpl="p1"]','1');await p.dispatchEvent('[data-gpl="p1"]','change');await p.waitForTimeout(300);
ok(await p.evaluate(()=>S.ch.p1.pool.lvl===2&&S.ch.p1.pool.cur===2),tag+'1 is clamped to 2, current pool capped');
await p.fill('[data-gpl="p1"]','8');await p.dispatchEvent('[data-gpl="p1"]','change');await p.waitForTimeout(300);
ok(await p.evaluate(()=>S.ch.p1.pool.lvl===8&&S.ch.p1.pool.cur===8),tag+'raising to 8 adds 6 to the current pool');
// player view of a big pool
await p.evaluate(async()=>{S.ch.p1.pool.lvl=50;S.ch.p1.pool.cur=37;S.spy=null;S.me="p1";S.role="player";S.user="x";S.tab="powers";draw()});await p.waitForTimeout(250);
ok(await p.evaluate(()=>document.querySelectorAll('.pip').length===0&&!!document.querySelector('.bar.gd')&&/37\s*\/\s*50/.test(document.querySelector('#app').innerText)),tag+'pool 37/50: number + bar, no wall of pips');
await p.evaluate(()=>{S.ch.p1.pool.lvl=20;S.ch.p1.pool.cur=5;draw()});await p.waitForTimeout(150);
ok(await p.evaluate(()=>document.querySelectorAll('.pip').length===20),tag+'pool 20: pips');
// ---------- Fragment created with only Stage 4
await p.evaluate(()=>{S.ch.p1.pool={lvl:6,cur:6};S.role="mj";S.me="mj";S.user="tom";S.spy=null;S.tab="create";uiGet("sub").crt="fra";uiSet("sub");draw()});await p.waitForTimeout(250);
ok(await p.evaluate(()=>document.querySelectorAll('.fsx').length===4&&document.querySelectorAll('#fs0 option').length===4),tag+'Create form: 4 Stage checkboxes, 4 starting options');
for(const n of [1,2,3])await p.uncheck('.fsx[value="'+n+'"]');
ok(await p.evaluate(()=>[...document.querySelectorAll('#fs0 option')].map(o=>o.value).join()==='4'),tag+'starting Stage follows the checked Stages (only 4)');
await p.fill('#fn','Dread Hour');await p.fill('#ft','Only at Stage 4');await p.selectOption('#fp','p1');await p.click('#fok');await p.waitForTimeout(300);
const dh=await p.evaluate(()=>JSON.parse(JSON.stringify(S.ch.p1.fr.find(f=>f.n==="Dread Hour"))));
ok(dh&&dh.st.join()==='4'&&dh.s===4&&dh.u===4&&dh.lv[3]==='Only at Stage 4',tag+'Fragment with only Stage 4 created: '+JSON.stringify(dh&&{st:dh.st,s:dh.s,u:dh.u}));
ok(await p.evaluate(()=>S.tab==='create')&&/Created/.test(await p.innerText('#toast')),tag+'stays on the Create page with a short confirmation');
ok(await p.evaluate(()=>$("#fn").value===""&&$("#ft").value===""),tag+'name and text cleared for the next one');
// none checked -> refused
for(const n of [4])await p.uncheck('.fsx[value="4"]');
await p.fill('#fn','Nothing');await p.click('#fok');await p.waitForTimeout(250);
ok(await p.evaluate(()=>!S.ch.p1.fr.some(f=>f.n==="Nothing"))&&/at least one Stage/.test(await p.innerText('#toast')),tag+'no Stage ticked: refused with a message');
// two stages 2 & 3, start at 3
// one synchronous step: the 4-second refresh can redraw (and reset) the form between two Playwright calls
await p.evaluate(()=>{document.querySelectorAll('.fsx').forEach(x=>{x.checked=x.value==="2"||x.value==="3";x.dispatchEvent(new Event('change',{bubbles:true}))});$('#fs0').value="3";$('#fn').value="Mid";$('#ft').value="Stage three text";$('#fok').click()});await p.waitForTimeout(300);
const mid=await p.evaluate(()=>JSON.parse(JSON.stringify(S.ch.p1.fr.find(f=>f.n==="Mid"))));
ok(mid&&mid.st.join()==='2,3'&&mid.s===3&&mid.u===3,tag+'Fragment with Stages 2+3 starting at 3');
// power creation stays on page
await p.evaluate(()=>{uiGet("sub").crt="pow";uiSet("sub");draw()});await p.waitForTimeout(200);
await p.fill('#cn','Gale');await p.fill('#cd','Wind');await p.click('#cok');await p.waitForTimeout(300);
ok(await p.evaluate(()=>S.tab==='create'&&S.ch.p1.ev.some(e=>e.n==="Gale")&&$("#cn").value===""),tag+'power creation: still on the Create page');
// ---------- GM editors
await p.evaluate(()=>{S.spy="p1";S.me="p1";S.tab="gmt";draw()});await p.waitForTimeout(250);
const idx=await p.evaluate(()=>S.ch.p1.fr.findIndex(f=>f.n==="Dread Hour"));
ok(await p.evaluate(i=>document.querySelectorAll('[data-gft^="p1|'+i+'|"]').length===1&&!!document.querySelector('[data-gft="p1|'+i+'|3"]'),idx),tag+'GM editor shows a single text box (Stage 4)');
ok(await p.$$eval('[data-gfx^="p1|'+idx+'|"]',x=>x.length===4&&x.filter(y=>y.checked).length===1),tag+'GM editor: 4 "Stages it has" boxes, one ticked');
await mod(p,'[data-gfx="p1|'+idx+'|2"]');await p.check('[data-gfx="p1|'+idx+'|2"]');await p.waitForTimeout(300);
ok(await p.evaluate(i=>S.ch.p1.fr[i].st.join()==='2,4'&&S.ch.p1.fr[i].s===4,idx),tag+'Stage 2 added to the Fragment');
await p.selectOption('[data-gfs="p1|'+idx+'"]','2');await p.waitForTimeout(300);
ok(await p.evaluate(i=>S.ch.p1.fr[i].s===2&&S.ch.p1.fr[i].u===2,idx),tag+'unlock up to 2: current Stage follows (2)');
await p.uncheck('[data-gfx="p1|'+idx+'|2"]');await p.waitForTimeout(300);
ok(await p.evaluate(i=>S.ch.p1.fr[i].st.join()==='4'&&S.ch.p1.fr[i].s===4&&S.ch.p1.fr[i].u===4,idx),tag+'removing Stage 2 falls back to the only Stage (4)');
await p.click('[data-gfx="p1|'+idx+'|4"]');await p.waitForTimeout(250);
ok(await p.evaluate(i=>S.ch.p1.fr[i].st.join()==='4',idx)&&/at least one Stage/.test(await p.innerText('#toast')),tag+'cannot remove the last Stage');
await sv(p);
// ---------- player: groups, dropdowns, stage buttons
await p.evaluate(async()=>{const c=S.ch.p1;c.fr.forEach(f=>f.e=0);c.fr.find(f=>f.n==="Dread Hour").e=1;await save();S.spy=null;S.me="p1";S.role="player";S.user="x";S.tab="powers";draw()});await p.waitForTimeout(250);
ok(await p.evaluate(()=>[...document.querySelectorAll('summary')].some(s=>/^Equipped/i.test(s.innerText))&&[...document.querySelectorAll('summary')].some(s=>/^Not equipped/i.test(s.innerText))),tag+'Fragments split into Equipped / Not equipped dropdowns');
ok(await p.evaluate(()=>{const e=[...document.querySelectorAll('details.cdd')].find(d=>/^Equipped/i.test(d.querySelector('summary').innerText));return !!e&&e.innerText.includes('Dread Hour')&&!e.innerText.includes('Mid')}),tag+'equipped one in Equipped, others elsewhere');
ok(await p.evaluate(()=>document.querySelectorAll('details.cri').length>=3&&[...document.querySelectorAll('details.cri')].every(d=>!d.open)),tag+'each creation is a closed dropdown by default');
const dhI=await p.evaluate(()=>S.ch.p1.fr.findIndex(f=>f.n==="Dread Hour"));
await p.click('details.cri:has([data-fa="'+dhI+'"]) > summary');await p.waitForTimeout(200);
ok(await p.evaluate(i=>{const d=document.querySelector('[data-fa="'+i+'"]').closest('details');return d.open&&document.querySelectorAll('[data-fu^="'+i+'|"]').length===0&&/Stage 4/.test(d.innerText)&&/Activate −4|Force −4/.test(d.innerText)},dhI),tag+'opened: Stage 4 only (no stage buttons), costs 4');
await p.evaluate(()=>{draw()});await p.waitForTimeout(150);
ok(await p.evaluate(i=>document.querySelector('[data-fa="'+i+'"]').closest('details').open,dhI),tag+'open state remembered after redraw');
// equip a second one -> moves to Equipped
const midI=await p.evaluate(()=>S.ch.p1.fr.findIndex(f=>f.n==="Mid"));
await p.evaluate(async i=>{S.ch.p1.fs=3;await save();draw()},midI);await p.waitForTimeout(150);
await p.click('details.cri:has([data-fe="'+midI+'"]) > summary');await p.waitForTimeout(150);
await p.check('[data-fe="'+midI+'"]');await p.waitForTimeout(800);
ok(await p.evaluate(()=>{const e=[...document.querySelectorAll('details.cdd')].find(d=>/^Equipped/i.test(d.querySelector('summary').innerText));return e.textContent.includes('Mid')&&e.textContent.includes('Dread Hour')}),tag+'equipping moves the Fragment into Equipped');
// powers dropdown
ok(await p.evaluate(()=>[...document.querySelectorAll('details.cdd')].some(d=>/^Powers and abilities/i.test(d.querySelector('summary').innerText)&&d.innerText.includes('Gale'))),tag+'Powers and abilities dropdown lists the creation');
// old Fragment without st (stages 1..s)
await p.evaluate(()=>{const c=S.ch.p1;c.fr=[{n:"Old",s:2,u:1,o:"recognition",lv:["a","b","",""],e:0}];norm(c);draw()});await p.waitForTimeout(150);
ok(await p.evaluate(()=>{const f=S.ch.p1.fr[0];return f.st.join()==='1,2,3,4'&&f.s===2&&fStg(f).join()==='1,2'}),tag+'old Fragment (no st) migrates to Stages 1-4, unlocked up to 2');
// ---------- Combat Perks: Repeatable perks are not listed
await p.evaluate(()=>{const c=S.ch.p1;c.av=["soin","xstyle","voix","maitre"];S.tab="combat";draw()});await p.waitForTimeout(250);
await p.evaluate(()=>{document.querySelectorAll('details').forEach(d=>d.open=true)});
const ct=await p.innerText('#app');
ok(!/Divine Heal/.test(ct)&&!/Extra Combat Style/.test(ct)&&/Carrying Voice/.test(ct)&&/Weapons Master/.test(ct),tag+'Combat Perks list: no Repeatable perks, others kept');
ok(await p.evaluate(()=>perkN(S.ch.p1)===3),tag+'perk count excludes Repeatable perks');
// Perks shop tab still lists them
await p.evaluate(()=>{S.tab="shards";draw()});await p.waitForTimeout(200);
ok(await p.evaluate(()=>/Divine Heal/.test(document.querySelector('#app').innerText)||[...document.querySelectorAll('details')].some(d=>/Repeatable/i.test(d.innerText))),tag+'Perks tab (shop) still has the Repeatable category');
// ---------- colors
await p.evaluate(()=>{S.role="mj";S.me="mj";S.user="tom";S.spy=null;S.tab="table";draw()});await p.waitForTimeout(250);
const cols=await p.$$eval('details[data-tb] .tbn .pdot',x=>x.map(y=>getComputedStyle(y).backgroundColor));
ok(cols.length===3&&new Set(cols).size===3&&await p.$$eval('.tbn .pdot',x=>x.every(y=>y.getBoundingClientRect().width>=16)),tag+'3 players: 3 different, big color dots ('+cols.join(' | ')+')');
ok(await p.$$eval('details[data-tb]',x=>x.every(d=>/6px/.test(d.style.borderLeft||d.style.borderLeftWidth||""))),tag+'player cards have a colored left edge');
const before=cols.slice();await p.evaluate(()=>{draw()});await p.waitForTimeout(100);
ok(JSON.stringify(await p.$$eval('details[data-tb] .tbn .pdot',x=>x.map(y=>getComputedStyle(y).backgroundColor)))===JSON.stringify(before),tag+'colors are stable across redraws');
await p.evaluate(()=>{S.spy="p2";S.me="p2";S.tab="combat";draw()});await p.waitForTimeout(250);
ok(await p.evaluate(()=>!!document.querySelector('.spyb .pdot')),tag+'live sheet banner shows the same dot');
await p.evaluate(()=>{S.spy=null;S.me="mj";S.tab="create";draw()});await p.waitForTimeout(250);
ok(await p.evaluate(()=>[...document.querySelectorAll('#cp option')].every(o=>/^[🔴🟠🟡🟢🔵🟣🟤⚪]/u.test(o.textContent))),tag+'Create player selects carry the color marker');
// no overflow
ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),tag+'no horizontal overflow on Create');
ok(errs.length===0,tag+'no page errors '+errs.join(';'));
await ctx.close()}
await b.close()})();
