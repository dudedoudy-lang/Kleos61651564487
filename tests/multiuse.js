const {chromium}=require('playwright');const {mod,sv}=require('./edh.js');
// Several named uses on one element (power, item, blessing, perk): creation, display, ticking, rests, live editing, clean-up.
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
await p.evaluate(async()=>{S.ch.p1.name="Alexios";S.ch.p2.name="Brienne";S.user="x";S.role="mj";S.me="mj";S.spy=null;S.tab="create";await save();draw()});await p.waitForTimeout(150);
const gm=async tab=>{await p.evaluate(t=>{S.role="mj";S.me="mj";S.spy=null;S.tab=t;draw()},tab);await p.waitForTimeout(150)};
const pl=async(tab,me)=>{await p.evaluate(([t,m])=>{S.role="player";S.me=m||"p1";S.spy=null;S.tab=t;S.cd.perks=true;draw()},[tab,me]);await p.waitForTimeout(150)};
const rest=async k=>{await gm("table");await p.click('[data-rtall]');await p.click(`[data-r="${k}"]`);await p.waitForTimeout(300)};

// ---- 1. create a power with three uses (form)
await p.click('[data-sub="crt|pow"]');await p.waitForTimeout(100);
ok(T+"create form: no extra row and no first-use name until asked",await p.$$eval('#cxu [data-xur]',x=>x.length)===0&&await p.$$eval('#cxu .xn0',x=>x.length)===0);
await p.fill('#cn','Fury');await p.fill('#cd','A rage.');await p.selectOption('#cf','combat');await p.fill('#cm','1');await p.selectOption('#cp','p1');
await p.click('#cxu .xua');await p.waitForTimeout(80);
ok(T+"first use gets a name field once another use is added",await p.$$eval('#cxu .xn0',x=>x.length)===1&&await p.$$eval('#cxu [data-xur]',x=>x.length)===1);
await p.fill('#cxu .xn0','Rage');
await p.fill('#cxu [data-xur]:nth-of-type(1) .xn','Surge');
await p.evaluate(()=>{const r=document.querySelector('#cxu [data-xur] .xf');r.value="short";const m=document.querySelector('#cxu [data-xur] .xm');m.value="4"});
await p.click('#cxu .xua');await p.waitForTimeout(80);
ok(T+"values typed in a row survive adding another row",await p.evaluate(()=>{const r=[...document.querySelectorAll('#cxu [data-xur]')];return r.length===2&&r[0].querySelector('.xn').value==="Surge"&&r[0].querySelector('.xm').value==="4"&&document.querySelector('#cxu .xn0').value==="Rage"}));
await p.evaluate(()=>{const r=document.querySelectorAll('#cxu [data-xur]')[1];r.querySelector('.xf').value="adventure"});
await p.click('#cok');await p.waitForTimeout(300);
const e0=await p.evaluate(()=>{const e=S.ch.p1.ev[S.ch.p1.ev.length-1];return JSON.parse(JSON.stringify(e))});
ok(T+"power stored with its extra uses and the first-use name",e0.n==="Fury"&&e0.f==="combat"&&e0.m===1&&e0.fn==="Rage"&&JSON.stringify(e0.xu)==='[{"n":"Surge","f":"short","m":4,"u":0},{"n":"","f":"adventure","m":1,"u":0}]',e0);
ok(T+"form is cleared after creating",await p.$$eval('#cxu [data-xur]',x=>x.length)===0);
ok(T+"a power created without extra uses has no xu/fn",await (async()=>{await p.fill('#cn','Plain');await p.selectOption('#cf','day');await p.click('#cok');await p.waitForTimeout(250);return p.evaluate(()=>{const e=S.ch.p1.ev.find(x=>x.n==="Plain");return e&&e.xu===undefined&&e.fn===undefined&&e.f==="day"})})());
const fi=await p.evaluate(()=>S.ch.p1.ev.findIndex(x=>x.n==="Fury"));

