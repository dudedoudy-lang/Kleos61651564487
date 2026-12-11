const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();let fails=0;
const ok=(n,c,x)=>{console.log((c?"PASS ":"FAIL ")+n+(c?"":" "+JSON.stringify(x)));if(!c)fails++};
for(const W of [320,390,1000]){
const p=await b.newPage({viewport:{width:W,height:800}});await p.addInitScript(()=>{try{const o=JSON.parse(localStorage.getItem("kleos_ui_fd")||"{}");for(let k=0;k<8;k++){o["pwf_"+k]=1;o["pwe_"+k]=1}localStorage.setItem("kleos_ui_fd",JSON.stringify(o))}catch(e){}});
await p.addInitScript(()=>{const m={};window.storage={get:async k=>m[k]?{value:m[k]}:Promise.reject(new Error('none')),set:async(k,v)=>{m[k]=v}}});
p.on('pageerror',e=>{fails++;console.log('PAGEERR',e.message)});
await p.goto(require('./paths.js').HTML_URL);await p.waitForTimeout(300);
await p.fill('#gu','tom');await p.fill('#g1','gmpassword1');await p.fill('#g2','gmpassword1');await p.click('#ggo');await p.waitForTimeout(250);
await p.evaluate(async()=>{ACC.u.x={id:'p1',h:'x',must:0,off:0};await saveAcc()});
await p.evaluate(()=>{S.user="x";S.me="p1";S.role="player";S.tab="inv";draw()});await p.waitForTimeout(150);
const cash=()=>p.evaluate(()=>S.ch.p1.cash);
const winOpen=()=>p.evaluate(()=>getComputedStyle(document.querySelector("#modal")).display==="flex");
const open=async()=>{if(!(await winOpen()))await p.click('[data-purse="p1"]');await p.waitForTimeout(80)};
const closeW=async()=>{if(await winOpen())await p.click('#pmc');await p.waitForTimeout(60)};
const add=async(v,u,sg)=>{await open();await p.fill('#cash_p1',String(v));await p.selectOption('#cu_p1',String(u));await p.click(`[data-cc="p1|${sg}"]`);await p.waitForTimeout(250)};
ok(W+" default cash 0",await cash()===0,await cash());
const lab=()=>p.getAttribute('#app .pc','aria-label');
ok(W+" purse card shown: 0 drachmas + copper coin",await lab()==="0 drachmas"&&(await p.$$('#app .pc svg.coin')).length===1&&/0 drachmas in total/.test(await p.textContent('#app')));
ok(W+" no 'coins take no space' text",!/take no space/i.test(await p.textContent('#app')));
ok(W+" the purse card shows the picture only (no input on the page itself)",(await p.$$('#app #cash_p1')).length===0&&(await p.$$('#app [data-cc]')).length===0);
await p.click('[data-purse="p1"]');await p.waitForTimeout(100);
ok(W+" tapping the purse opens the window with amount, unit, Add and Remove",await winOpen()&&(await p.$$('#modal #cash_p1')).length===1&&(await p.$$('#modal #cu_p1')).length===1&&(await p.$$('#modal [data-cc]')).length===2);
await p.click('#pmc');await p.waitForTimeout(80);
ok(W+" Close shuts the window",!(await winOpen()));
ok(W+" no conversion text on the card",!/1 mina = 100/.test(await p.textContent('#app .card')));
await p.click('#app [data-rule="purse"]');await p.waitForTimeout(150);
const pop=await p.innerHTML('#modal');
ok(W+" info popup: conversions with coin icons",/1 <svg[\s\S]*?<\/svg> mina = 100 <svg[\s\S]*?<\/svg> drachmas/.test(pop)&&/1 <svg[\s\S]*?<\/svg> talent = 100 <svg[\s\S]*?<\/svg> minas/.test(pop)&&(pop.match(/<svg/g)||[]).length===4,pop.slice(0,400));
ok(W+" popup coin colours gold/silver/copper",pop.includes('#c9962b')&&pop.includes('#9aa4b2')&&pop.includes('#a85a2a'));
await p.click('#mc');await p.waitForTimeout(100);
await add(5,1,1);ok(W+" +5 dr",await cash()===5,await cash());
await add(2,100,1);ok(W+" +2 minas",await cash()===205,await cash());
await add(1,10000,1);ok(W+" +1 talent",await cash()===10205,await cash());
ok(W+" display 1 talent · 2 minas · 5 drachmas with 3 coins",await lab()==="1 talent · 2 minas · 5 drachmas"&&(await p.$$('#app .pc svg.coin')).length===3&&/10,205 drachmas in total/.test(await p.textContent('#app')),await lab());
ok(W+" order gold, silver, copper",await p.evaluate(()=>[...document.querySelectorAll('#app .pc svg.coin')].map(x=>x.getAttribute('aria-label')).join())==="Talent,Mina,Drachma");
// cannot go below zero
await add(1,10000,-1);ok(W+" -1 talent ok",await cash()===205,await cash());
await add(3,100,-1);ok(W+" refuse -3 minas (only 205)",await cash()===205,await cash());
ok(W+" error shown in the window, which stays open",/Not enough money/.test(await p.textContent('#pmerr'))&&await winOpen());
// invalid inputs
await open();await p.fill('#cash_p1','0');await p.click('[data-cc="p1|1"]');await p.waitForTimeout(150);ok(W+" 0 refused",await cash()===205);
await p.fill('#cash_p1','-4');await p.click('[data-cc="p1|1"]');await p.waitForTimeout(150);ok(W+" negative refused",await cash()===205);
await p.fill('#cash_p1','2.5');await p.click('[data-cc="p1|1"]');await p.waitForTimeout(150);ok(W+" decimal refused",await cash()===205);
await p.click('[data-cc="p1|1"]');await p.waitForTimeout(150);ok(W+" empty refused",await cash()===205);
// huge amount
await open();await p.fill('#cash_p1','999999999');await p.selectOption('#cu_p1','10000');await p.click('[data-cc="p1|1"]');await p.waitForTimeout(200);
ok(W+" cap respected",(await cash())<=1e12,await cash());
await p.evaluate(()=>{S.ch.p1.cash=205});
// Undo
await closeW();await p.evaluate(()=>{S.tab="inv";draw()});await p.waitForTimeout(100);
await add(10,1,-1);ok(W+" -10 dr",await cash()===195,await cash());
await p.click('#un');await p.waitForTimeout(300);ok(W+" undo restores",await cash()===205,await cash());
// log
ok(W+" logged",await p.evaluate(()=>S.log.some(e=>String(e.t||e).includes("Purse"))||JSON.stringify(S.log).includes("Purse")));
// weight / space not affected
const u0=await p.evaluate(()=>used(S.ch.p1));await p.evaluate(()=>{S.ch.p1.cash=99999});
ok(W+" no inventory weight",await p.evaluate(()=>used(S.ch.p1))===u0);
// legacy sheet without cash is normalised
const lg=await p.evaluate(()=>{const c={name:"Old",hp:10,max:10};norm(c);return c.cash});ok(W+" legacy -> 0",lg===0,lg);
const bad=await p.evaluate(()=>{const o=[ -5,"abc",NaN,3.9,1e15,null].map(v=>{const c={name:"x",cash:v};norm(c);return c.cash});return o});
ok(W+" norm clamps",JSON.stringify(bad)==="[0,0,0,3,1000000000000,0]",bad);
// GM live view
await p.evaluate(async()=>{S.role="mj";S.me="p1";S.spy="p1";S.ch.p1.cash=500;S.tab="inv";draw()});await p.waitForTimeout(150);
ok(W+" GM sees purse",await lab()==="5 minas"&&(await p.$$('#app .pc svg.coin')).length===1);
await add(2,100,-1);
ok(W+" GM removes 2 minas",await cash()===300,await cash());
const ov=await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);ok(W+" no overflow",!ov);
if(W===390)await p.screenshot({path:'purse_390.png'});
await p.close()}
console.log(fails?"FAILS "+fails:"ALL OK");await b.close()})();
