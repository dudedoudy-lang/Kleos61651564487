const {chromium}=require('playwright');const {mod,sv,cx}=require('./edh.js');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2});
await p.addInitScript(()=>{const m={};window.storage={get:async k=>m[k]?{value:m[k]}:Promise.reject(new Error('none')),set:async(k,v)=>{m[k]=v}}});
await p.addInitScript(()=>{try{localStorage.setItem("kleos_ui_fd",JSON.stringify({pc_pow:1,pc_eq:1,pc_prk:1,cr_pow:1,cr_prk:1,cr_gp:1,cr_fra:1,pwf_0:1,pwf_1:1,pwf_2:1,pwf_3:1,pwf_4:1,pwf_5:1,pwe_0:1,pwe_1:1,pwe_2:1,pwe_3:1,pwe_4:1,pwe_5:1,cr_itm:1,gt_lock:1,gt_fra:1,gt_ab:1,gt_sh:1,sh_name:1,sh_sp:1,sh_story:1,sh_goals:1,sh_bonds:1,sh_looks:1,sh_notes:1,sh_acc:1}))}catch(e){}});
p.on('pageerror',e=>console.log('PAGEERR',e.message));
await p.addInitScript(require('./openall.js'));await p.goto(require('./paths.js').HTML_URL);await p.waitForTimeout(400);
await p.fill('#gu','tom');await p.fill('#g1','gmpassword1');await p.fill('#g2','gmpassword1');await p.click('#ggo');await p.waitForTimeout(200);
await p.evaluate(async()=>{ACC.u.x={id:'p1',h:'x',must:0,off:0};await saveAcc()});
// ---- seed old-format data and migrate
const mig=await p.evaluate(async()=>{const c=S.ch.p1;c.name="Alexios";delete c.fs;c.tot=40;S.cfg.spend=true;
 c.fr=[{n:"Spark",s:2,o:"recognition",t:"Old text",e:1},{n:"Dawn",s:1,o:"sponsor",t:"",e:1},{n:"Relic",s:1,o:"artifact",t:"",e:1},{n:"Third",s:1,o:"recognition",t:"x",e:1}];
 norm(c);await save();return JSON.parse(JSON.stringify({fs:c.fs,fr:c.fr}))});