// ---- 2. player display: pastille = total remaining, names, ticks per use
await pl("combat");
const chip=()=>p.evaluate(()=>{const c=[...document.querySelectorAll('details[data-cd="perks"] .chip')].find(c=>c.innerText.includes("Fury"));return c?c.innerText.replace(/\s+/g," ").trim():null});
ok(T+"Powers pastille shows the total of all uses (1+4+1 = 6/6)",/6\/6/.test(await chip()),await chip());
await p.click(`[data-pw="${fi}"]`);await p.waitForTimeout(200);
const win=await p.evaluate(()=>({h:[...document.querySelectorAll('#modal h4')].map(h=>h.textContent.replace(/\s+/g," ").trim()),b:[...document.querySelectorAll('#modal [data-wt]')].map(x=>x.dataset.wt),t:document.querySelector('#modal .sm').textContent}));
ok(T+"window: one section per use, with names and frequencies",win.h.length===3&&/Rage · 1\/combat/.test(win.h[0])&&/Surge · 4\/short rest/.test(win.h[1])&&/1\/adventure/.test(win.h[2]),win.h);
ok(T+"window: tick buttons carry the use index",JSON.stringify(win.b)==='["0","0|1","1|1","2|1","3|1","0|2"]',win.b);
await p.click('#modal [data-wt="0|1"]');await p.waitForTimeout(250);await p.click('#modal [data-wt="1|1"]');await p.waitForTimeout(250);await p.click('#modal [data-wt="0"]');await p.waitForTimeout(250);
ok(T+"ticks land on the right use",await p.evaluate(i=>{const e=S.ch.p1.ev[i];return e.u===1&&e.xu[0].u===2&&e.xu[1].u===0},fi));
await p.click('#mc');await p.waitForTimeout(150);
ok(T+"pastille now 3/6",/3\/6/.test(await chip()),await chip());
await p.evaluate(()=>{S.tab="powers";draw();document.querySelectorAll("#app details").forEach(d=>d.open=true)});await p.waitForTimeout(150);
ok(T+"Powers tab: the card shows one tick row per use",await p.$$eval(`[data-u="${fi}|0"],[data-u^="${fi}|"]`,x=>x.length)>=6&&await p.$eval(`[data-u="${fi}|0|2"]`,e=>!e.classList.contains("on")));
await p.click(`[data-u="${fi}|0|2"]`);await p.waitForTimeout(250);
ok(T+"ticking the third use in the Powers tab",await p.evaluate(i=>S.ch.p1.ev[i].xu[1].u,fi)===1);
await p.click(`[data-u="${fi}|0|2"]`);await p.waitForTimeout(250);
ok(T+"clicking again un-ticks it",await p.evaluate(i=>S.ch.p1.ev[i].xu[1].u,fi)===0);

// ---- 3. rests only reset the matching uses
// saved at once: a value changed only in memory is lost when the 4-second poll lands before the next click (that made this suite flaky)
const setU=(a,b2,c2)=>p.evaluate(async([i,a,b2,c2])=>{const e=S.ch.p1.ev[i];e.u=a;e.xu[0].u=b2;e.xu[1].u=c2;await save()},[fi,a,b2,c2]);
const getU=()=>p.evaluate(i=>{const e=S.ch.p1.ev[i];return [e.u,e.xu[0].u,e.xu[1].u]},fi);
await setU(1,3,1);await rest("combat");ok(T+"end of combat: only the per-combat use resets",JSON.stringify(await getU())==='[0,3,1]',await getU());
await setU(1,3,1);await rest("short");ok(T+"short rest: combat and short uses reset, adventure kept",JSON.stringify(await getU())==='[0,0,1]',await getU());
await setU(1,3,1);await rest("long");ok(T+"long rest: adventure use kept",JSON.stringify(await getU())==='[0,0,1]',await getU());
await setU(1,3,1);await rest("adventure");ok(T+"new adventure: every use resets",JSON.stringify(await getU())==='[0,0,0]',await getU());

