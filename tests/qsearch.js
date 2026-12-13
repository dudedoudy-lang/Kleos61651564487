// Quests: search and order (My order / Newest first / A to Z / Status), on the GM side (per category tab) and on the player side
// (all categories + "My own quests"). The order is a view setting kept on this device: no data changes.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();let fails=0;
const ok=(n,c,x)=>{console.log((c?"PASS ":"FAIL ")+n+(c?"":" "+JSON.stringify(x)));if(!c)fails++};
const sl=ms=>new Promise(r=>setTimeout(r,ms));
for(const W of [320,1000]){
const T=W+" ";
const p=await b.newPage({viewport:{width:W,height:900}});
await p.addInitScript(()=>{const m={};window.storage={get:async k=>m[k]?{value:m[k]}:Promise.reject(new Error('none')),set:async(k,v)=>{m[k]=v},_m:m}});
p.on('pageerror',e=>{fails++;console.log('PAGEERR',e.message)});
await p.goto(require('./paths.js').HTML_URL);await sl(300);
await p.fill('#gu','tom');await p.fill('#g1','gmpassword1');await p.fill('#g2','gmpassword1');await p.click('#ggo');await sl(250);
await p.evaluate(async()=>{ACC.u.x={id:'p1',h:'hx',must:0,off:0};await saveAcc();S.ch.p1.name="Alexios";await save()});
const GM=async()=>{await p.evaluate(()=>{S.role="mj";S.me="mj";S.user="tom";S.spy=null;S.ed=null;S.tab="quests";draw()});await sl(250)};
const PL=async()=>{await p.evaluate(()=>{S.role="player";S.me="p1";S.user="x";S.spy=null;S.ed=null;S.tab="quests";draw()});await sl(250)};
const QS=async id=>{await p.evaluate(i=>{uiGet("sub").qst=i;uiSet("sub");draw()},id);await sl(200)};
const noOverflow=()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1);
const rows=sel=>p.evaluate(s=>[...document.querySelectorAll(s+' details.cri[data-fold^="qq_"]')].filter(e=>!e.hidden).map(e=>e.querySelector(':scope>summary .crn').textContent.trim()),sel);
const R=async(...a)=>JSON.stringify(await rows(...a));
const sortIs=async m=>{await p.selectOption('#qso',m);await sl(250)};
const arrows=ctx=>p.evaluate(c=>[...document.querySelectorAll('[data-qx]')].filter(e=>new RegExp("^"+c+"\\|(up|dn)\\|[^/|]+$").test(e.dataset.qx)).length,ctx);

// ---- data: 4 quests in Main (one hidden), 1 in Side, nothing in Optional
await p.evaluate(async()=>{
 S.qm=qNorm({cats:QCATS0,q:[
  {id:"k0000002",n:"Zeus bolt",d:"Steal it back",c:"main",to:"all",st:0},
  {id:"k0000003",n:"Aegis",c:"main",to:"all",st:2,r:"A shield"},
  {id:"k0000001",n:"Muse song",d:"A song of dawn",r:"Golden plectrum",c:"main",to:"all",st:1,o:[{id:"s1",n:"Find the lyre",st:0,o:[{id:"o1",n:"Tune strings",st:0}]}]},
  {id:"k0000005",n:"Secret rite",c:"main",to:"all",st:0,h:1},
  {id:"k0000004",n:"Lone errand",c:"side",to:"all"}]});
 await qSaveM();
 S.ch.p1.pq=[{id:"p0000002",n:"Buy sandals",st:0},{id:"p0000003",n:"Argue with Cleon",st:2},{id:"p0000001",n:"Carve a flute",d:"from laurel wood",st:1}].map(qPq);
 S.ch.p1.qn={"k0000002":"remember the amphora"};await save();
 uiGet("sort").q="o";uiSet("sort");S.qq="";});

