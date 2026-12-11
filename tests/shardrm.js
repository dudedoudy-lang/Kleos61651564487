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
await p.evaluate(async()=>{S.user="x";S.role="mj";S.me="p1";S.spy=null;const c=S.ch.p1;c.tot=0;c.spent=0;c.hist=[];S.tab="table";draw()});await p.waitForTimeout(150);
const st=()=>p.evaluate(()=>({tot:S.ch.p1.tot,spent:S.ch.p1.spent,bal:bal(S.ch.p1)}));
const winOpen=()=>p.evaluate(()=>getComputedStyle(document.querySelector("#modal")).display==="flex");
const openW=async()=>{if(!(await winOpen()))await p.click('[data-sh]');await p.waitForTimeout(80)};
const pick=async(list)=>{await openW();await p.click('[data-shnone]');for(const i of list)await p.click(`[data-shp="${i}"]`)};
const go=async(v,sg,who=['p1'])=>{await pick(who);await p.fill('#sh_amt',String(v));await p.click(`[data-shg="${sg}"]`);await p.waitForTimeout(250)};
const ids=await p.evaluate(()=>Object.keys(S.ch));
ok(W+" the spending card has the shard icon, the Shards page is gone",(await p.$$('#app [data-sh]')).length===1&&!(await p.$('#nav [data-t="shards"]')));
await openW();
ok(W+" the window lists every player once, with + Give and − Remove",(await p.$$('#modal [data-shp]')).length===ids.length&&(await p.$$('#modal [data-shg="1"]')).length===1&&(await p.$$('#modal [data-shg="-1"]')).length===1,ids);
await p.click('#shc');await p.waitForTimeout(80);
await go(10,1);let r=await st();ok(W+" award 10",r.tot===10&&r.bal===10,r);
await go(4,-1);r=await st();ok(W+" remove 4 → balance 6",r.tot===6&&r.bal===6,r);
await go(7,-1);r=await st();ok(W+" remove 7 refused (only 6)",r.tot===6,r);
ok(W+" refusal message in the window, which stays open",/only 6 unspent Shards/.test(await p.textContent('#sh_err'))&&await winOpen());
for(const bad of ["0","-3","2.5",""]){await pick(['p1']);await p.fill('#sh_amt',bad);await p.click('[data-shg="-1"]');await p.waitForTimeout(120);r=await st();ok(W+" remove '"+bad+"' refused",r.tot===6,r);
 await p.fill('#sh_amt',bad);await p.click('[data-shg="1"]');await p.waitForTimeout(120);r=await st();ok(W+" award '"+bad+"' refused",r.tot===6,r)}
await pick([]);await p.fill('#sh_amt','1');await p.click('[data-shg="1"]');await p.waitForTimeout(120);r=await st();
ok(W+" nobody chosen → refused with a message",r.tot===6&&/at least one player/i.test(await p.textContent('#sh_err')),r);
await p.click('#shc');await p.waitForTimeout(80);
// spent shards cannot be removed
await p.evaluate(()=>{S.ch.p1.tot=10;S.ch.p1.spent=5;draw()});await p.waitForTimeout(120);
await go(6,-1);r=await st();ok(W+" cannot remove spent Shards (6 > 5)",r.tot===10&&r.spent===5,r);
await go(5,-1);r=await st();ok(W+" remove all 5 unspent → balance 0, spent untouched",r.tot===5&&r.spent===5&&r.bal===0,r);
await go(1,-1);r=await st();ok(W+" balance never below zero",r.bal===0,r);
// undo
await p.evaluate(()=>{S.ch.p1.tot=10;S.ch.p1.spent=5;draw()});await p.waitForTimeout(120);
await go(3,-1);r=await st();ok(W+" remove 3",r.bal===2,r);
await p.click('#un');await p.waitForTimeout(300);r=await st();ok(W+" undo restores",r.tot===10&&r.bal===5,r);
// several players at once
await p.evaluate(async()=>{if(!S.ch.p2){S.ch.p2=norm(newChar("Brienne"))}S.ch.p1.tot=10;S.ch.p1.spent=5;S.ch.p2.tot=4;S.ch.p2.spent=0;S.ch.p1.hist=[];S.ch.p2.hist=[];draw()});await p.waitForTimeout(120);
const two=()=>p.evaluate(()=>[S.ch.p1.tot,S.ch.p2.tot]);
await openW();await p.click('[data-shall]');await p.fill('#sh_amt','3');await p.click('[data-shg="1"]');await p.waitForTimeout(250);
ok(W+" All + Give 3: both players receive it",JSON.stringify(await two())==="[13,7]",await two());
ok(W+" one log line names the players",await p.evaluate(()=>new RegExp('\\+3 Shards to .*'+S.ch.p1.name+'.*'+S.ch.p2.name+'|\\+3 Shards to .*'+S.ch.p2.name+'.*'+S.ch.p1.name).test(String(S.log[0]&&(S.log[0].t||S.log[0])))));
await p.click('#un');await p.waitForTimeout(300);
ok(W+" one Undo restores both players",JSON.stringify(await two())==="[10,4]",await two());
await openW();await p.click('[data-shall]');await p.fill('#sh_amt','6');await p.click('[data-shg="-1"]');await p.waitForTimeout(250);
ok(W+" removing 6 from both is refused as a whole when one lacks it (Brienne has 4)",JSON.stringify(await two())==="[10,4]"&&/Nothing was removed/.test(await p.textContent('#sh_err')),await two());
await p.click('#shc');await p.waitForTimeout(80);
await p.evaluate(()=>{S.ch.p1.tot=10;S.ch.p1.spent=5;draw()});await p.waitForTimeout(100);
// history + log
await go(2,-1);
const h=await p.evaluate(()=>({hist:S.ch.p1.hist[0],log:String(S.log[0]&&(S.log[0].t||S.log[0]))}));
ok(W+" history + log entries",/−2 removed by the GM/.test(h.hist)&&/−2 Shards from /.test(h.log),h);
const ov=await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);ok(W+" no overflow",!ov);
if(W===390)await p.screenshot({path:'shardrm_390.png'});
await p.close()}
console.log(fails?"FAILS "+fails:"ALL OK");await b.close()})();