// ---- 4. item: first use unlimited, extra uses only
await gm("create");await p.click('[data-sub="crt|itm"]');await p.waitForTimeout(100);
await p.fill('#gn','Lyre');await p.selectOption('#gp','p1');
await p.click('#gxu .xua');await p.waitForTimeout(80);
await p.fill('#gxu [data-xur] .xn','Song');await p.evaluate(()=>{document.querySelector('#gxu [data-xur] .xf').value="short";document.querySelector('#gxu [data-xur] .xm').value="2"});
await p.click('#gok');await p.waitForTimeout(300);
const it0=await p.evaluate(()=>{const x=S.ch.p1.inv.find(y=>y.n==="Lyre");return JSON.parse(JSON.stringify(x))});
ok(T+"item without a main frequency can still carry extra uses",it0.f===undefined&&it0.m===undefined&&JSON.stringify(it0.xu)==='[{"n":"Song","f":"short","m":2,"u":0}]',it0);
const li=await p.evaluate(()=>S.ch.p1.inv.findIndex(y=>y.n==="Lyre"));
await pl("inv");await p.evaluate(()=>document.querySelectorAll("#app details").forEach(d=>d.open=true));await p.waitForTimeout(150);
ok(T+"Inventory shows the item's tick row for its extra use",await p.$$eval(`[data-iu="inv|${li}|0|1"],[data-iu="inv|${li}|1|1"]`,x=>x.length)===2);
await p.click(`[data-iu="inv|${li}|0|1"]`);await p.waitForTimeout(250);
ok(T+"tick stored on the extra use",await p.evaluate(i=>S.ch.p1.inv[i].xu[0].u,li)===1);
await pl("combat");
ok(T+"Equipment pastille for that item (1 left of 2)",await p.evaluate(()=>{const c=[...document.querySelectorAll('details[data-cd="perks"] .chip')].find(c=>c.innerText.includes("Lyre"));return !!c&&/1\/2/.test(c.innerText)}));
await rest("short");ok(T+"short rest resets the item's extra use",await p.evaluate(i=>S.ch.p1.inv[i].xu[0].u,li)===0);

// ---- 5. blessing for the whole table: usage per player, per use
await gm("create");await p.click('[data-sub="crt|bls"]');await p.waitForTimeout(100);
await p.fill('#gkn','Favor of Hermes');await p.selectOption('#gkf','day');await p.fill('#gkm','2');
await p.click('#gkxu .xua');await p.waitForTimeout(80);
await p.evaluate(()=>{const r=document.querySelector('#gkxu [data-xur]');r.querySelector('.xn').value="Swift step";r.querySelector('.xf').value="combat";r.querySelector('.xm').value="3"});
await p.click('#gkok');await p.waitForTimeout(300);
const g0=await p.evaluate(()=>JSON.parse(JSON.stringify(S.cfg.gp.find(g=>g.n==="Favor of Hermes"))));
ok(T+"blessing stored with extra uses (no usage inside the definition)",JSON.stringify(g0.xu)==='[{"n":"Swift step","f":"combat","m":3}]'&&g0.f==="day"&&g0.m===2,g0);
await pl("combat");
await p.click(`[data-gperk="${g0.id}"]`);await p.waitForTimeout(200);
ok(T+"blessing window: two sections",await p.$$eval('#modal h4',x=>x.length)===2);
await p.click('#modal [data-wt="0"]');await p.waitForTimeout(250);await p.click('#modal [data-wt="0|1"]');await p.waitForTimeout(250);await p.click('#modal [data-wt="1|1"]');await p.waitForTimeout(250);await p.click('#mc');await p.waitForTimeout(150);
ok(T+"usage kept per player and per use (gu / gux)",await p.evaluate(g=>S.ch.p1.gu[g]===1&&JSON.stringify(S.ch.p1.gux[g])==='[2]'&&S.ch.p2.gu[g]===undefined&&S.ch.p2.gux[g]===undefined,g0.id));
await rest("combat");ok(T+"end of combat clears only the per-combat use of the blessing",await p.evaluate(g=>S.ch.p1.gu[g]===1&&S.ch.p1.gux[g]===undefined,g0.id));
await rest("long");ok(T+"long rest clears the rest",await p.evaluate(g=>S.ch.p1.gu[g]===undefined,g0.id));