// ================= GM
await GM();await QS("main");
ok(T+"GM Main: search box and order select above the quests",await p.$$eval('#qsq',x=>x.length)===1&&await p.$$eval('#qso option',x=>x.map(o=>o.textContent).join())==="My order,Newest first,A → Z,Status");
ok(T+"default: My order, with the up/down buttons",await R('#app')==='["Zeus bolt","Aegis","Muse song","Secret rite"]'&&await arrows("m")===8,await R('#app'));
await sortIs('r');
ok(T+"Newest first",await R('#app')==='["Secret rite","Aegis","Zeus bolt","Muse song"]',await R('#app'));
ok(T+"outside My order: up/down buttons hidden and a hint explains why",await arrows("m")===0&&await p.evaluate(()=>/Reordering with ▲ ▼ is available in “My order” only/.test(document.getElementById('app').innerText)));
await sortIs('a');
ok(T+"A to Z",await R('#app')==='["Aegis","Muse song","Secret rite","Zeus bolt"]',await R('#app'));
await sortIs('s');
ok(T+"Status: active, then done, then failed (stable inside a status)",await R('#app')==='["Zeus bolt","Secret rite","Muse song","Aegis"]',await R('#app'));
ok(T+"the choice is stored on this device; no data changed",await p.evaluate(async()=>uiGet("sort").q==="s"&&S.qm.q.map(q=>q.id).join()==="k0000002,k0000003,k0000001,k0000005,k0000004"&&JSON.parse(window.storage._m.kqm).q.map(q=>q.id).join()==="k0000002,k0000003,k0000001,k0000005,k0000004"));
await p.evaluate(()=>draw());await sl(200);
ok(T+"order survives a redraw and the select shows it",await R('#app')==='["Zeus bolt","Secret rite","Muse song","Aegis"]'&&await p.$eval('#qso',e=>e.value)==='s');
await sortIs('o');
ok(T+"back to My order",await R('#app')==='["Zeus bolt","Aegis","Muse song","Secret rite"]'&&await arrows("m")===8);

// search
await p.fill('#qsq','lyre');await sl(80);
ok(T+"search finds a sub-quest title (an input) and keeps its quest only",await R('#app')==='["Muse song"]',await R('#app'));
await p.fill('#qsq','tune');await sl(80);
ok(T+"search finds an objective",await R('#app')==='["Muse song"]',await R('#app'));
await p.fill('#qsq','PLECTRUM');await sl(80);
ok(T+"search finds a reward, case does not matter",await R('#app')==='["Muse song"]',await R('#app'));
await p.fill('#qsq','dawn');await sl(80);
ok(T+"search finds a description",await R('#app')==='["Muse song"]',await R('#app'));
await p.fill('#qsq','aeg');await sl(80);
ok(T+"search finds a title",await R('#app')==='["Aegis"]',await R('#app'));
await p.fill('#qsq','failed');await sl(80);
ok(T+"search also reads the status tag",await R('#app')==='["Aegis"]',await R('#app'));
await p.fill('#qsq','zzzzzz');await sl(80);
ok(T+"no match: a message and no quest shown",await p.evaluate(()=>!document.getElementById('qsno').hidden)&&await R('#app')==='[]');
if(W===320)await p.screenshot({path:'qsearch_gm_320.png'});
await p.fill('#qsq','Zeus');await sl(80);
await p.evaluate(()=>draw());await sl(200);
ok(T+"the search survives a redraw",await p.$eval('#qsq',e=>e.value)==='Zeus'&&await R('#app')==='["Zeus bolt"]');
await sortIs('a');
ok(T+"search and order work together",await R('#app')==='["Zeus bolt"]'&&await p.$eval('#qsq',e=>e.value)==='Zeus');
await sortIs('o');
await p.fill('#qsq','');await sl(80);
ok(T+"cleared: all four quests back, nothing hidden",await R('#app')==='["Zeus bolt","Aegis","Muse song","Secret rite"]'&&await p.evaluate(()=>document.getElementById('qsno').hidden));
await p.fill('#qsq','lyre');await sl(80);
await p.evaluate(()=>document.querySelector('[data-qx="m|addq|main"]').click());await sl(400);
ok(T+"adding a quest clears the search so the new quest is visible",await p.$eval('#qsq',e=>e.value)===''&&(await rows('#app')).includes("New quest"),await R('#app'));
ok(T+"GM: no horizontal overflow",await noOverflow());
await p.evaluate(async()=>{S.qm.q=S.qm.q.filter(q=>q.n!=="New quest");await qSaveM();draw()});await sl(200);
await QS("side");
ok(T+"a category with a single quest shows no search bar",await p.$$eval('#qsq',x=>x.length)===0);
await QS("opt");
ok(T+"an empty category shows no search bar",await p.$$eval('#qsq',x=>x.length)===0);
await QS("__cats");
ok(T+"the Categories tab shows no search bar",await p.$$eval('#qsq',x=>x.length)===0);

