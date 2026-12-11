const {chromium}=require('playwright');const {mod,sv,cx}=require('./edh.js');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{const b=await chromium.launch();let errs=0;
for(const W of [320,390,1000]){
const p=await b.newPage({viewport:{width:W,height:900},deviceScaleFactor:2});
await p.addInitScript(()=>{const m={};window.storage={get:async k=>m[k]?{value:m[k]}:Promise.reject(new Error('none')),set:async(k,v)=>{m[k]=v}}});
await p.addInitScript(()=>{try{localStorage.setItem("kleos_ui_fd",JSON.stringify({pc_pow:1,pc_eq:1,pc_prk:1,cr_pow:1,cr_prk:1,cr_bls:1,cr_gp:1,cr_fra:1,pwf_0:1,pwf_1:1,pwf_2:1,pwf_3:1,pwf_4:1,pwf_5:1,pwe_0:1,pwe_1:1,pwe_2:1,pwe_3:1,pwe_4:1,pwe_5:1,cr_itm:1,gt_lock:1,gt_fra:1,gt_ab:1,gt_sh:1,sh_name:1,sh_sp:1,sh_story:1,sh_goals:1,sh_bonds:1,sh_looks:1,sh_notes:1,sh_acc:1}))}catch(e){}});
p.on('pageerror',e=>{errs++;console.log('PAGEERR',e.message)});
await p.addInitScript(require('./openall.js'));await p.goto(require('./paths.js').HTML_URL);await p.waitForTimeout(400);
await p.fill('#gu','tom');await p.fill('#g1','gmpassword1');await p.fill('#g2','gmpassword1');await p.click('#ggo');await p.waitForTimeout(200);
await p.evaluate(async()=>{ACC.u.x={id:'p1',h:'x',must:0,off:0};await saveAcc()});
await p.evaluate(async()=>{const c=S.ch.p1;c.name="Alexios";S.ch.p2.name="Brienne";c.max=12;c.hp=7;c.w=[0,0,0];c.xs=[{t:"Spear",lk:0}];norm(c);S.me="p1";S.role="player";S.user="x";S.tab="combat";await save();draw()});await p.waitForTimeout(250);
console.log('--- width',W);
// ===== wound window
ok(await p.$$eval('.wpn',x=>x.length)===0,'no inline panel anymore');
await p.click('.wic.w1');await p.waitForTimeout(250);
const md=await p.evaluate(()=>({d:getComputedStyle(document.querySelector('#modal')).display,h:document.querySelector('#modal h3').innerText,cls:document.querySelector('#modal .card').className,btn:document.querySelector('#wtg').textContent,t:document.querySelector('#modal').innerText.replace(/\s+/g,' ')}));
console.log(md);
ok(md.d==='flex'&&/Serious/.test(md.h)&&/rule/.test(md.cls)&&md.btn==='Activate','icon tap opens a rule-style window with Activate');
await p.screenshot({path:`wm_a_${W}.png`});
await p.selectOption('#wsel','Aura');await p.waitForTimeout(250);
ok(await p.evaluate(()=>S.ch.p1.wsk[1]==='Aura')&&await p.evaluate(()=>getComputedStyle(document.querySelector('#modal')).display==='flex'),'choosing the ability keeps the window open and saves');
await p.click('#wtg');await p.waitForTimeout(300);
ok(await p.evaluate(()=>S.ch.p1.w.join('')==='010'&&getComputedStyle(document.querySelector('#modal')).display==='none'),'Activate → wound on, window closes');
ok(await p.$eval('.wic.w1',x=>x.classList.contains('on')),'icon coloured');
await p.click('.wic.w1');await p.waitForTimeout(250);
ok(await p.$eval('#wtg',x=>x.textContent==='Remove')&&await p.$eval('#wsel',x=>x.value==='Aura'),'reopen: Remove + ability remembered');
await p.screenshot({path:`wm_b_${W}.png`});
await p.click('#wru');await p.waitForTimeout(200);
ok((await p.innerText('#modal h3')).includes('Wounds'),'"Wound rules" opens the rule');
await p.click('#mc');await p.waitForTimeout(150);
await p.click('.wic.w1');await p.waitForTimeout(200);await p.click('#mc');await p.waitForTimeout(150);
ok(await p.evaluate(()=>S.ch.p1.w.join('')==='010'),'Close changes nothing');
await p.click('.wic.w1');await p.waitForTimeout(200);await p.mouse.click(5,5);await p.waitForTimeout(150);
ok(await p.evaluate(()=>getComputedStyle(document.querySelector('#modal')).display==='none'),'click outside closes');
await p.click('.wic.w1');await p.waitForTimeout(200);await p.click('#wtg');await p.waitForTimeout(250);
ok(await p.evaluate(()=>S.ch.p1.w.join('')==='000'),'Remove works');
// ===== GM perks
await p.evaluate(async()=>{S.role='mj';S.me='mj';S.spy=null;S.tab='create';uiGet('sub').crt='bls';uiSet('sub');await save();draw()});await p.waitForTimeout(250);
ok(/create blessings/i.test(await p.innerText('#app'))&&!/no blessings yet/i.test(await p.innerText('#app')),'Create tab: blessings form, no list (lists live in Creations)');
await p.click('#gkok');await p.waitForTimeout(150);
ok(await p.evaluate(()=>!(S.cfg.gp||[]).length),'empty name refused');
await p.fill('#gkn','Blessing of Athena');await p.fill('#gkd','Once per session, reroll one die.\nSecond line.');await p.click('#gkok');await p.waitForTimeout(300);
ok(await p.evaluate(()=>S.cfg.gp.length===1&&S.cfg.gp[0].to==='all'&&S.cfg.gp[0].n==='Blessing of Athena'),'created for whole table');
ok(await p.$$eval('[data-gk$="|n"]',x=>x.length)===0&&await p.evaluate(()=>String(S.log[0]).includes('Blessing created')),'not listed in Create, logged');
await p.fill('#gkn','Pact of Ares');await p.fill('#gkd','Only for Alexios.');await p.selectOption('#gkt','p1');await p.click('#gkok');await p.waitForTimeout(300);
ok(await p.evaluate(()=>S.cfg.gp.length===2&&S.cfg.gp[1].to==='p1'),'second perk for a single player');
await p.screenshot({path:`gp_gm_${W}.png`,fullPage:true});
// player p1 sees both, p2 sees only the first
const vis=async id=>{await p.evaluate(async id=>{S.role='player';S.me=id;S.user='x';S.tab='combat';S.cd.perks=true;draw()},id);await p.waitForTimeout(250);return p.$$eval('details[data-cd="perks"] [data-gperk]',x=>x.map(y=>y.textContent))};
const v1=await vis('p1'),v2=await vis('p2');console.log(v1,v2);
ok(v1.join()==='Blessing of Athena,Pact of Ares'&&v2.join()==='Blessing of Athena','p1 sees both, p2 only the table-wide one');
ok(await p.evaluate(()=>S.me==='p2'&&document.querySelector('details[data-cd="perks"] .pkn').textContent==='1'),'perk count includes GM perks');
await vis('p1');
await p.click('[data-gperk]');await p.waitForTimeout(250);
const gm=await p.innerText('#modal');console.log(gm.replace(/\s+/g,' '));
ok(/Blessing of Athena/.test(gm)&&/reroll one die/.test(gm)&&/Second line/.test(gm),'tap opens the description window (with line breaks as paragraphs)');
await p.click('#mc');await p.waitForTimeout(150);
await p.screenshot({path:`gp_player_${W}.png`,clip:{x:0,y:0,width:W,height:900}});
// GM edit
await p.evaluate(async()=>{S.role='mj';S.me='mj';S.spy=null;S.tab='cre';draw()});await p.waitForTimeout(250);
const nm=await p.$$eval('[data-gk$="|n"]',x=>x[0].dataset.gk);
await mod(p,`[data-gk="${nm}"]`);
await p.fill(`[data-gk="${nm}"]`,'Blessing of Athena II');await p.press(`[data-gk="${nm}"]`,'Tab');await p.waitForTimeout(300);
ok(await p.evaluate(()=>S.cfg.gp[0].n==='Blessing of Athena II'),'name edited');
const dd=nm.replace('|n','|d');
await p.fill(`[data-gk="${dd}"]`,'New text');await p.press(`[data-gk="${dd}"]`,'Tab');await p.waitForTimeout(300);
ok(await p.evaluate(()=>S.cfg.gp[0].d==='New text'),'description edited');
await p.fill(`[data-gk="${nm}"]`,'   ');await p.press(`[data-gk="${nm}"]`,'Tab');await p.waitForTimeout(300);
ok(await p.evaluate(()=>S.cfg.gp[0].n==='Blessing of Athena II')&&await p.$eval(`[data-gk="${nm}"]`,x=>x.value==='Blessing of Athena II'),'blank name rejected (reverts)');
const gid=nm.split('|')[0];
await p.selectOption(`[data-gkt="${gid}"]`,'p2');await p.waitForTimeout(300);
ok(await p.evaluate(()=>S.cfg.gp[0].to==='p2'),'recipient changed to p2');
await sv(p);
const v1b=await vis('p1'),v2b=await vis('p2');console.log(v1b,v2b);
ok(v1b.join()==='Pact of Ares'&&v2b.join()==='Blessing of Athena II','visibility follows the edit');
// delete
await p.evaluate(async()=>{S.role='mj';S.me='mj';S.spy=null;S.tab='cre';draw()});await p.waitForTimeout(250);await p.evaluate(()=>document.querySelectorAll('#app details').forEach(d=>d.open=true));await p.waitForTimeout(100);
await p.click(`[data-gkd="${gid}"]`);await p.waitForTimeout(200);
ok((await p.innerText('#modal')).includes('Delete this blessing?')&&await p.evaluate(()=>S.cfg.gp.length===2),'delete asks confirmation');
await p.click('#modal #cn');await p.waitForTimeout(150);ok(await p.evaluate(()=>S.cfg.gp.length===2),'cancel keeps');
await p.click(`[data-gkd="${gid}"]`);await p.waitForTimeout(200);await p.click('#cy');await p.waitForTimeout(300);
ok(await p.evaluate(()=>S.cfg.gp.length===1&&S.cfg.gp[0].n==='Pact of Ares'),'delete works');
ok((await vis('p2')).length===0,'deleted perk gone from the player sheet');
// persistence through the poll / storage
await p.evaluate(async()=>{S.cfg.spend=1;await store.set("kcfg",S.cfg)});
const stored=await p.evaluate(async()=>(await store.get("kcfg")).gp.length);ok(stored===1,'stored in kcfg');
// GM live sheet shows perk too
await p.evaluate(async()=>{S.role='mj';S.me='p1';S.spy='p1';S.tab='combat';S.cd.perks=true;draw()});await p.waitForTimeout(250);
ok(await p.$$eval('details[data-cd="perks"] [data-gperk]',x=>x.length)===1,'GM live sheet shows the perk');
ok(!(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth)),'no horizontal overflow');
await p.close()}
console.log('errors',errs);await b.close()})();