// ---- 6. perk with several uses: bought by a player, usage per character
await gm("create");await p.click('[data-sub="crt|prk"]');await p.waitForTimeout(100);
await p.fill('#spn','Battle cry');await p.fill('#spk','3');await p.selectOption('#spf','combat');await p.fill('#spu','1');
await p.click('#spxu .xua');await p.waitForTimeout(80);
await p.evaluate(()=>{const r=document.querySelector('#spxu [data-xur]');r.querySelector('.xn').value="Whisper";r.querySelector('.xf').value="day";r.querySelector('.xm').value="2"});
await p.click('#spok');await p.waitForTimeout(300);
const pk0=await p.evaluate(()=>JSON.parse(JSON.stringify(S.cfg.pk.find(x=>x.n==="Battle cry"))));
ok(T+"perk stored with its extra uses",pk0.f==="combat"&&JSON.stringify(pk0.xu)==='[{"n":"Whisper","f":"day","m":2}]',pk0);
await p.evaluate(async id=>{S.ch.p1.av.push(id);await save()},pk0.id);
await pl("combat");
await p.click(`[data-perk="${pk0.id}"]`);await p.waitForTimeout(200);
ok(T+"perk window shows both uses",await p.$$eval('#modal h4',x=>x.length)===2);
await p.click('#modal [data-wt="0"]');await p.waitForTimeout(250);await p.click('#modal [data-wt="0|1"]');await p.waitForTimeout(250);await p.click('#mc');await p.waitForTimeout(150);
ok(T+"perk usage stored in pu / pux",await p.evaluate(id=>S.ch.p1.pu[id]===1&&JSON.stringify(S.ch.p1.pux[id])==='[1]',pk0.id));
ok(T+"perk pastille: 1+2 uses, 2 spent, 1 left of 3",await p.evaluate(()=>{const c=[...document.querySelectorAll('details[data-cd="perks"] .chip')].find(c=>c.innerText.includes("Battle cry"));return !!c&&/1\/3/.test(c.innerText)}));
await rest("long");ok(T+"long rest clears both perk uses",await p.evaluate(id=>S.ch.p1.pu[id]===undefined&&S.ch.p1.pux[id]===undefined,pk0.id));

// ---- 7. live editing in Creations: add, rename, change, remove an extra use
await p.evaluate(async()=>{S.ch.p1.inv[S.ch.p1.inv.findIndex(y=>y.n==="Lyre")].xu[0].u=1;await save()});
await gm("cre");await p.evaluate(()=>document.querySelectorAll("#app details").forEach(d=>d.open=true));await p.waitForTimeout(150);
const sp=`p1|inv|${li}`;
ok(T+"edit form: buttons are locked until Modify",await p.$eval(`[data-xu="it|${sp}"] .xua`,e=>e.disabled));
await mod(p,`[data-xu="it|${sp}"] .xn0`);
await p.evaluate(([sp])=>{const w=document.querySelector(`[data-xu="it|${sp}"]`);w.querySelector('.xua').click()},[sp]);await p.waitForTimeout(350);
await p.evaluate(()=>document.querySelectorAll("#app details").forEach(d=>d.open=true));await p.waitForTimeout(100);
ok(T+"+ Add another use adds a row on a live item",await p.evaluate(i=>S.ch.p1.inv[i].xu.length===2&&S.ch.p1.inv[i].xu[1].f==="short",li));
await p.fill(`[data-xu="it|${sp}"] .xn`,'Hymn');await p.press(`[data-xu="it|${sp}"] .xn`,'Tab');await p.waitForTimeout(300);
ok(T+"renaming a use saves",await p.evaluate(i=>S.ch.p1.inv[i].xu[0].n==="Hymn",li));
await p.evaluate(()=>document.querySelectorAll("#app details").forEach(d=>d.open=true));await p.waitForTimeout(100);
await p.evaluate(sp=>{document.querySelectorAll(`[data-xu="it|${sp}"] .xud`)[0].click()},sp);await p.waitForTimeout(350);
ok(T+"removing the first extra use keeps the other one and its ticks",await p.evaluate(i=>S.ch.p1.inv[i].xu.length===1&&S.ch.p1.inv[i].xu[0].u===0,li));
await sv(p);

