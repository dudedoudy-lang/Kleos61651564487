const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();let fails=0;
const ok=(n,c,x)=>{console.log((c?"PASS ":"FAIL ")+n+(c?"":" "+JSON.stringify(x)));if(!c)fails++};
for(const W of [320,390,1000]){
const p=await b.newPage({viewport:{width:W,height:900}});await p.addInitScript(()=>{try{const o=JSON.parse(localStorage.getItem("kleos_ui_fd")||"{}");for(let k=0;k<8;k++){o["pwf_"+k]=1;o["pwe_"+k]=1}localStorage.setItem("kleos_ui_fd",JSON.stringify(o))}catch(e){}});
await p.addInitScript(()=>{const m={};window.storage={get:async k=>m[k]?{value:m[k]}:Promise.reject(new Error('none')),set:async(k,v)=>{m[k]=v}}});
p.on('pageerror',e=>{fails++;console.log('PAGEERR',e.message)});
await p.goto(require('./paths.js').HTML_URL);await p.waitForTimeout(300);
await p.fill('#gu','tom');await p.fill('#g1','gmpassword1');await p.fill('#g2','gmpassword1');await p.click('#ggo');await p.waitForTimeout(250);
await p.evaluate(async()=>{ACC.u.x={id:'p1',h:'x',must:0,off:0};await saveAcc()});
const T=W+" ";
const setup=(max,cur,u)=>p.evaluate(async([max,cur,u])=>{const c=S.ch.p1;c.max=max;c.hp=Math.min(c.hp,max);c.pool.lvl=3;c.pool.cur=cur;c.fr=[{n:"Spark",s:2,u,o:"recognition",lv:["One","Two","",""],e:1}];c.fs=2;S.user="x";S.me="p1";S.role="player";S.spy=null;S.tab="powers";S.log=[];await save();draw()},[max,cur,u]);
const st=()=>p.evaluate(()=>({max:S.ch.p1.max,cur:S.ch.p1.pool.cur,log:S.log.length}));
// max Endurance 1: forcing is impossible
await setup(1,0,2);await p.waitForTimeout(150);
ok(T+"max 1: button disabled and says it cannot force",await p.$eval('[data-fa="0"]',e=>e.disabled&&/Can't force/.test(e.textContent)));
ok(T+"max 1: explanation shown",/Not enough max Endurance left to force it/.test(await p.innerText('#app')));
await p.evaluate(()=>{document.querySelector('[data-fa="0"]').disabled=false});await p.click('[data-fa="0"]');await p.waitForTimeout(200);
let r=await st();ok(T+"max 1: handler refuses even if the button is forced",r.max===1&&r.cur===0&&r.log===0,r);
ok(T+"max 1: refusal message shown",/never drop below 1/.test(await p.innerText('#toast'))||/never drop below 1/.test(await p.innerText('body')));
for(let i=0;i<5;i++){await p.evaluate(()=>{const b=document.querySelector('[data-fa="0"]');b.disabled=false;b.click()});await p.waitForTimeout(80)}
r=await st();ok(T+"max 1: spamming does nothing",r.max===1&&r.cur===0&&r.log===0,r);
// max 3, pool 1, stage 2 -> one allowed force (max 3 -> 2)
await setup(3,1,2);await p.waitForTimeout(150);
ok(T+"max 3: Force is offered",await p.$eval('[data-fa="0"]',e=>!e.disabled&&/Force −2/.test(e.textContent)));
await p.click('[data-fa="0"]');await p.waitForTimeout(150);await p.click('#cy');await p.waitForTimeout(300);
r=await st();ok(T+"forced once: max 3 -> 2, pool emptied",r.max===2&&r.cur===0,r);
ok(T+"then Stage 2 cannot be forced again (would drop max to 0)",await p.$eval('[data-fa="0"]',e=>e.disabled&&/Can't force/.test(e.textContent)));
await p.evaluate(()=>{S.ch.p1.fr[0].u=1;draw()});await p.waitForTimeout(100);
await p.click('[data-fa="0"]');await p.waitForTimeout(150);await p.click('#cy');await p.waitForTimeout(300);
r=await st();ok(T+"Stage 1 forced: max 2 -> 1",r.max===1&&r.cur===0,r);
ok(T+"and now nothing can be forced",await p.$eval('[data-fa="0"]',e=>e.disabled));
// normal activation untouched
await setup(1,3,2);await p.waitForTimeout(150);
await p.click('[data-fa="0"]');await p.waitForTimeout(250);
r=await st();ok(T+"normal activation (pool 3, cost 2) still works at max 1",r.cur===1&&r.max===1,r);
const ov=await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);ok(T+"no overflow",!ov);
await p.close()}
console.log(fails?"FAILS "+fails:"ALL OK");await b.close()})();
