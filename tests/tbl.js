const {chromium}=require('playwright');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{const b=await chromium.launch();let errs=0;
for(const W of [320,390,1000]){
const ctx=await b.newContext({viewport:{width:W,height:844},deviceScaleFactor:W<500?2:1});const p=await ctx.newPage();await p.addInitScript(()=>{try{const o=JSON.parse(localStorage.getItem("kleos_ui_fd")||"{}");for(let k=0;k<8;k++){o["pwf_"+k]=1;o["pwe_"+k]=1}localStorage.setItem("kleos_ui_fd",JSON.stringify(o))}catch(e){}});
await p.addInitScript(()=>{const m={};window.storage={get:async k=>m[k]?{value:m[k]}:Promise.reject(new Error('none')),set:async(k,v)=>{m[k]=v}}});
p.on('pageerror',e=>{errs++;console.log('PAGEERR',e.message)});
await p.goto(require('./paths.js').HTML_URL);await p.waitForTimeout(300);
await p.fill('#gu','tom');await p.fill('#g1','gmpassword1');await p.fill('#g2','gmpassword1');await p.click('#ggo');await p.waitForTimeout(250);
await p.evaluate(async()=>{ACC.u.x={id:'p1',h:'x',must:0,off:0};await saveAcc()});
await p.evaluate(async()=>{S.user="tom";S.role="mj";S.me="mj";S.tab="table";S.ch.p1.name="Alexios";S.ch.p2.name="Brienne";S.ch.p2.hp=7;S.ch.p2.w[0]=1;S.ch.p3.name="Cassandra the Long-Named Seer";await save();draw()});await p.waitForTimeout(250);
if(W===390){
 const order=await p.evaluate(()=>[...document.querySelectorAll('#app h2, #app details>summary .tbn')].map(e=>e.textContent.trim().slice(0,22)));
 console.log(order.join(' | '));
 ok(order.indexOf('Rests (GM only)')<order.indexOf('Alexios')&&order.findIndex(x=>x.startsWith('The Balance'))<order.indexOf('Alexios'),'all global buttons come before the player sheets');
 ok(await p.evaluate(()=>document.querySelectorAll('details[data-tb][open]').length===3),'3 sheets open by default');
}
const ov=await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);ok(!ov,'no horizontal overflow at '+W);
await p.screenshot({path:`tbl_open_${W}.png`,fullPage:W===390});
// collapse one
await p.click('details[data-tb="p2"]>summary');await p.waitForTimeout(150);
ok(await p.evaluate(()=>!document.querySelector('details[data-tb="p2"]').open&&document.querySelector('details[data-tb="p1"]').open),'clicking the header folds only that sheet');
// change data → redraw keeps folded state
await p.evaluate(async()=>{S.ch.p1.hp=3;await save();draw()});await p.waitForTimeout(200);
ok(await p.evaluate(()=>!document.querySelector('details[data-tb="p2"]').open&&/Endurance 3\//.test(document.querySelector('details[data-tb="p1"] summary').innerText)),'redraw keeps the folded state and shows live Endurance in the header');
// reload keeps state
await p.reload();await p.waitForTimeout(300);
// collapse all / expand all
await p.evaluate(async()=>{S.user="tom";S.role="mj";S.me="mj";S.tab="table";draw()});await p.waitForTimeout(150);
await p.click('[data-tball]');await p.waitForTimeout(150);
ok(await p.evaluate(()=>document.querySelectorAll('details[data-tb][open]').length===0&&/Expand all/.test(document.querySelector('[data-tball]').textContent)),'Collapse all folds everything, button becomes Expand all');
if(W===390)await p.screenshot({path:'tbl_closed_390.png',fullPage:true});
await p.click('[data-tball]');await p.waitForTimeout(150);
ok(await p.evaluate(()=>document.querySelectorAll('details[data-tb][open]').length===3),'Expand all reopens everything');
// controls still work inside a sheet
await p.evaluate(async()=>{S.ch.p1.hp=5;S.ch.p1.max=10;await save();draw()});await p.waitForTimeout(150);
await p.selectOption('#n_p1','2');await p.click('[data-hc="p1|1"]');await p.waitForTimeout(250);
ok(await p.evaluate(()=>S.ch.p1.hp===7),'Restore button inside a sheet still works');
await p.click('details[data-tb="p3"]>summary');
await p.click('[data-r="long"]');await p.waitForTimeout(300);
ok(await p.evaluate(()=>S.ch.p1.hp===S.ch.p1.max),'Long rest button at the top still works');
await ctx.close()}
console.log('errors',errs);await b.close()})();