// ================= Player
await PL();
ok(T+"player: search and order above the quests",await p.$$eval('#qsq',x=>x.length)===1&&await p.$$eval('#qso',x=>x.length)===1);
await p.evaluate(()=>document.querySelectorAll('#app details').forEach(d=>d.open=true));
ok(T+"player sees the published quests (not the hidden one) in the GM's order",await R('[data-fold="qc_main"]')==='["Zeus bolt","Aegis","Muse song"]'&&await R('[data-fold="pq_mine"]')==='["Buy sandals","Argue with Cleon","Carve a flute"]',[await R('[data-fold="qc_main"]'),await R('[data-fold="pq_mine"]')]);
await sortIs('a');await p.evaluate(()=>document.querySelectorAll('#app details').forEach(d=>d.open=true));
ok(T+"player A to Z, inside each category and in My own quests",await R('[data-fold="qc_main"]')==='["Aegis","Muse song","Zeus bolt"]'&&await R('[data-fold="pq_mine"]')==='["Argue with Cleon","Buy sandals","Carve a flute"]',[await R('[data-fold="qc_main"]'),await R('[data-fold="pq_mine"]')]);
await sortIs('r');
ok(T+"player Newest first",await R('[data-fold="qc_main"]')==='["Aegis","Zeus bolt","Muse song"]'&&await R('[data-fold="pq_mine"]')==='["Argue with Cleon","Buy sandals","Carve a flute"]',[await R('[data-fold="qc_main"]'),await R('[data-fold="pq_mine"]')]);
await sortIs('s');
ok(T+"player Status",await R('[data-fold="qc_main"]')==='["Zeus bolt","Muse song","Aegis"]'&&await R('[data-fold="pq_mine"]')==='["Buy sandals","Carve a flute","Argue with Cleon"]',[await R('[data-fold="qc_main"]'),await R('[data-fold="pq_mine"]')]);
ok(T+"player: own quests have no up/down buttons outside My order, and their data order is unchanged",await arrows("p")===0&&await p.evaluate(()=>S.ch.p1.pq.map(q=>q.id).join()==="p0000002,p0000003,p0000001"));
await sortIs('o');
ok(T+"player: back in My order the up/down buttons return",await arrows("p")===6||await arrows("p")===3,await arrows("p"));
const open0=await p.evaluate(()=>[...document.querySelectorAll('#app details.cdd')].map(d=>d.open));
await p.fill('#qsq','lyre');await sl(80);
ok(T+"player search finds a sub-quest: only its quest, in its opened category; the other groups are hidden",await R('#app')==='["Muse song"]'&&await p.evaluate(()=>{const g=[...document.querySelectorAll('#app details.cdd')];return g.filter(d=>!d.hidden).length===1&&g.find(d=>!d.hidden).open&&g.find(d=>!d.hidden).dataset.fold==="qc_main"}),await R('#app'));
await p.fill('#qsq','sandals');await sl(80);
ok(T+"player search finds an own quest and opens My own quests",await R('#app')==='["Buy sandals"]'&&await p.evaluate(()=>{const g=document.querySelector('[data-fold="pq_mine"]');return !g.hidden&&g.open}));
await p.fill('#qsq','laurel');await sl(80);
ok(T+"player search reads an own quest's description",await R('#app')==='["Carve a flute"]',await R('#app'));
await p.fill('#qsq','amphora');await sl(80);
ok(T+"player search reads the player's private notes",await R('#app')==='["Zeus bolt"]',await R('#app'));
await p.fill('#qsq','zzzzzz');await sl(80);
ok(T+"player: no match shows a message and hides the groups",await p.evaluate(()=>!document.getElementById('qsno').hidden&&[...document.querySelectorAll('#app details.cdd')].every(d=>d.hidden)));
if(W===320)await p.screenshot({path:'qsearch_player_320.png'});
await p.fill('#qsq','');await sl(80);
ok(T+"player: cleared, every group is back and opened or closed as before",JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('#app details.cdd')].map(d=>d.open)))===JSON.stringify(open0)&&await p.evaluate(()=>[...document.querySelectorAll('#app details.cdd')].every(d=>!d.hidden)));
ok(T+"player: no horizontal overflow",await noOverflow());
await p.evaluate(()=>{S.tab="sheet";uiGet("sub").sh="qs";uiSet("sub");draw()});await sl(250);
ok(T+"player Sheet > Quests sub-tab has the bar too",await p.$$eval('#qsq',x=>x.length)===1&&await p.$$eval('#app details.cri[data-fold^="qq_"]',x=>x.length)>=3);
// a player with a single quest sees no bar
await p.evaluate(async()=>{S.ch.p1.pq=[];await save();S.qm.q=S.qm.q.filter(q=>q.id==="k0000004");await qSaveM();draw()});await sl(250);
ok(T+"one quest only: no search bar for the player",await p.$$eval('#qsq',x=>x.length)===0);
await p.close();
}
await b.close();console.log(fails?`\n${fails} FAILED`:'\nALL PASS');process.exit(fails?1:0)})();
