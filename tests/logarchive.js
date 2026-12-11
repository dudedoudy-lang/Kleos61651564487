// Automatic log archive: the GM page moves the oldest entries into an "Automatic archive" session.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();let fails=0,pass=0;
const ok=(n,c,x)=>{console.log((c?"PASS ":"FAIL ")+n+(c?"":" "+JSON.stringify(x)));c?pass++:fails++};
const sl=ms=>new Promise(r=>setTimeout(r,ms));
const ctx=await b.newContext({viewport:{width:390,height:900}});const p=await ctx.newPage();
await p.addInitScript(()=>{const m={};window.__gets={};window.storage={get:async k=>{window.__gets[k]=(window.__gets[k]||0)+1;return m[k]?{value:m[k]}:Promise.reject(new Error('none'))},set:async(k,v)=>{m[k]=v},_m:m}});
let perr=0;p.on('pageerror',e=>{perr++;console.log('PAGEERR',e.message)});
await p.goto(require('./paths.js').HTML_URL);await sl(300);
await p.fill('#gu','tom');await p.fill('#g1','gmpassword1');await p.fill('#g2','gmpassword1');await p.click('#ggo');await sl(250);
const gm=()=>p.evaluate(()=>{S.role="mj";S.me="mj";S.user="tom";S.spy=null;S.ed=null;S.tab="log"});
await gm();
const mk=(n,base)=>`Array.from({length:${n}},(_,i)=>[${base}+(${n}-i)*1000,"GM","e"+(${n}-i)])`; // newest first: e<n> … e1
const arc=()=>p.evaluate(()=>JSON.parse(window.storage._m.klogarc||"null"));
const kl=()=>p.evaluate(()=>JSON.parse(window.storage._m.klog||"null"));
// A. constants
ok("limits are 250 / 300 / 400",await p.evaluate(()=>LOGMAX===250&&LOGTRIM===300&&LOGHARD===400));
// B. at the limit nothing moves
await p.evaluate(`(async()=>{S.log=${mk(299,1e12)};await save("x")})()`);
ok("300 entries: nothing is archived, log keeps all 300",await p.evaluate(()=>S.log.length===300&&window.storage._m.klogarc===undefined));
// C. past the limit: the oldest go to the archive
await p.evaluate(`(async()=>{S.log=${mk(300,1e12)};await save("trigger")})()`);
let a=await arc(),k=await kl();
ok("301 entries: live log cut back to 250 and saved",await p.evaluate(()=>S.log.length===250)&&k.length===250&&k[0][2]==="trigger"&&k[1][2]==="e300"&&k[249][2]==="e52",[k.length,k[0],k[249]]);
ok("archive has one automatic session with the 51 oldest entries, newest first",a.length===1&&a[0].auto===1&&a[0].n==="Automatic archive"&&a[0].e.length===51&&a[0].e[0][2]==="e51"&&a[0].e[50][2]==="e1",a.map(s=>[s.n,s.e&&s.e.length]));
ok("session dates cover the entries",a[0].t0===1e12+1000&&a[0].t1>=a[0].t0,[a[0].t0,a[0].t1]);
const id1=a[0].id;
// D. second batch joins the same session, in order, without duplicates
await p.evaluate(`(async()=>{S.log=${mk(60,2e12)}.concat(S.log);await save("again")})()`);
a=await arc();k=await kl();
const ts=a[0].e.map(x=>x[0]);
ok("second overflow joins the same automatic session",a.length===1&&a[0].id===id1&&a[0].e.length===51+61,[a.length,a[0].e.length]);
ok("the archived entries stay newest first",ts.every((t,i)=>i===0||ts[i-1]>=t));
ok("no duplicate in the archive",new Set(a[0].e.map(x=>JSON.stringify(x))).size===a[0].e.length);
ok("live log is again 250 long",k.length===250&&k[0][2]==="again");
// E. entries already archived are not archived twice (a failed log write left them in both places)
await p.evaluate(`(async()=>{const before=JSON.parse(window.storage._m.klogarc)[0].e;S.log=${mk(40,3e12)}.concat(S.log).slice(0,250);S.log=S.log.concat(before.slice(0,10),${mk(60,0)});await save("dup")})()`);
a=await arc();
ok("overlap with the archive is skipped",new Set(a[0].e.map(x=>JSON.stringify(x))).size===a[0].e.length,a[0].e.length);
// F. after a manual new session a new automatic session starts
await p.evaluate(async()=>{await newSession("Night 1")});await sl(200);
a=await arc();
ok("manual session is at the head, the automatic one below",a.length===2&&a[0].n==="Night 1"&&!a[0].auto&&a[1].auto===1,a.map(s=>s.n));
await p.evaluate(`(async()=>{S.log=${mk(300,4e12)};await save("n2")})()`);
a=await arc();
ok("next overflow makes a NEW automatic session at the head",a.length===3&&a[0].auto===1&&a[1].n==="Night 1"&&a[2].auto===1&&a[0].id!==a[2].id,a.map(s=>[s.n,s.auto,s.e.length]));
// G. a player never touches the archive and only caps at 400
const arcBefore=await p.evaluate(()=>window.storage._m.klogarc);
await p.evaluate(`(async()=>{ACC.u.x={id:'p1',h:'hx',must:0,off:0};await saveAcc();S.role="player";S.me="p1";S.user="x";S.log=${mk(450,5e12)};await save("pl")})()`);
ok("player: log capped at 400, archive untouched",await p.evaluate(()=>S.log.length===400)&&await p.evaluate(b=>window.storage._m.klogarc===b,arcBefore));
await gm();
// H. idle GM page trims what other devices added
await p.evaluate(`S.log=${mk(320,6e12)};S.tab="log";window.__t=0;logIdle()`);await sl(600);
ok("idle GM page cuts a long log back to 250 and saves it",await p.evaluate(()=>S.log.length===250)&&(await kl()).length===250);
a=await arc();
ok("…the 70 oldest went to the automatic session",a[0].auto===1&&a[0].e.length>=70,a[0].e.length);
// I. Log tab shows it
await p.evaluate(()=>{S.tab="log";draw()});await sl(300);
const txt=await p.innerText('#app');
ok("Log tab lists the Automatic archive session",/Automatic archive/i.test(txt));
ok("Log tab explains the automatic archive",/Beyond 300 entries/.test(txt)&&/stays at 250/.test(txt),txt.slice(0,400));
// J. archive full: nothing is lost to the archive, no retry storm, one message
await p.evaluate(()=>{window.storage._m.klogarc=JSON.stringify([{id:"big",t0:1,t1:2,n:"big",e:Array.from({length:3000},(_,i)=>[i,"x","y".repeat(300)])}]);S.arc=undefined;window.__gets.klogarc=0;arcAutoWait=0;arcFullWarned=0});
await p.evaluate(`(async()=>{S.log=${mk(305,7e12)};await save("full1")})()`);
ok("archive too big: log is not cut below the hard cap, a message is shown",await p.evaluate(()=>S.log.length===306)&&/archive is full/i.test(await p.innerText('#toast')));
const reads=await p.evaluate(()=>window.__gets.klogarc);
await p.evaluate(`(async()=>{await save("full2")})()`);
ok("…and the next save does not hit the archive again (wait period)",(await p.evaluate(()=>window.__gets.klogarc))===reads,[reads]);
// (an unreadable archive is checked in logarchive_api.js: window.storage cannot tell a failed read from a missing key)
ok("no page error",perr===0);
console.log(`\nPASS ${pass} FAIL ${fails}`);await b.close();process.exit(fails?1:0)})();