// blessing: removing a use also drops its counters on every character
await p.evaluate(async id=>{S.ch.p1.gux[id]=[2];S.ch.p2.gux[id]=[1];await save()},g0.id);
await gm("cre");await p.evaluate(()=>document.querySelectorAll("#app details").forEach(d=>d.open=true));await p.waitForTimeout(150);
await mod(p,`[data-xu="gb|${g0.id}"] .xua, [data-xu="gb|${g0.id}"] .xn0`);
await p.evaluate(id=>{document.querySelector(`[data-xu="gb|${id}"] .xud`).click()},g0.id);await p.waitForTimeout(350);
ok(T+"removing a blessing use clears that use's counters for everyone",await p.evaluate(id=>{const q=S.cfg.gp.find(g=>g.id===id);return q.xu===undefined&&q.fn===undefined&&S.ch.p1.gux[id]===undefined&&S.ch.p2.gux[id]===undefined},g0.id));
await sv(p);

// ---- 8. normalisation of damaged data and the 5-extra limit
const nn=await p.evaluate(()=>{const c=norm({name:"T",ev:[{n:"X",f:"day",m:2,u:0,fn:" Name ",xu:[{f:"none",m:2},{n:"A very long name that will be cut at thirty",f:"day",m:99,u:50},null,{f:"zzz"},{f:"short",m:1},{f:"short",m:1},{f:"short",m:1},{f:"short",m:1},{f:"short",m:1}]}]});return JSON.parse(JSON.stringify(c.ev[0]))});
ok(T+"damaged extra uses are cleaned (invalid dropped, counts clamped, 5 max, names cut at 30)",nn.xu.length===5&&nn.xu[0].m===10&&nn.xu[0].u===10&&nn.xu[0].n.length===30&&nn.fn==="Name",nn);
const nn2=await p.evaluate(()=>{const c=norm({name:"T",gux:{a:[1,0,"x",5,9,9,9,9],b:[0,0],c:"bad"},pux:[1]});return JSON.parse(JSON.stringify([c.gux,c.pux]))});
ok(T+"per-character counters are cleaned (all-zero and invalid entries dropped)",JSON.stringify(nn2)==='[{"a":[1,0,0,5,9]},{}]',nn2);
// ---- 9. old data keeps its single-use look
await pl("combat");
ok(T+"a power without extra uses keeps its plain pastille (Plain: unaffected)",await p.evaluate(()=>{const c=[...document.querySelectorAll('details[data-cd="perks"] .chip')].find(c=>c.innerText.includes("Plain"));return !!c&&/1\/1/.test(c.innerText)}));
// ---- 10. no horizontal overflow with everything open
for(const [role,tab] of [["mj","create"],["mj","cre"],["mj","table"],["player","combat"],["player","inv"],["player","powers"]]){
 await p.evaluate(([role,tab])=>{if(role==="mj"){S.role="mj";S.me="mj";S.spy=null}else{S.role="player";S.me="p1";S.spy=null}S.tab=tab;S.cd.perks=true;draw();document.querySelectorAll("#app details").forEach(d=>d.open=true)},[role,tab]);await p.waitForTimeout(120);
 ok(T+"no overflow "+role+"/"+tab,!(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)));
}
await gm("create");await p.click('[data-sub="crt|pow"]');await p.click('#cxu .xua');await p.click('#cxu .xua');await p.waitForTimeout(100);
ok(T+"create form with two extra rows: no overflow",!(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)));
if(W===320)await p.screenshot({path:'multiuse_create_320.png'});
await p.close()}
console.log(fails?"FAILS "+fails:"ALL OK");await b.close()})();
