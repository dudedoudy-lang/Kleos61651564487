// Quests against the real Worker (fake database): the players' snapshot never carries the GM's master list or any hidden item.
const {chromium}=require('playwright');
let pass=0,fail=0;const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c?'':' '+JSON.stringify(x)));c?pass++:fail++};
(async()=>{
const srv=await import(require('./paths.js').url('e2e_server.mjs'));await srv.start();const B='http://localhost:8787';
delete srv.env.TABLE_CODE;srv.db.clear();
const b=await chromium.launch();let errs=0;
const ctx=await b.newContext({viewport:{width:390,height:844}});const A=await ctx.newPage();A.on('pageerror',e=>{errs++;console.log('PAGEERROR',e.message)});
await A.goto(B+'/');await A.waitForTimeout(700);
await A.fill('#gu','tom');await A.fill('#g1','gmpassword1');await A.fill('#g2','gmpassword1');await A.click('#ggo');await A.waitForTimeout(500);
await A.fill('#lu','tom');await A.fill('#lp','gmpassword1');await A.click('#lgo');await A.waitForTimeout(900);
ok(await A.evaluate(()=>S.role==='mj'&&!S.dead),'GM logged in');
await A.evaluate(async()=>{ACC.u.x={id:'p1',h:'hx',must:0,off:0};await saveAcc();S.ch.p1=norm(newChar("Alexios"));await save();S.tab="quests";draw()});await A.waitForTimeout(500);
const click=(P,sel)=>P.evaluate(s=>{const e=document.querySelector(s);if(!e)throw new Error("no "+s);e.click()},sel);
const fillQ=async(P,sel,v)=>{await P.evaluate(([s,v])=>{const e=document.querySelector(s);if(!e)throw new Error("no "+s);e.value=v;e.dispatchEvent(new Event("change",{bubbles:true}))},[sel,v]);await P.waitForTimeout(250)};
const QS=(P,id)=>P.evaluate(i=>{uiGet('sub').qst=i;uiSet('sub');draw()},id);
const open=P=>P.evaluate(()=>document.querySelectorAll('#app details').forEach(d=>d.open=true));
// GM: a visible quest and a hidden one
await click(A,'[data-qx="m|addq|main"]');await A.waitForTimeout(500);
let km=srv.db.get('kqm').value;const q1=km.q[0].id;await open(A);
await fillQ(A,`[data-qf="m|n|${q1}"]`,"Open quest");
await QS(A,'side');await A.waitForTimeout(250);await click(A,'[data-qx="m|addq|side"]');await A.waitForTimeout(500);await open(A);
km=srv.db.get('kqm').value;const q2=km.q[1].id;
await fillQ(A,`[data-qf="m|n|${q2}"]`,"SECRET quest");
await click(A,`[data-qx="m|hid|${q2}"]`);await A.waitForTimeout(500);await open(A);
await QS(A,'main');await A.waitForTimeout(250);await click(A,`[data-qx="m|adds|${q1}"]`);await A.waitForTimeout(400);await open(A);
km=srv.db.get('kqm').value;const s1=km.q[0].o[0].id;
await fillQ(A,`[data-qf="m|n|${q1}/${s1}"]`,"SECRET sub-quest");
await click(A,`[data-qx="m|hid|${q1}/${s1}"]`);await A.waitForTimeout(500);
ok(srv.db.get('kqm').value.q.length===2&&JSON.stringify(srv.db.get('kqm').value).includes('SECRET quest'),'the master list keeps every quest, hidden ones included');
const pub=srv.db.get('kq').value;
ok(pub.q.length===1&&!JSON.stringify(pub).includes('SECRET'),'the published list has the visible quest only',pub);
// the polled snapshot: carries kq, never kqm
const snap=await fetch(B+'/api/snapshot').then(r=>r.text());
const sj=JSON.parse(snap);
ok(!snap.includes('SECRET')&&!/"kqm"/.test(snap),'/api/snapshot never carries the master list or any hidden text');
ok(JSON.stringify(sj).includes('Open quest'),'…but carries the visible quest');
// a player on another device sees the visible quest through the poll, not the hidden one
await A.evaluate(async()=>{ACC.u.bob={id:"p1",h:await hashPw("bob","bobpassword1"),must:0,off:0};delete ACC.u.x;await saveAcc()});
const ctx2=await b.newContext({viewport:{width:390,height:844}});const Q=await ctx2.newPage();Q.on('pageerror',e=>{errs++;console.log('PAGEERROR',e.message)});
await Q.goto(B+'/');await Q.waitForTimeout(800);
await Q.fill('#lu','bob');await Q.fill('#lp','bobpassword1');await Q.click('#lgo');await Q.waitForTimeout(1000);
ok(await Q.evaluate(()=>S.role==='player'&&S.me==='p1'),'a player logs in on another device');
await Q.evaluate(()=>{uiGet('sub').sh='qs';uiSet('sub');S.tab='sheet';draw()});await Q.waitForTimeout(400);
const openQ=()=>Q.evaluate(()=>document.querySelectorAll('#app details').forEach(d=>d.open=true));
await openQ();
let t=await Q.innerText('#app');
ok(/Open quest/i.test(t)&&!/SECRET/.test(t),'the player sees the visible quest only',t.slice(0,200));
// reveal the hidden quest: the player gets it with the next poll
await QS(A,'side');await A.waitForTimeout(250);await open(A);await click(A,`[data-qx="m|hid|${q2}"]`);await A.waitForTimeout(600);
await Q.waitForTimeout(6000);
await openQ();
t=await Q.innerText('#app');
ok(/SECRET quest/i.test(t),'a revealed quest reaches the player by the poll',t.slice(0,200));
// the player adds a private note and a personal quest, saved with their own sheet
await open(Q);
await fillQ(Q,`[data-qn="${q1}"]`,"my private note");
await click(Q,'[data-qx="p|addq|"]');await Q.waitForTimeout(700);
const sheet=JSON.stringify(srv.db.get('kch/p1').value);
ok(sheet.includes('my private note')&&srv.db.get('kch/p1').value.pq.length===1,"the player's note and personal quest are saved with their sheet");
ok(!JSON.stringify(srv.db.get('kq').value).includes('my private note'),'…and never go into the published quests');
const snap2=await fetch(B+'/api/snapshot').then(r=>r.text());
ok(!/"kqm"/.test(snap2),'later snapshots still never carry the master list');
// the GM page opened later reads the master list on request
const G2=await ctx.newPage();G2.on('pageerror',e=>{errs++;console.log('PAGEERROR',e.message)});
await G2.goto(B+'/');await G2.waitForTimeout(800);
if(await G2.$('#lu')){await G2.fill('#lu','tom');await G2.fill('#lp','gmpassword1');await G2.click('#lgo');await G2.waitForTimeout(900)}
await G2.evaluate(()=>{S.tab='quests';draw()});await G2.waitForTimeout(900);
await QS(G2,'main');await G2.waitForTimeout(300);t=await G2.innerText('#app');await QS(G2,'side');await G2.waitForTimeout(300);t+=' '+await G2.innerText('#app');
ok(/Open quest/i.test(t)&&/SECRET quest/i.test(t),'a GM on a fresh page sees every quest, hidden or not (Main and Side)',t.slice(0,200));
// backup round trip: export, wipe the quests on the server, import "Everything"
const bkf=await G2.evaluate(async()=>{const f=await bkBuild();return f.txt});
const bko=JSON.parse(bkf);
ok(bko.data.kqm&&bko.data.kqm.q.length===2&&bko.data.kq&&bko.data.kq.q.length===2,'the exported backup holds the master list and the published list',[bko.data.kqm&&bko.data.kqm.q.length,bko.data.kq&&bko.data.kq.q.length]);
srv.db.delete('kq');srv.db.delete('kqm');
await G2.evaluate(async txt=>{const o=bkParse(txt);await bkApply(o,"all")},bkf);await G2.waitForTimeout(1200);
ok(srv.db.has('kqm')&&srv.db.get('kqm').value.q.length===2&&srv.db.has('kq')&&srv.db.get('kq').value.q.length===2,'importing "Everything" brings the quests back (master and published)');
await G2.evaluate(()=>{uiGet('sub').qst='main';uiSet('sub');S.tab='quests';draw()});await G2.waitForTimeout(900);
t=await G2.innerText('#app');await QS(G2,'side');await G2.waitForTimeout(300);t+=' '+await G2.innerText('#app');
ok(/Open quest/i.test(t)&&/SECRET quest/i.test(t),'…and the GM sees them again right away',t.slice(0,160));
ok(errs===0,'no page errors');
console.log(`\nPASS ${pass} FAIL ${fail}`);await b.close();srv.stop();process.exit(fail?1:0)})();
