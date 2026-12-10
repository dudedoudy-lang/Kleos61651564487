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
const T=W+" ";
await p.evaluate(async()=>{const c=S.ch.p1;c.led=Array.from({length:40},(_,i)=>({n:"e"+i,k:"x",x:1,l:"Purchase number "+i,a:{},t:"10:00"}));c.hist=Array.from({length:60},(_,i)=>"−1 · history line "+i);S.cfg.spend=1;S.user="x";S.me="p1";S.role="player";S.spy=null;S.tab="shards";draw()});await p.waitForTimeout(200);
const m=await p.evaluate(()=>{const a=document.getElementById("scl"),h=document.getElementById("sch");const f=e=>({n:e.children.length,sh:e.scrollHeight,ch:e.clientHeight,oy:getComputedStyle(e).overflowY});return{led:f(a),hist:h?f(h):null,histLines:h.innerHTML.split("<br>").length}});
ok(T+"recent purchases: all 40 entries in a scrollable box",m.led.n===40&&m.led.oy==="auto"&&m.led.sh>m.led.ch&&m.led.ch<=262,m.led);
ok(T+"history: all 60 lines in a scrollable box",m.histLines===60&&m.hist.oy==="auto"&&m.hist.sh>m.hist.ch&&m.hist.ch<=262,m.hist);
const sc=await p.evaluate(()=>{const a=document.getElementById("sch");a.scrollTop=120;const y=a.scrollTop;a.scrollTop=1e6;return{y,end:a.scrollTop+a.clientHeight>=a.scrollHeight-1}});
ok(T+"history scrolls to the bottom",sc.y>0&&sc.end,sc);
const sc2=await p.evaluate(()=>{const a=document.getElementById("scl");a.scrollTop=1e6;return a.scrollTop>0&&a.scrollTop+a.clientHeight>=a.scrollHeight-1});
ok(T+"purchases scroll to the bottom",sc2);
ok(T+"last history line reachable",await p.evaluate(()=>document.getElementById("sch").innerText.includes("history line 59")));
const ov=await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);ok(T+"no overflow",!ov);
// short lists do not leave an empty box
await p.evaluate(()=>{S.ch.p1.led=[];S.ch.p1.hist=[];draw()});await p.waitForTimeout(100);
ok(T+"empty lists show a dash / empty note",/No purchases to undo/.test(await p.innerText('#app'))&&await p.evaluate(()=>document.getElementById("sch").innerText.trim()==="—"));
await p.close()}
console.log(fails?"FAILS "+fails:"ALL OK");await b.close()})();