console.log(JSON.stringify(mig));
ok(mig.fs===2,'slots default 2 on old data');
ok(mig.fr[0].lv[0]==="Old text"&&mig.fr[0].lv.length===4&&mig.fr[0].s===2&&mig.fr[0].u===2&&mig.fr[0].t===undefined,'old Fragment migrated (text → stage 1, selected = highest)');
ok(mig.fr.map(f=>f.e).join("")==="1110","extra equipped over slots auto-unequipped (artifact excluded): "+mig.fr.map(f=>f.e).join(""));
// ---- player Powers
await p.evaluate(async()=>{const c=S.ch.p1;c.fr[1].e=0;c.fr[3].e=0;c.pool={lvl:2,cur:2};S.me="p1";S.role="player";S.user="x";S.tab="powers";await save();draw()});await p.waitForTimeout(250);
let t=await p.innerText('#app');
ok(/Fragment slots 1 \/ 2/.test(t),'pool card shows "Fragment slots 1 / 2"');
ok(!t.includes('Granted by the GM · 4 equipped'),'old long line absent');
ok(await p.$$eval('[data-fu]',x=>x.length===2),'Spark shows stage buttons 1-2 only (others have single Stage 1)');
ok(await p.$eval('[data-fu="0|2"]',x=>x.classList.contains('on')),'Stage 2 selected by default');
ok(/Activate −2/.test(await p.innerText('[data-fa="0"]')),'Activate cost = selected stage (2)');
await p.click('[data-fu="0|1"]');await p.waitForTimeout(200);
ok(/Activate −1/.test(await p.innerText('[data-fa="0"]'))&&await p.evaluate(()=>S.ch.p1.fr[0].u===1),'select Stage 1 → Activate −1');
ok((await p.innerText('#app')).includes('Old text'),'stage text shown');
// equip Dawn → slots 2/2, Third disabled, Relic free
await p.check('[data-fe="1"]');await p.waitForTimeout(250);
ok(/Fragment slots 2 \/ 2/.test(await p.innerText('#app')),'equip 2nd → 2 / 2');
ok(await p.$eval('[data-fe="3"]',x=>x.disabled)&&!(await p.$eval('[data-fe="2"]',x=>x.disabled)),'3rd normal disabled, artifact still equippable');
ok((await p.innerText('#app')).includes('slots full'),'"slots full" hint');
// forced equip attempt through handler
await p.evaluate(()=>{const b=document.querySelector('[data-fe="3"]');b.disabled=false;b.checked=true;b.dispatchEvent(new Event('change'))});await p.waitForTimeout(250);
ok(await p.evaluate(()=>S.ch.p1.fr[3].e===0)&&(await p.innerText('#toast')).includes('No free Fragment slot'),'handler refuses beyond slots + toast');
await p.check('[data-fe="2"]');await p.waitForTimeout(250);
ok(/Fragment slots 2 \/ 2/.test(await p.innerText('#app'))&&await p.evaluate(()=>S.ch.p1.fr[2].e===1),'artifact equip takes no slot');
await p.screenshot({path:'fr_player.png'});
// activate at stage 1: pool 2 → 1
await p.click('[data-fa="0"]');await p.waitForTimeout(250);
ok(await p.evaluate(()=>S.ch.p1.pool.cur===1&&String(S.log[0]).includes('Stage 1, −1')),'activate stage 1 costs 1 : '+await p.evaluate(()=>S.log[0]));
// choose stage 2 with pool 1 → force
await p.click('[data-fu="0|2"]');await p.waitForTimeout(200);
ok(/Force −2/.test(await p.innerText('[data-fa="0"]')),'Force −2 at stage 2 with pool 1');
await p.click('[data-fa="0"]');await p.waitForTimeout(200);
const cm=await p.innerText('#modal');
ok(/Stage 2 costs 2/.test(cm)&&/removes 1 max Endurance/.test(cm),'force confirm mentions stage & overrun: '+cm.replace(/\s+/g,' ').slice(0,200));
await p.click('#cn');await p.waitForTimeout(150);
ok(await p.evaluate(()=>S.ch.p1.pool.cur===1),'cancel keeps pool');
// ---- GM side
await p.evaluate(async()=>{S.role='mj';S.me='p1';S.spy='p1';S.tab='combat';await save();draw()});await p.waitForTimeout(300);
await p.evaluate(()=>window.scrollTo(0,0));await p.click('nav button:has-text("GM")');await p.waitForTimeout(250);
t=await p.innerText('#app');
ok(t.includes('Fragments')&&t.includes('Equip slots')&&t.includes('Spark')&&t.includes('Dawn'),'GM tab shows Fragments section');
ok(await p.$$eval('[data-gfd]',x=>x.length===4)&&await p.$$eval('[data-gfs]',x=>x.length===4),'delete + stage select for each Fragment');
ok(await p.$$eval('[data-gft^="p1|0|"]',x=>x.length===4),'Spark: 2 textareas (stages unlocked)');
await p.screenshot({path:'fr_gm.png',fullPage:true});
// edit stage 2 text
await mod(p,'[data-gft="p1|0|1"]');await p.fill('[data-gft="p1|0|1"]','Stage two power');await p.press('[data-gft="p1|0|1"]','Tab');await p.waitForTimeout(300);
ok(await p.evaluate(()=>S.ch.p1.fr[0].lv[1]==="Stage two power"),'GM edits stage 2 text');
await sv(p);
await mod(p,'[data-gfs="p1|1"]');
// unlock stage 3 on Dawn
await p.selectOption('[data-gfs="p1|1"]','3');await p.waitForTimeout(300);
ok(await p.evaluate(()=>S.ch.p1.fr[1].s===3)&&await p.$$eval('[data-gft^="p1|1|"]',x=>x.length===4),'GM unlocks Stage 3 on Dawn (3 textareas)');
await p.fill('[data-gft="p1|1|2"]','Dawn at three');await p.press('[data-gft="p1|1|2"]','Tab');await p.waitForTimeout(250);
await p.selectOption('[data-gfs="p1|1"]','1');await p.waitForTimeout(300);
await p.selectOption('[data-gfs="p1|1"]','3');await p.waitForTimeout(300);
ok(await p.evaluate(()=>S.ch.p1.fr[1].lv[2]==="Dawn at three"),'text of a re-locked stage is kept');
await sv(p);
ok(await p.evaluate(()=>S.log.some(l=>String(l).includes('stages unlocked 1 → 3'))),'log entry for stage unlock');
// slots: lower 2 → 1: Dawn (2nd equipped normal) unequipped
const eqBefore=await p.evaluate(()=>S.ch.p1.fr.map(f=>f.e).join(""));
await p.click('[data-gsl="p1|-1"]');await p.waitForTimeout(300);
const st=await p.evaluate(()=>({fs:S.ch.p1.fs,e:S.ch.p1.fr.map(f=>f.e).join(""),l:S.log[0]}));
console.log(eqBefore,st);
ok(st.fs===1&&st.e==="1010"&&/unequipped: Dawn/.test(st.l),'lowering slots auto-unequips excess (artifact kept) and logs');
await p.click('[data-gsl="p1|-1"]');await p.waitForTimeout(250);
ok(await p.evaluate(()=>S.ch.p1.fs===0&&S.ch.p1.fr.map(f=>f.e).join("")==="0010"),'slots 0: only artifact stays');
ok(await p.$eval('[data-gsl="p1|-1"]',x=>x.disabled),'− disabled at 0');
for(let k=0;k<12;k++){const d=await p.$eval('[data-gsl="p1|1"]',x=>x.disabled);if(!d){await p.click('[data-gsl="p1|1"]');await p.waitForTimeout(120)}}
ok(await p.evaluate(()=>S.ch.p1.fs===10)&&await p.$eval('[data-gsl="p1|1"]',x=>x.disabled),'cap 10, + disabled');
// back to 2
for(let k=0;k<8;k++){await p.click('[data-gsl="p1|-1"]');await p.waitForTimeout(120)}
ok(await p.evaluate(()=>S.ch.p1.fs===2),'back to 2 slots');
// delete with confirm
await p.click('[data-gfd="p1|3"]');await p.waitForTimeout(200);
ok((await p.innerText('#modal')).includes('Delete this Fragment?')&&await p.evaluate(()=>S.ch.p1.fr.length===4),'delete asks confirmation');
await p.click('#cn');await p.waitForTimeout(150);
ok(await p.evaluate(()=>S.ch.p1.fr.length===4),'cancel keeps it');
await p.click('[data-gfd="p1|3"]');await p.waitForTimeout(200);await p.click('#cy');await p.waitForTimeout(300);
ok(await p.evaluate(()=>S.ch.p1.fr.length===3&&!S.ch.p1.fr.some(f=>f.n==="Third")),'delete works');
// player sees the new stages
await p.evaluate(async()=>{S.tab="powers";draw()});await p.waitForTimeout(200);
ok(await p.$$eval('[data-fu^="1|"]',x=>x.length===3),'Dawn has 3 stage buttons for the player');
// ---- Create tab
await p.evaluate(async()=>{S.spy=null;S.tab="create";uiGet("sub").crt="fra";uiSet("sub");draw()});await p.waitForTimeout(200);
ok(await p.evaluate(()=>document.querySelectorAll('.fsx').length===4&&!!document.querySelector('#fs0')),'Create form: stage checkboxes + starting stage');
await p.fill('#fn','Echo');await p.fill('#ft','First stage text');await p.selectOption('#fp','p1');await p.click('#fok');await p.waitForTimeout(300);
const ech=await p.evaluate(()=>S.ch.p1.fr.find(f=>f.n==="Echo"));console.log(JSON.stringify(ech));
ok(ech&&ech.s===1&&ech.u===1&&ech.lv[0]==="First stage text"&&ech.lv.length===4&&ech.st.join()==='1,2,3,4','created at Stage 1 with text, all 4 Stages');
ok(await p.evaluate(()=>S.tab==='create'),'after creating, still on the Create page');

// ---- rules text
await p.evaluate(async()=>{S.spy="p1";S.me="p1";S.tab="powers";draw()});await p.waitForTimeout(200);
await p.click('[data-rule="frag"]');await p.waitForTimeout(200);
const rt=await p.innerText('#modal');
ok(/2 at the start/.test(rt)&&/Stage you choose/.test(rt)&&!/4 equipped at most/.test(rt),'RULES.frag updated');
await b.close()})();
