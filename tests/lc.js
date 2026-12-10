const {chromium}=require('playwright');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{const b=await chromium.launch();let errs=0;
for(const W of [320,390,1000]){
const ctx=await b.newContext({viewport:{width:W,height:844},deviceScaleFactor:W<500?2:1});const p=await ctx.newPage();await p.addInitScript(()=>{try{const o=JSON.parse(localStorage.getItem("kleos_ui_fd")||"{}");for(let k=0;k<8;k++){o["pwf_"+k]=1;o["pwe_"+k]=1}localStorage.setItem("kleos_ui_fd",JSON.stringify(o))}catch(e){}});
await p.addInitScript(()=>{const m={};window.storage={get:async k=>m[k]?{value:m[k]}:Promise.reject(new Error('none')),set:async(k,v)=>{m[k]=v}}});
p.on('pageerror',e=>{errs++;console.log('PAGEERR',W,e.message)});
await p.goto(require('./paths.js').HTML_URL);await p.waitForTimeout(300);
await p.fill('#gu','tom');await p.fill('#g1','gmpassword1');await p.fill('#g2','gmpassword1');await p.click('#ggo');await p.waitForTimeout(250);
await p.evaluate(async()=>{ACC.u.x={id:'p1',h:'x',must:0,off:0};await saveAcc()});
await p.evaluate(async()=>{S.user="tom";S.role="mj";S.me="mj";S.tab="log";S.ch.p1.name="Alexios";S.ch.p2.name="Brienne";
 const h=Date.now();S.log=[[h,"GM","Endurance −3 → Wound 1 (Hindered), back up to 6"],[h-60000,"Alexios","Strength now 1 →2 · 1 S"],[h-3600000,"GM","long rest → table"],[h-86400000,"Brienne","created “Blessing of Athena” → Brienne"],"12:05 · GM · account created: bob → Bob"];await save();draw()});await p.waitForTimeout(250);
const t=await p.innerText('#app');
if(W===390){
 ok(/CURRENT SESSION/i.test(t)&&/New session log/.test(t),'Log shows current session + button');
 ok(await p.evaluate(()=>document.querySelectorAll('.lg').length===5&&document.querySelectorAll('.ld').length>=2),'5 entries rendered as rows, day separators present');
 ok(await p.evaluate(()=>document.querySelector('.lg.k-hp')&&document.querySelector('.lg.k-rest')&&document.querySelector('.lg.k-gain')&&document.querySelector('.lg.k-adm')?true:false),'entries are colour-coded by type');
 ok(await p.evaluate(()=>/12:05/.test(document.querySelector('.lgc').innerText)&&/account created/.test(document.querySelector('.lgc').innerText)),'old text-format entries still readable');
 ok(/No archived sessions yet|Previous sessions/.test(t),'archive section present');
 await p.screenshot({path:'lc_log_390.png',fullPage:true});
}
ok(!(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)),'no overflow on Log at '+W);
// new session
await p.fill('#sln','Session 1 — The Oracle');await p.click('#slnew');await p.waitForTimeout(150);
ok(/Archive the current log \(5 entries\)/.test(await p.innerText('#modal')),'confirmation names the entry count');
await p.click('#cy');await p.waitForTimeout(400);
const st=await p.evaluate(()=>({n:S.log.length,first:S.log[0]&&S.log[0][2],arc:S.arc&&S.arc.length,e:S.arc&&S.arc[0].e.length,name:S.arc&&S.arc[0].n}));
ok(st.n===1&&/new session log started/.test(st.first)&&st.arc===1&&st.e===5&&/Oracle/.test(st.name),'log archived (5 entries) and a fresh log started: '+JSON.stringify(st));
ok(await p.evaluate(()=>/started: “Session 1/.test(S.log[0][2])||/new session log started/.test(S.log[0][2])),'fresh log begins with the "new session" entry');
await p.click('details[data-lg="arc"]>summary');await p.waitForTimeout(150);
const lab=await p.evaluate(()=>document.querySelector('details.cri[data-lg] summary').innerText);
ok(/Oracle/.test(lab)&&/5 entries/.test(lab),'archive lists the session by date and name: '+lab.replace(/\n/g,' | '));
await p.click('details.cri[data-lg]>summary');await p.waitForTimeout(150);
ok(await p.evaluate(()=>document.querySelectorAll('details.cri[data-lg] .lg').length===5),'archived session opens and shows its 5 entries');
if(W===390)await p.screenshot({path:'lc_arc_390.png',fullPage:true});
// state survives redraw
await p.evaluate(async()=>{await save("x","GM");draw()});await p.waitForTimeout(200);
ok(await p.evaluate(()=>document.querySelector('details[data-lg="arc"]').open&&document.querySelector('details.cri[data-lg]').open),'open/closed state kept after a redraw');
// second archive + delete
await p.evaluate(async()=>{await save("another","GM")});await p.click('#slnew');await p.click('#cy');await p.waitForTimeout(400);
ok(await p.evaluate(()=>S.arc.length===2&&S.arc[0].e.length===3),'second session archived (newest first)');
await p.evaluate(()=>document.querySelectorAll('details.cri[data-lg]').forEach(d=>d.open=true));await p.waitForTimeout(100);await p.click('details.cri[data-lg] [data-lgd]');await p.waitForTimeout(150);await p.click('#cy');await p.waitForTimeout(300);
ok(await p.evaluate(()=>S.arc.length===1),'archived session can be deleted');
// empty log cannot be archived
await p.evaluate(async()=>{S.log=[];await save();draw()});await p.click('#slnew');await p.waitForTimeout(150);
ok(/empty/.test(await p.innerText('#toast')),'archiving an empty log is refused with a message');
await ctx.close()}
console.log('errors',errs);await b.close()})();
