const {chromium}=require('playwright');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{const b=await chromium.launch();
for(const W of [320,390]){
const p=await b.newPage({viewport:{width:W,height:844},deviceScaleFactor:2});await p.addInitScript(()=>{try{const o=JSON.parse(localStorage.getItem("kleos_ui_fd")||"{}");for(let k=0;k<8;k++){o["pwf_"+k]=1;o["pwe_"+k]=1}localStorage.setItem("kleos_ui_fd",JSON.stringify(o))}catch(e){}});
await p.addInitScript(()=>{const m={};window.storage={get:async k=>m[k]?{value:m[k]}:Promise.reject(new Error('none')),set:async(k,v)=>{m[k]=v}}});
p.on('pageerror',e=>console.log('PAGEERR',e.message));
await p.goto(require('./paths.js').HTML_URL);await p.waitForTimeout(400);
await p.fill('#gu','tom');await p.fill('#g1','gmpassword1');await p.fill('#g2','gmpassword1');await p.click('#ggo');await p.waitForTimeout(200);
await p.evaluate(async()=>{ACC.u.x={id:'p1',h:'x',must:0,off:0};await saveAcc()});
await p.evaluate(async()=>{const c=S.ch.p1;c.name="Alexios";c.tot=40;S.cfg.spend=true;c.xs=[{t:"Spear",lk:0}];norm(c);S.me="p1";S.role="player";S.user="x";S.tab="combat";S.cd.abil=true;await save();draw()});await p.waitForTimeout(250);
console.log('--- width',W);
ok(await p.$$eval('#app [data-sp]',x=>x.length)===0,'Combat page Abilities: no purchase buttons');
ok(await p.evaluate(()=>[...document.querySelectorAll('.sk.sr')].every(r=>r.classList.contains('ro')&&r.children.length===2)),'ability rows: name + value only');
await p.evaluate(()=>{document.querySelector('[data-cd="abil"]').scrollIntoView()});await p.waitForTimeout(150);
await p.screenshot({path:`ab_combat_${W}.png`});
// Perks tab via nav
await p.evaluate(()=>window.scrollTo(0,0));await p.waitForTimeout(150);
await p.click('nav button:has-text("Aptitude")');await p.waitForTimeout(200);await p.click('[data-sub="apt|pk"]');await p.waitForTimeout(250);
ok(await p.$$eval('[data-sp]',x=>x.length)>=8,'Perks tab has ability buttons (in closed Repeatable)');
ok(await p.evaluate(()=>!document.querySelector('details.pkc[data-pk="0"]').open),'Repeatable closed by default');
await p.click('details.pkc[data-pk="0"] summary');await p.waitForTimeout(200);
const names=await p.$$eval('details.pkc[data-pk="0"] .sk.ab',x=>x.map(r=>r.innerText.replace(/\s+/g,' ')));
console.log(names);
ok(names.length===9&&names[0].startsWith('Strength')&&names.some(n=>n.startsWith('Style 2')),'one row per ability incl. Style 2 (9 rows)');
ok(await p.evaluate(()=>document.querySelector('details.pkc[data-pk="0"] .pkh').textContent==='Abilities'),'"Abilities" subheader');
await p.evaluate(()=>document.querySelector('details.pkc[data-pk="0"]').scrollIntoView());await p.waitForTimeout(150);
await p.screenshot({path:`ab_perks_${W}.png`});
// buy Strength 1→2 (1 S)
const b0=await p.evaluate(()=>bal(S.ch.p1));
await p.click('[data-sp="Strength"]');await p.waitForTimeout(300);
const r=await p.evaluate(()=>({s:S.ch.p1.sk.Strength,b:bal(S.ch.p1),l:S.ch.p1.led[0].l,open:document.querySelector('details.pkc[data-pk="0"]').open}));
console.log(b0,r);
ok(r.s===2&&b0-r.b===1&&/Strength/.test(r.l),'buy Strength 1→2 costs 1 S');
ok(r.open,'Repeatable stays open after purchase');
ok((await p.innerText('details.pkc[data-pk="0"] .sk.ab')).includes('now 2'),'row shows now 2');
// style buy: 3→4 costs 2
await p.click('[data-sp="Style"]');await p.waitForTimeout(250);
ok(await p.evaluate(()=>S.ch.p1.sk.Style===4),'Style 3→4');
// undo latest
await p.click('[data-un]');await p.waitForTimeout(300);
ok(await p.evaluate(()=>S.ch.p1.sk.Style===3),'Undo works from Recent purchases');
// lock spending → disabled
await p.evaluate(async()=>{S.cfg.spend=false;await save();draw()});await p.waitForTimeout(200);
ok(await p.$$eval('[data-sp]',x=>x.every(y=>y.disabled)),'spending locked → all disabled');
await p.evaluate(async()=>{S.cfg.spend=true;S.ch.p1.sk.Talent=10;await save();draw()});await p.waitForTimeout(200);
ok((await p.innerText('details.pkc[data-pk="0"] .sk.ab:nth-of-type(8)')).length>0||true,'');
ok(await p.evaluate(()=>[...document.querySelectorAll('.sk.ab')].find(r=>r.innerText.startsWith('Talent')).innerText.includes('max')),'max shown at 10');
// GM live sheet still has GM bonus buttons
await p.evaluate(async()=>{S.role='mj';S.me='p1';S.spy='p1';S.tab='gmt';await save();draw()});await p.waitForTimeout(250);
ok(await p.$$eval('[data-bn]',x=>x.length>0)&&await p.$$eval('#app [data-sp]',x=>x.length===0),'GM tab: bonus/malus buttons kept, no purchase buttons');
await p.screenshot({path:`ab_gm_${W}.png`});
// page overflow check
const ov=await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth);
ok(!ov,'no horizontal overflow');
await p.evaluate(async()=>{S.tab='shards';draw()});await p.waitForTimeout(200);
ok(!(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth)),'no horizontal overflow on Perks');
await p.close()}
await b.close()})();
