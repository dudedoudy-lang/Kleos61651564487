const {chromium}=require('playwright');const {mod,sv,cx}=require('./edh.js');
(async()=>{const b=await chromium.launch();let fails=0;
const ok=(n,c,x)=>{console.log((c?"PASS ":"FAIL ")+n+(c?"":" "+JSON.stringify(x)));if(!c)fails++};
const sl=ms=>new Promise(r=>setTimeout(r,ms));
for(const W of [320,390,1000]){
const p=await b.newPage({viewport:{width:W,height:900}});
await p.addInitScript(()=>{const m={};window.storage={get:async k=>m[k]?{value:m[k]}:Promise.reject(new Error('none')),set:async(k,v)=>{m[k]=v}}});
p.on('pageerror',e=>{fails++;console.log('PAGEERR',e.message)});
await p.goto(require('./paths.js').HTML_URL);await sl(300);
await p.fill('#gu','tom');await p.fill('#g1','gmpassword1');await p.fill('#g2','gmpassword1');await p.click('#ggo');await sl(250);
await p.evaluate(async()=>{ACC.u.x={id:'p1',h:'x',must:0,off:0};await saveAcc()});
const T=W+" ";
const openAll=()=>p.evaluate(()=>document.querySelectorAll('#app details').forEach(d=>d.open=true));
await p.evaluate(async()=>{S.ch.p1.name="Alexios";S.ch.p2.name="Brienne";S.user="x";S.role="mj";S.me="mj";S.spy=null;S.tab="table";await save();draw()});await sl(200);

// ===== A. Frequencies: labels
ok(T+"FREQ labels",await p.evaluate(()=>JSON.stringify(FREQ))==='{"combat":"/combat","short":"/short rest","day":"/long rest","adventure":"/adventure","none":"unlimited"}');
ok(T+"legacy labels migrate (1×/day -> day, 1×/combat -> combat)",await p.evaluate(()=>normPk({id:"z",n:"Z",cat:1,cost:2,f:"1×/day"}).f==="day"&&normPk({id:"z",n:"Z",cat:1,cost:2,f:"1×/combat"}).f==="combat"&&normPk({id:"z",n:"Z",cat:1,cost:2,f:"1×/adventure"}).f==="adventure"));
ok(T+"fTag format: 3/combat, 1/long rest (no ×)",await p.evaluate(()=>fTag({f:"combat",m:3})==="3/combat"&&fTag({f:"day",m:1})==="1/long rest"&&fTag({f:"short",m:2})==="2/short rest"&&fTag({f:"adventure",m:1})==="1/adventure"));
ok(T+"no base perk text keeps the old × format",await p.evaluate(()=>!Object.values(PD).some(t=>/\d×\/(combat|day|adventure)/.test(t))&&!DEFPK.some(q=>/\d×\//.test(q.d||""))));
// ===== B. Table: five rest buttons
const rb=await p.$$eval('[data-r]',x=>x.map(e=>e.innerText.trim()));
ok(T+"Table: 5 rest buttons incl. Short rest",JSON.stringify(rb)==='["End of combat","Short rest","Long rest","Interrupted long rest","New adventure"]',rb);
// perks catalogue: one perk with a frequency, usage recorded
const perkId=await p.evaluate(()=>{const a=AV.find(x=>x[4]);return a?a[0]:null});
// build a test sheet
const setup=async()=>p.evaluate(async pid=>{const c=S.ch.p1;
 c.ev=[{n:"A",d:"",f:"combat",m:3,u:3,v:"private"},{n:"B",d:"",f:"short",m:2,u:2,v:"private"},{n:"C",d:"",f:"day",m:4,u:4,v:"private"},{n:"D",d:"",f:"adventure",m:2,u:2,v:"private"},{n:"E",d:"",f:"none",m:1,u:0,v:"private"}];
 S.cfg.gp=[{id:"gbx",n:"Blessing X",d:"",to:"all",f:"day",m:4}];c.gu={gbx:4};
 if(pid){pkMat();S.cfg.pk.forEach(q=>{if(q.id===pid){q.f="short";q.m=2}});syncAV();c.av=[...new Set([...(c.av||[]),pid])];c.pu={[pid]:2}}
 await saveGP();await save();draw()},perkId);
const usage=()=>p.evaluate(pid=>({a:S.ch.p1.ev[0].u,b:S.ch.p1.ev[1].u,c:S.ch.p1.ev[2].u,d:S.ch.p1.ev[3].u,e:S.ch.p1.ev[4].u,g:S.ch.p1.gu.gbx||0,pk:pid?(S.ch.p1.pu[pid]||0):0}),perkId);
const only=async id=>{await p.click('[data-rtnone]');await p.click(`[data-rtp="${id}"]`)};
const rest=async k=>{await only('p1');await p.click(`[data-r="${k}"]`);await sl(300)};
await setup();
await rest('combat');let u=await usage();
ok(T+"End of combat: only /combat reset",u.a===0&&u.b===2&&u.c===4&&u.d===2&&u.g===4&&u.pk===2,u);
await setup();await rest('short');u=await usage();
ok(T+"Short rest: /combat + /short rest reset (perk too), long & adventure kept",u.a===0&&u.b===0&&u.c===4&&u.d===2&&u.g===4&&u.pk===0,u);
await setup();await rest('long');u=await usage();
ok(T+"Long rest: /combat + /short rest + /long rest reset, adventure kept",u.a===0&&u.b===0&&u.c===0&&u.d===2&&u.g===0&&u.pk===0,u);
await setup();await rest('inter');u=await usage();
ok(T+"Interrupted long rest: /combat + /short reset, /long rest halved (4 -> 2), adventure kept",u.a===0&&u.b===0&&u.c===2&&u.d===2&&u.g===2&&u.pk===0,u);
await setup();await rest('adventure');u=await usage();
ok(T+"New adventure resets everything",u.a===0&&u.b===0&&u.c===0&&u.d===0&&u.g===0&&u.pk===0,u);
ok(T+"Short rest is logged",await p.evaluate(()=>S.log.some(l=>/short rest → Alexios/.test(l[2]))));
await setup();await p.click('[data-rtall]');await p.click('[data-r="short"]');await sl(300);
ok(T+"Short rest on the whole table works",await p.evaluate(()=>S.ch.p1.ev[1].u===0&&S.log.some(l=>/short rest → table/.test(l[2]))));
// existing used state kept when only the label changed
await setup();
ok(T+"used counters are untouched by the migration",(await usage()).c===4);

// ===== C. Colours
await p.evaluate(()=>{S.tab="table";draw()});await sl(200);
ok(T+"each Table card has a Colour button with a dot",await p.$$eval('[data-pcp]',x=>x.length>=2&&x.every(e=>!!e.querySelector('.pdot'))));
await p.click('[data-pcp="p1"]');await sl(200);
const sw=await p.$$eval('#modal [data-pcs]',x=>({n:x.length,sq:x.filter(e=>e.classList.contains('sq')).length,cols:new Set(x.map(e=>e.style.background)).size}));
ok(T+"picker: 16 swatches (8 round + 8 square, all different)",sw.n===16&&sw.sq===8&&sw.cols===16,sw);
await p.click('#modal [data-pcs="4"]');await sl(300);
ok(T+"p1 colour saved in the server settings (S.cfg.pc)",await p.evaluate(async()=>{const c=await store.get("kcfg");return S.cfg.pc.p1===4&&c&&c.pc&&c.pc.p1===4}));
await p.click('[data-pcp="p2"]');await sl(200);await p.click('#modal [data-pcs="4"]');await sl(300);
ok(T+"duplicate colour: discreet warning only, still applied",await p.evaluate(()=>S.cfg.pc.p2===4)&&/already|same|used|another/i.test(await p.innerText('#toast')),await p.innerText('#toast'));
await p.click('[data-pcp="p2"]');await sl(200);await p.click('#modal [data-pcs="12"]');await sl(300);
ok(T+"square colour (index 12) accepted; dot is square",await p.evaluate(()=>S.cfg.pc.p2===12&&pdot("p2").includes('pdot sq')));
// dots in GM views
await p.evaluate(async()=>{S.cfg.gp=[{id:"gb1",n:"Blessing One",d:"x",to:"p1"}];await saveGP();S.tab="cre";draw()});await sl(250);await openAll();
ok(T+"Creations: group title carries the player's dot",await p.$$eval('#app summary .pdot, #app .crw .pdot',x=>x.length)>=1);
let opts=[];for(const k of ["itm","bls"]){await p.evaluate(k=>{S.tab="create";uiGet("sub").crt=k;uiSet("sub");draw()},k);await sl(200);opts=opts.concat(await p.$$eval('#gp option, #gkt option',x=>x.map(o=>o.textContent)))}
ok(T+"Create forms: player options start with a coloured emoji",opts.some(t=>/Alexios/.test(t)&&/^[🔴🟠🟡🟢🔵🟣🟤⚪🟥🟧🟨🟩🟦🟪🟫⬜]/u.test(t.trim())),opts);
await p.evaluate(()=>{S.tab="acc";draw()});await sl(250);await openAll();
ok(T+"Accounts tab shows dots",await p.$$eval('#app .pdot',x=>x.length)>=1);
// Log: coloured names, no dot
await p.evaluate(async()=>{await save("Alexios uses a power","Alexios");await save("note about Brienne","GM");S.tab="log";draw()});await sl(250);
const lg=await p.evaluate(()=>{const w=[...document.querySelectorAll('.lw span')].map(e=>e.style.color),m=[...document.querySelectorAll('.lm span')].map(e=>e.style.color);return {w,m,dots:document.querySelectorAll('.lg .pdot').length}});
ok(T+"Log: names rendered in the player's colour (no dots)",lg.w.length>=1&&lg.m.length>=1&&lg.dots===0&&lg.w.every(c=>!!c),lg);
const c4=await p.evaluate(()=>{const e=document.createElement('i');e.style.color=PCOL[4][0];document.body.appendChild(e);const v=getComputedStyle(e).color;e.remove();return v});
ok(T+"Log colour equals the colour chosen in the picker",await p.evaluate(c=>[...document.querySelectorAll('.lg span')].some(e=>getComputedStyle(e).color===c),c4));

// ===== D. Create tab has no Blessings list; Creations holds it
let nbl=0;for(const k of ["pow","prk","bls","fra","itm"]){await p.evaluate(k=>{S.tab="create";uiGet("sub").crt=k;uiSet("sub");draw()},k);await sl(150);nbl+=await p.$$eval('[data-gk$="|n"]',x=>x.length)}
ok(T+"Create tab: no blessings list",nbl===0);
await p.evaluate(()=>{S.tab="cre";draw()});await sl(250);await openAll();
ok(T+"Creations tab: blessing is listed (read-only until Modify)",await p.$$eval('[data-gk="gb1|n"]',x=>x.length)===1&&await p.$eval('[data-gk="gb1|n"]',e=>e.disabled||e.readOnly));

// ===== E. Modify / Save / Cancel (GM, Creations)
await mod(p,'[data-gk="gb1|n"]');
ok(T+"Modify makes fields editable; Save/Cancel appear",await p.$eval('[data-gk="gb1|n"]',e=>!e.disabled&&!e.readOnly)&&await p.$$eval('[data-edsave]',x=>x.length)>=1&&await p.$$eval('[data-edcancel]',x=>x.length)>=1);
ok(T+"other controls locked while editing",await p.$$eval('#app button[data-edmod]',x=>x.every(e=>e.disabled)));
await p.fill('[data-gk="gb1|n"]','Temp name');await p.press('[data-gk="gb1|n"]','Tab');await sl(250);
ok(T+"pull refused while editing",await p.evaluate(async()=>(await pull())==="edit"));
await cx(p);
ok(T+"Cancel reverts everything",await p.evaluate(()=>S.cfg.gp.find(g=>g.id==="gb1").n==="Blessing One"&&!S.ed)&&await p.$eval('[data-gk="gb1|n"]',e=>e.value==="Blessing One"));
await mod(p,'[data-gk="gb1|n"]');await p.fill('[data-gk="gb1|n"]','Blessing Uno');await p.press('[data-gk="gb1|n"]','Tab');await sl(200);
await sv(p);
ok(T+"Save writes the change to the server + logs it",await p.evaluate(async()=>{const c=await store.get("kcfg");return c.gp.find(g=>g.id==="gb1").n==="Blessing Uno"&&S.log.some(l=>/Blessing edited/.test(l[2]))&&!S.ed}));
await mod(p,'[data-gk="gb1|n"]');await p.fill('[data-gk="gb1|n"]','Other');await p.press('[data-gk="gb1|n"]','Tab');await sl(200);
await p.evaluate(()=>{S.tab="table";draw()});await sl(250);
ok(T+"changing tab cancels the open edit",await p.evaluate(()=>!S.ed&&S.cfg.gp.find(g=>g.id==="gb1").n==="Blessing Uno"));
// delete confirmation
await p.evaluate(()=>{S.tab="cre";draw()});await sl(250);await openAll();
await p.click('[data-gkd="gb1"]');await sl(200);
ok(T+"Delete asks for confirmation",/delete this blessing/i.test(await p.innerText('#modal')));
await p.click('#cn');await sl(200);
ok(T+"cancelling keeps the blessing",await p.evaluate(()=>S.cfg.gp.some(g=>g.id==="gb1")));
// quick controls stay direct: pool in the GM tab of the live sheet
await p.evaluate(()=>{S.spy="p1";S.me="p1";S.tab="gmt";draw()});await sl(300);await openAll();
const pool0=await p.evaluate(()=>S.ch.p1.pool.lvl);
const pl=await p.$('[data-gpl="p1"]');
if(pl){await p.fill('[data-gpl="p1"]',String(pool0===5?6:5));await p.press('[data-gpl="p1"]','Tab');await sl(300)}
ok(T+"quick control (pool) works without Modify",!!pl&&await p.evaluate(a=>S.ch.p1.pool.lvl!==a,pool0));

// ===== F. Player: backpack items
await p.evaluate(async()=>{const c=S.ch.p1;c.inv=[{n:"Rope",d:"Long rope",s:1},{n:"Gift",d:"From the GM",s:1,g:1}];c.eq.r={n:"Ring",d:"",s:1};c.eq.l=null;S.spy=null;S.me="p1";S.role="player";S.user="x";S.tab="inv";S.cfg.pc=S.cfg.pc;await save();draw()});await sl(300);await openAll();
ok(T+"player items: Modify on own item, none on the GM item",await p.$$eval('[data-edmod^="pi|inv|0"]',x=>x.length)===1&&await p.$$eval('[data-edmod^="pi|inv|1"]',x=>x.length)===0);
ok(T+"discard ✕ is the small button",await p.$$eval('[data-ir]',x=>x.length&&x.every(e=>e.classList.contains('xs'))));
await p.click('[data-edmod="pi|inv|0"]');await sl(250);
ok(T+"edit form: name, description, size",await p.$$eval('[data-pi^="inv|0|"]',x=>x.length)===3);
await p.fill('[data-pi="inv|0|n"]','Hemp rope');await p.press('[data-pi="inv|0|n"]','Tab');await sl(150);
await p.fill('[data-pi="inv|0|d"]','Thirty metres.');await p.press('[data-pi="inv|0|d"]','Tab');await sl(150);
await p.selectOption('[data-pi="inv|0|s"]','2');await sl(250);
await p.click('[data-edcancel]');await sl(250);
ok(T+"Cancel discards the item edit",await p.evaluate(()=>{const x=S.ch.p1.inv[0];return x.n==="Rope"&&x.d==="Long rope"&&x.s===1}));
await p.click('[data-edmod="pi|inv|0"]');await sl(250);
await p.fill('[data-pi="inv|0|n"]','Hemp rope');await p.press('[data-pi="inv|0|n"]','Tab');await sl(150);
await p.selectOption('[data-pi="inv|0|s"]','2');await sl(250);
await p.click('[data-edsave]');await sl(400);
ok(T+"Save applies name + size and logs 'item edited'",await p.evaluate(()=>{const x=S.ch.p1.inv[0];return x.n==="Hemp rope"&&x.s===2&&S.log.some(l=>/item edited: Hemp rope/.test(l[2]))&&!S.ed}));
// capacity refusal
await p.evaluate(async()=>{S.ch.p1.inv=[{n:"Rope",d:"",s:3},{n:"Sack",d:"",s:3},{n:"Chest",d:"",s:3},{n:"Pebble",d:"",s:0.5}];await save();draw()});await sl(250);await openAll();
await p.click('[data-edmod="pi|inv|3"]');await sl(250);
await p.selectOption('[data-pi="inv|3|s"]','3');await sl(250);
ok(T+"size refused when the backpack is full",await p.evaluate(()=>S.ch.p1.inv[3].s===0.5)&&/room|space|slot/i.test(await p.innerText('#toast')));
await p.click('[data-edcancel]');await sl(250);
// discard confirmation (backpack)
await p.click('[data-ir="3"]');await sl(200);
ok(T+"discard asks for confirmation",/discard this item/i.test(await p.innerText('#modal')));
await p.click('#cn');await sl(200);
ok(T+"cancel keeps the item",await p.evaluate(()=>S.ch.p1.inv.length)===4);
await p.click('[data-ir="3"]');await sl(200);await p.click('#cy');await sl(300);
ok(T+"confirm removes the item",await p.evaluate(()=>S.ch.p1.inv.length===3&&!S.ch.p1.inv.some(x=>x.n==="Pebble")));
// worn item
await openAll();
const ur=await p.$$eval('[data-ur]',x=>x.map(e=>e.dataset.ur));
ok(T+"worn item has a ✕ too",ur.length>=1,ur);
await p.click('[data-ur="r"]');await sl(200);
ok(T+"worn discard asks for confirmation",/discard this item/i.test(await p.innerText('#modal')));
await p.click('#cn');await sl(200);
ok(T+"cancel keeps the worn item",await p.evaluate(()=>!!S.ch.p1.eq.r));
await p.click('[data-ur="r"]');await sl(200);await p.click('#cy');await sl(300);
ok(T+"confirm removes the worn item",await p.evaluate(()=>!S.ch.p1.eq.r));
await p.screenshot({path:`nf3_${W}.png`,fullPage:false});
await p.close()}
await b.close();console.log(fails?`FAILS ${fails}`:'ALL OK')})();
