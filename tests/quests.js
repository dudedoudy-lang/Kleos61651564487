// Quests tab: GM management, players' read-only view with private notes and own quests, GM view through a player's sheet.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();let fails=0,pass=0;
const ok=(n,c,x)=>{console.log((c?"PASS ":"FAIL ")+n+(c?"":" "+JSON.stringify(x)));c?pass++:fails++};
const sl=ms=>new Promise(r=>setTimeout(r,ms));
for(const W of [320,390,1000]){
const T=W+" ";
const ctx=await b.newContext({viewport:{width:W,height:900}});const p=await ctx.newPage();
await p.addInitScript(()=>{const m={};window.storage={get:async k=>m[k]?{value:m[k]}:Promise.reject(new Error('none')),set:async(k,v)=>{m[k]=v},_m:m}});
let perr=0;p.on('pageerror',e=>{perr++;console.log('PAGEERR',e.message)});
await p.goto(require('./paths.js').HTML_URL);await sl(300);
await p.fill('#gu','tom');await p.fill('#g1','gmpassword1');await p.fill('#g2','gmpassword1');await p.click('#ggo');await sl(250);
await p.evaluate(async()=>{ACC.u.x={id:'p1',h:'hx',must:0,off:0};ACC.u.y={id:'p2',h:'hy',must:0,off:0};await saveAcc();S.ch.p1.name="Alexios";S.ch.p2.name="Brienne";await save()});
const GM=async(tab="quests")=>{await p.evaluate(t=>{S.role="mj";S.me="mj";S.user="tom";S.spy=null;S.ed=null;S.tab=t;draw()},tab);await sl(250)};
const PL=async(me="p1",tab="quests")=>{await p.evaluate(([m,t])=>{S.role="player";S.me=m;S.user=m==="p1"?"x":"y";S.spy=null;S.ed=null;S.tab=t;draw()},[me,tab]);await sl(250)};
const st=k=>p.evaluate(k=>JSON.parse(window.storage._m[k]||"null"),k);
const QS=async id=>{await p.evaluate(i=>{uiGet("sub").qst=i;uiSet("sub");draw()},id);await sl(200)};
const click=sel=>p.evaluate(s=>{const e=document.querySelector(s);if(!e)throw new Error("no "+s);e.click()},sel);
const fillQ=async(sel,v)=>{await p.evaluate(([s,v])=>{const e=document.querySelector(s);if(!e)throw new Error("no "+s);e.value=v;e.dispatchEvent(new Event("change",{bubbles:true}))},[sel,v]);await sl(200)};
const openAll=()=>p.evaluate(()=>document.querySelectorAll('#app details').forEach(d=>d.open=true));
const noScroll=()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
// ===== GM
await GM();
ok(T+"GM nav has a Quests tab",await p.evaluate(()=>[...document.querySelectorAll('nav button')].some(b=>/Quests/.test(b.textContent))));
ok(T+"four default categories, one sub-tab each, then Categories",await p.evaluate(()=>JSON.stringify([...document.querySelectorAll('#app .subt button')].map(b=>b.textContent))==='["Main","Side","Optional","Personal","Categories"]'));
await click('[data-qx="m|addq|main"]');await sl(300);
let km=await st('kqm');
ok(T+"New quest creates it in the category and saves master + published",km&&km.q.length===1&&km.q[0].c==="main"&&km.q[0].n==="New quest"&&(await st('kq')).q.length===1,km);
const qid=km.q[0].id;
await openAll();
await fillQ(`[data-qf="m|n|${qid}"]`,"Recover the Aegis");
await fillQ(`[data-qf="m|d|${qid}"]`,"Find the shield\nbefore the winter.");
await fillQ(`[data-qf="m|r|${qid}"]`,"A blessing of Athena");
km=await st('kqm');
ok(T+"title, description (multi-line) and reward are saved",km.q[0].n==="Recover the Aegis"&&km.q[0].d==="Find the shield\nbefore the winter."&&km.q[0].r==="A blessing of Athena",km.q[0]);
ok(T+"the summary shows the new title without a redraw",await p.evaluate(q=>document.querySelector(`details[data-fold="qq_${q}"]>summary .crn`).textContent==="Recover the Aegis",qid));
await click(`[data-qx="m|adds|${qid}"]`);await sl(250);await openAll();
km=await st('kqm');const sid=km.q[0].o[0].id;
await fillQ(`[data-qf="m|n|${qid}/${sid}"]`,"Cross the marsh");
await click(`[data-qx="m|addo|${qid}/${sid}"]`);await sl(200);await click(`[data-qx="m|addo|${qid}/${sid}"]`);await sl(250);await openAll();
km=await st('kqm');const [o1,o2]=km.q[0].o[0].o.map(o=>o.id);
await fillQ(`[data-qf="m|n|${qid}/${sid}/${o1}"]`,"Find the guide");
await fillQ(`[data-qf="m|n|${qid}/${sid}/${o2}"]`,"Pay the ferryman");
await click(`[data-qx="m|st|${qid}/${sid}/${o1}"]`);await sl(250);await openAll();
km=await st('kqm');
ok(T+"three levels: quest > sub-quest > objectives, status cycles ○ → ✔",km.q[0].o[0].o.length===2&&km.q[0].o[0].o[0].st===1&&km.q[0].o[0].o[1].st===0&&km.q[0].o[0].o[0].n==="Find the guide");
ok(T+"the counters show 1/2 on the sub-quest and 0/1 on the quest",await p.evaluate(([q,s])=>/1\/2/.test(document.querySelector(`details[data-fold="qs_${q}_${s}"]>summary`).textContent)&&/0\/1/.test(document.querySelector(`details[data-fold="qq_${q}"]>summary`).textContent),[qid,sid]));
await click(`[data-qx="m|st|${qid}/${sid}/${o1}"]`);await sl(200);await click(`[data-qx="m|st|${qid}/${sid}/${o1}"]`);await sl(250);
ok(T+"status cycles done → failed → active",(await st('kqm')).q[0].o[0].o[0].st===0);
// assignment
await openAll();
await click(`[data-qx="m|to|${qid}|p1"]`);await sl(250);await openAll();
ok(T+"assign to one player",JSON.stringify((await st('kqm')).q[0].to)==='["p1"]'&&JSON.stringify((await st('kq')).q[0].to)==='["p1"]');
await click(`[data-qx="m|to|${qid}|p2"]`);await sl(250);await openAll();
ok(T+"assign to two players",JSON.stringify((await st('kqm')).q[0].to)==='["p1","p2"]');
await click(`[data-qx="m|to|${qid}|p1"]`);await sl(250);await openAll();await click(`[data-qx="m|to|${qid}|p2"]`);await sl(250);await openAll();
ok(T+"removing the last player goes back to everyone",(await st('kqm')).q[0].to==="all");
await click(`[data-qx="m|to|${qid}|p1"]`);await sl(250);
// a second quest, hidden, with a hidden sub-quest, and one for p2 only
await QS("side");await click('[data-qx="m|addq|side"]');await sl(300);await openAll();
km=await st('kqm');const q2=km.q[1].id;
await fillQ(`[data-qf="m|n|${q2}"]`,"SECRET: the traitor");
await click(`[data-qx="m|hid|${q2}"]`);await sl(250);await openAll();
ok(T+"hidden quest: kept in the master, absent from what is published",(await st('kqm')).q.length===2&&(await st('kqm')).q[1].h===1&&(await st('kq')).q.length===1&&!JSON.stringify(await st('kq')).includes("SECRET"));
await QS("main");await click(`[data-qx="m|adds|${qid}"]`);await sl(250);await openAll();
km=await st('kqm');const s2=km.q[0].o[1].id;
await fillQ(`[data-qf="m|n|${qid}/${s2}"]`,"SECRET sub-quest");
await click(`[data-qx="m|hid|${qid}/${s2}"]`);await sl(250);await openAll();
ok(T+"hidden sub-quest is not published, the visible parts are",!JSON.stringify(await st('kq')).includes("SECRET")&&(await st('kq')).q[0].o.length===1);
await click(`[data-qx="m|addo|${qid}/${sid}"]`);await sl(250);await openAll();
km=await st('kqm');const o3=km.q[0].o[0].o[2].id;
await fillQ(`[data-qf="m|n|${qid}/${sid}/${o3}"]`,"SECRET objective");
await click(`[data-qx="m|hid|${qid}/${sid}/${o3}"]`);await sl(250);await openAll();
ok(T+"hidden objective is not published",!JSON.stringify(await st('kq')).includes("SECRET")&&(await st('kq')).q[0].o[0].o.length===2);
await QS("opt");await click('[data-qx="m|addq|opt"]');await sl(300);await openAll();
km=await st('kqm');const q3=km.q[2].id;
await fillQ(`[data-qf="m|n|${q3}"]`,"Only for Brienne");
await click(`[data-qx="m|to|${q3}|p2"]`);await sl(250);
ok(T+"no horizontal overflow on the GM Quests tab",await noScroll());
// category change and reorder
await openAll();await fillQ(`[data-qf="m|c|${q3}"]`,"main");await sl(250);
ok(T+"changing the category moves the quest",(await st('kqm')).q[2].c==="main");
await QS("main");await openAll();await click(`[data-qx="m|up|${q3}"]`);await sl(250);
km=await st('kqm');
ok(T+"▲ swaps with the previous quest of the same category (skipping other categories)",km.q.map(x=>x.id).join()===[q3,q2,qid].join(),km.q.map(x=>x.n));
await openAll();await click(`[data-qx="m|dn|${q3}"]`);await sl(250);
ok(T+"▼ moves it back",(await st('kqm')).q.map(x=>x.id).join()===[qid,q2,q3].join());
// categories
await QS("__cats");await openAll();
await fillQ('#qcnew',"Rumours");await click('#qcadd');await sl(300);
ok(T+"add a category",(await st('kqm')).cats.length===5&&(await st('kqm')).cats[4].n==="Rumours");
await openAll();
const rid=(await st('kqm')).cats[4].id;
await fillQ(`[data-qcn="${rid}"]`,"Whispers");
ok(T+"rename a category",(await st('kqm')).cats[4].n==="Whispers"&&(await st('kq')).cats[4].n==="Whispers");
await click(`[data-qcd="main"]`);await sl(250);
ok(T+"a category that holds quests cannot be deleted",(await st('kqm')).cats.some(c=>c.id==="main")&&/still holds quests/.test(await p.innerText('#toast')));
await openAll();await click(`[data-qcd="${rid}"]`);await sl(300);
ok(T+"an empty category can be deleted",!(await st('kqm')).cats.some(c=>c.id===rid));
// ===== Player p1
await PL("p1");
let txt=await p.innerText('#app');
ok(T+"player nav has no Quests tab: the quests are the Quests sub-tab of Sheet",await p.evaluate(()=>![...document.querySelectorAll('nav button')].some(b=>/Quests/.test(b.textContent))&&S.tab==="sheet"&&document.querySelector('#app .subt .on').textContent==="Quests"));
await openAll();txt=await p.innerText('#app');
ok(T+"player sees the quest assigned to them",/Recover the Aegis/.test(txt));
ok(T+"…but not the hidden one, nor the one for another player",!/SECRET/.test(txt)&&!/Only for Brienne/.test(txt),txt.slice(0,300));
ok(T+"player cannot edit the GM's quests (no GM control in the shared part)",await p.evaluate(()=>!document.querySelector('[data-qf^="m|"],[data-qx^="m|"]')));
await openAll();
txt=await p.innerText('#app');
ok(T+"player reads description, reward, sub-quest and its visible objectives",/Find the shield/.test(txt)&&/Reward:\s*A blessing of Athena/.test(txt)&&/Cross the marsh/.test(txt)&&/Find the guide/.test(txt)&&/Pay the ferryman/.test(txt)&&!/SECRET/.test(txt),txt.slice(0,500));
await fillQ(`[data-qn="${qid}"]`,"The Aegis is in the north.");
await fillQ(`[data-qn="${qid}/${sid}"]`,"Marsh = bring rope");
let k=await st('kch');
ok(T+"private notes are saved on the player's sheet",k.p1.qn[qid]==="The Aegis is in the north."&&k.p1.qn[qid+"/"+sid]==="Marsh = bring rope",k.p1.qn);
await fillQ(`[data-qn="${qid}"]`,"");
ok(T+"clearing a note removes it",!(qid in (await st('kch')).p1.qn));
await fillQ(`[data-qn="${qid}"]`,"The Aegis is in the north.");
// own quests
await click('[data-qx="p|addq|"]');await sl(300);await openAll();
k=await st('kch');const pq=k.p1.pq[0];
ok(T+"player creates a personal quest",k.p1.pq.length===1&&pq.n==="New personal quest");
await fillQ(`[data-qf="p|n|${pq.id}"]`,"Avenge my brother");
await click(`[data-qx="p|adds|${pq.id}"]`);await sl(250);await openAll();
k=await st('kch');const ps=k.p1.pq[0].o[0].id;
await fillQ(`[data-qf="p|n|${pq.id}/${ps}"]`,"Find the killer");
await click(`[data-qx="p|addo|${pq.id}/${ps}"]`);await sl(250);await openAll();
k=await st('kch');const po=k.p1.pq[0].o[0].o[0].id;
await fillQ(`[data-qf="p|n|${pq.id}/${ps}/${po}"]`,"Ask at the harbour");
await click(`[data-qx="p|st|${pq.id}/${ps}/${po}"]`);await sl(250);
k=await st('kch');
ok(T+"personal quest with sub-quest and objective, edited by the player",k.p1.pq[0].n==="Avenge my brother"&&k.p1.pq[0].o[0].n==="Find the killer"&&k.p1.pq[0].o[0].o[0].n==="Ask at the harbour"&&k.p1.pq[0].o[0].o[0].st===1);
ok(T+"player's own quests have no hide or assign controls",await p.evaluate(()=>!document.querySelector('[data-qx^="m|"]')&&!document.querySelector('[aria-label="Hide"],[aria-label="Reveal"]')));
ok(T+"no horizontal overflow on the player Sheet with Quests",await noScroll());
// ===== Player p2 does not see p1's notes or quests
await PL("p2");await openAll();
txt=await p.innerText('#app');
ok(T+"the other player sees their own quest but not p1's quest, notes or personal quests",/Only for Brienne/.test(txt)&&!/Recover the Aegis/.test(txt)&&!/Avenge my brother/.test(txt)&&!/north/.test(txt)&&!/rope/.test(txt),txt.slice(0,300));
// ===== GM through p1's sheet
await p.evaluate(()=>{S.role="mj";S.me="p1";S.user="tom";S.spy="p1";S.tab="quests";draw()});await sl(300);await openAll();
txt=await p.innerText('#app');
ok(T+"GM, in the player's sheet, sees what the player sees plus their notes and own quests",/Recover the Aegis/.test(txt)&&/Avenge my brother/.test(await p.evaluate(()=>[...document.querySelectorAll('#app input')].map(i=>i.value).join('|')))&&(await p.evaluate(()=>[...document.querySelectorAll('#app textarea')].map(i=>i.value).join('|'))).includes("The Aegis is in the north."));
ok(T+"spy nav has no Quests tab either (Sheet holds them)",await p.evaluate(()=>![...document.querySelectorAll('nav button')].some(b=>/Quests/.test(b.textContent))&&S.tab==="sheet"));
// ===== reveal
await GM();await QS("side");await openAll();await click(`[data-qx="m|hid|${q2}"]`);await sl(250);
ok(T+"revealing publishes the quest",(await st('kq')).q.some(x=>x.n==="SECRET: the traitor"));
await PL("p1");
ok(T+"…and the player sees it after the next refresh",/SECRET: the traitor/.test(await p.innerText('#app')));
// ===== delete
await GM();await QS("side");await openAll();await click(`[data-qx="m|del|${q2}"]`);await sl(300);
await click('#cy');await sl(300);
ok(T+"deleting a quest asks for confirmation then removes it from master and published",!(await st('kqm')).q.some(x=>x.id===q2)&&!(await st('kq')).q.some(x=>x.id===q2),(await st('kqm')).q.map(x=>x.n));
// ===== robustness
await p.evaluate(async()=>{window.storage._m.kq=JSON.stringify({q:"nope",cats:5});window.storage._m.kqm=JSON.stringify([1,2]);S.qm=undefined;S.qp=qNorm(JSON.parse(window.storage._m.kq))});
await PL("p1");ok(T+"a damaged published list does not break the player tab",/quests/i.test(await p.innerText("#app")));
await p.evaluate(()=>{S.qm=undefined});await GM();await sl(400);{const t=await p.innerText('#app');ok(T+"a damaged master does not break the GM tab",/quests/i.test(t),t.slice(0,200))}
ok(T+"no page error",perr===0);
await ctx.close()}
console.log(`\nPASS ${pass} FAIL ${fails}`);await b.close();process.exit(fails?1:0)})();
