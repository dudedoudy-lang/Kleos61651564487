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
await p.evaluate(async()=>{S.user="x";S.role="mj";S.me="p1";S.spy=null;const c=S.ch.p1;c.tot=0;c.spent=0;c.hist=[];S.tab="shards";draw()});await p.waitForTimeout(150);
const st=()=>p.evaluate(()=>({tot:S.ch.p1.tot,spent:S.ch.p1.spent,bal:bal(S.ch.p1)}));
const go=async(v,sg)=>{await p.fill('#g_p1',String(v));await p.click(`[data-g="p1|${sg}"]`);await p.waitForTimeout(250)};
const ids=await p.evaluate(()=>Object.keys(S.ch));
ok(W+" each player has Award + Remove",(await p.$$('[data-g$="|-1"]')).length===ids.length&&(await p.$$('[data-g$="|1"]')).length===ids.length,ids);
await go(10,1);let r=await st();ok(W+" award 10",r.tot===10&&r.bal===10,r);
await go(4,-1);r=await st();ok(W+" remove 4 → balance 6",r.tot===6&&r.bal===6,r);
await go(7,-1);r=await st();ok(W+" remove 7 refused (only 6)",r.tot===6,r);
ok(W+" refusal message",/only 6 unspent Shards/.test(await p.textContent('body')));
for(const bad of ["0","-3","2.5",""]){await p.fill('#g_p1',bad);await p.click('[data-g="p1|-1"]');await p.waitForTimeout(120);r=await st();ok(W+" remove '"+bad+"' refused",r.tot===6,r);
 await p.fill('#g_p1',bad);await p.click('[data-g="p1|1"]');await p.waitForTimeout(120);r=await st();ok(W+" award '"+bad+"' refused",r.tot===6,r)}
// spent shards cannot be removed
await p.evaluate(()=>{S.ch.p1.tot=10;S.ch.p1.spent=5;draw()});await p.waitForTimeout(120);
await go(6,-1);r=await st();ok(W+" cannot remove spent Shards (6 > 5)",r.tot===10&&r.spent===5,r);
await go(5,-1);r=await st();ok(W+" remove all 5 unspent → balance 0, spent untouched",r.tot===5&&r.spent===5&&r.bal===0,r);
await go(1,-1);r=await st();ok(W+" balance never below zero",r.bal===0,r);
// undo
await p.evaluate(()=>{S.ch.p1.tot=10;S.ch.p1.spent=5;draw()});await p.waitForTimeout(120);
await go(3,-1);r=await st();ok(W+" remove 3",r.bal===2,r);
await p.click('#un');await p.waitForTimeout(300);r=await st();ok(W+" undo restores",r.tot===10&&r.bal===5,r);
// history + log
await go(2,-1);
const h=await p.evaluate(()=>({hist:S.ch.p1.hist[0],log:String(S.log[0]&&(S.log[0].t||S.log[0]))}));
ok(W+" history + log entries",/−2 removed by the GM/.test(h.hist)&&/−2 Shards from /.test(h.log),h);
const ov=await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);ok(W+" no overflow",!ov);
if(W===390)await p.screenshot({path:'shardrm_390.png'});
await p.close()}
console.log(fails?"FAILS "+fails:"ALL OK");await b.close()})();
