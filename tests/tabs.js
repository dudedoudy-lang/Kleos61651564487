// New tab layout: fewer tabs (player 6, GM 8), Primary order + name, Skills+Powers, Sheet+Quests, Admin sub-tabs.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();let fails=0,pass=0;
const ok=(n,c,x)=>{console.log((c?"PASS ":"FAIL ")+n+(c?"":" "+JSON.stringify(x)));c?pass++:fails++};
const sl=ms=>new Promise(r=>setTimeout(r,ms));
for(const W of [320,390,1000]){
const T=W+" ";
const p=await b.newPage({viewport:{width:W,height:900}});
await p.addInitScript(()=>{const m={};window.storage={get:async k=>m[k]?{value:m[k]}:Promise.reject(new Error('none')),set:async(k,v)=>{m[k]=v}}});
p.on('pageerror',e=>{fails++;console.log('PAGEERR',e.message)});
await p.goto(require('./paths.js').HTML_URL);await sl(300);
await p.fill('#gu','tom');await p.fill('#g1','gmpassword1');await p.fill('#g2','gmpassword1');await p.click('#ggo');await sl(250);
await p.evaluate(async()=>{ACC.u.x={id:'p1',h:'hx',must:0,off:0};await saveAcc();S.ch.p1.name="Alexios";await save()});
const navs=()=>p.evaluate(()=>[...document.querySelectorAll('#nav button')].map(b=>b.textContent.replace(/\d+$/,'')));
const PLr=async(tab)=>{await p.evaluate(t=>{S.role="player";S.me="p1";S.user="x";S.spy=null;S.ed=null;S.tab=t;draw()},tab);await sl(200)};
const GMr=async(tab)=>{await p.evaluate(t=>{S.role="mj";S.me="mj";S.user="tom";S.spy=null;S.ed=null;S.tab=t;draw()},tab);await sl(200)};
const noOv=()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1);
// ---- tab lists
await PLr("combat");
ok(T+"player tabs: Primary, Skills, Inventory, Perks, Sheet, Map",JSON.stringify(await navs())==='["Primary","Skills","Inventory","Perks","Sheet","Map"]',await navs());
await GMr("table");
ok(T+"GM tabs: Table, Quests, Map, Create, Creations, Perks, Admin, Log",JSON.stringify(await navs())==='["Table","Quests","Map","Create","Creations","Perks","Admin","Log"]',await navs());
await p.evaluate(()=>{S.role="mj";S.me="p1";S.spy="p1";S.tab="combat";draw()});await sl(200);
ok(T+"GM looking at a sheet: ◂ Table, Primary, Skills, Inventory, Perks, Sheet, Map, GM",JSON.stringify(await navs())==='["◂ Table","Primary","Skills","Inventory","Perks","Sheet","Map","GM"]',await navs());
// ---- old tab names still land somewhere sensible
await p.evaluate(()=>{S.role="player";S.me="p1";S.user="x";S.spy=null;S.tab="powers";draw()});await sl(150);
ok(T+"an old 'powers' tab opens Skills",await p.evaluate(()=>S.tab==="skills"));
await p.evaluate(()=>{S.tab="quests";draw()});await sl(150);
ok(T+"an old player 'quests' tab opens Sheet",await p.evaluate(()=>S.tab==="sheet"));
await p.evaluate(()=>{S.role="mj";S.me="p1";S.spy="p1";S.tab="quests";draw()});await sl(150);
ok(T+"…also when the GM looks at a sheet",await p.evaluate(()=>S.tab==="sheet"));
await p.evaluate(()=>{S.role="mj";S.me="mj";S.spy=null;S.tab="shards";draw()});await sl(150);
ok(T+"an old GM 'shards' tab opens Table",await p.evaluate(()=>S.tab==="table"));
await p.evaluate(()=>{S.tab="rules";draw()});await sl(150);
ok(T+"an old GM 'rules' tab opens Admin on its Rules sub-tab",await p.evaluate(()=>S.tab==="acc"&&document.querySelector('#app .subt .on').dataset.adm==="rules"));
// ---- Primary
await PLr("combat");
ok(T+"Primary: the character name sits above the Balance",await p.evaluate(()=>{const n=document.querySelector('#app .pname'),bl=document.querySelector('#app .bal');return !!n&&n.textContent==="Alexios"&&!!bl&&!!(n.compareDocumentPosition(bl)&Node.DOCUMENT_POSITION_FOLLOWING)&&n.getBoundingClientRect().bottom<=bl.getBoundingClientRect().top+1}));
ok(T+"Primary: Abilities, Perks, Combat Style, Combat actions, in that order, under the Endurance and Armor window",await p.evaluate(()=>{const d=[...document.querySelectorAll('#app details.cdd[data-cd]')].map(x=>x.dataset.cd),tri=document.querySelector('#app .tri'),first=document.querySelector('#app details.cdd[data-cd]');return JSON.stringify(d)==='["abil","perks","style","act"]'&&!!(tri.compareDocumentPosition(first)&Node.DOCUMENT_POSITION_FOLLOWING)}),await p.evaluate(()=>[...document.querySelectorAll('#app details.cdd[data-cd]')].map(x=>x.dataset.cd)));
ok(T+"Primary: no horizontal overflow",await noOv());
// ---- Skills + Powers
await PLr("skills");
const fold=k=>p.evaluate(k=>{const d=document.querySelector(`#app details[data-fold="${k}"]`);return d?d.open:null},k);
ok(T+"Skills: two sections, Skills and Powers, both open at first",await fold("sp_sk")===true&&await fold("sp_pw")===true&&await p.evaluate(()=>[...document.querySelectorAll('#app>details.cdd>summary')].map(s=>s.textContent.replace(/\d+$/,'').trim()).join()==="Skills,Powers"));
ok(T+"Skills: the abilities and the Fragments/powers are both on the page",await p.evaluate(()=>document.querySelectorAll('#app details.cri[data-fold^="sk_"]').length===6&&/Activation pool/.test(document.querySelector('#app').textContent)));
await p.evaluate(()=>{document.querySelector('#app details[data-fold="sp_pw"]>summary').click()});await sl(150);
ok(T+"Skills: the Powers section folds away on its own",await fold("sp_pw")===false&&await fold("sp_sk")===true);
await p.evaluate(()=>{document.querySelector('#app details[data-fold="sp_pw"]>summary').click()});await sl(100);
await p.click('[data-fall="0"]');await sl(200);
ok(T+"Skills: Collapse all closes every section and sub-section",await p.evaluate(()=>[...document.querySelectorAll('#app details[data-fold]')].every(d=>!d.open)));
await p.evaluate(()=>draw());await sl(150);
ok(T+"…and stays closed after a redraw",await p.evaluate(()=>[...document.querySelectorAll('#app details[data-fold]')].every(d=>!d.open)));
await p.click('[data-fall="1"]');await sl(200);
ok(T+"Skills: Expand all opens every section and sub-section",await p.evaluate(()=>{const a=[...document.querySelectorAll('#app details[data-fold]')];return a.length>=8&&a.every(d=>d.open)}));
ok(T+"Skills: no horizontal overflow, all open",await noOv());
// ---- Sheet + Quests
await PLr("sheet");
const sh=await p.$$eval('#app>details.cdd>summary',x=>x.map(s=>s.textContent.replace(/\s+/g,' ').replace(/ⓘ|\d+$/g,'').trim()));
ok(T+"Sheet: Quests comes right after Sponsor",sh.indexOf("Quests")===sh.indexOf("Sponsor")+1&&sh.indexOf("Sponsor")>=0,sh);
ok(T+"Sheet: Quests starts closed",await fold("sh_quests")===false);
await p.evaluate(()=>{document.querySelector('#app details[data-fold="sh_quests"]>summary').click()});await sl(150);
ok(T+"Sheet: the Quests section holds the personal quests and the add button",await p.evaluate(()=>!!document.querySelector('#app details[data-fold="sh_quests"] [data-qx="p|addq|"]')&&/My own quests/.test(document.querySelector('#app details[data-fold="sh_quests"]').textContent)));
await p.evaluate(()=>{document.querySelector('[data-qx="p|addq|"]').click()});await sl(300);
ok(T+"Sheet: a personal quest can be added from there and the count follows",await p.evaluate(()=>S.ch.p1.pq.length===1&&/Quests\s*1/.test(document.querySelector('#app details[data-fold="sh_quests"]>summary').textContent)));
ok(T+"Sheet: no horizontal overflow",await noOv());
// ---- Admin sub-tabs
await GMr("acc");await p.click('[data-adm="acc"]');await sl(150);
const sub=()=>p.$$eval('#app .subt button',x=>x.map(b=>b.textContent+(b.classList.contains('on')?'*':'')).join());
ok(T+"Admin: three sub-tabs, Accounts first and selected",await sub()==="Accounts*,Server,Rules",await sub());
ok(T+"Admin/Accounts: accounts and password, no backup",await p.evaluate(()=>!!document.querySelector('#nu')&&!!document.querySelector('[data-fold="ac_pw"]')&&!document.querySelector('[data-bkx]')&&!document.querySelector('[data-fold="tb_srv"]')));
await p.click('[data-adm="srv"]');await sl(200);
ok(T+"Admin/Server: reload and backup, no accounts",await sub()==="Accounts,Server*,Rules"&&await p.evaluate(()=>!!document.querySelector('[data-fold="tb_srv"]')&&!!document.querySelector('[data-bkx]')&&!document.querySelector('#nu')&&!document.querySelector('[data-fold="ac_pw"]')));
await p.evaluate(()=>draw());await sl(150);
ok(T+"Admin: the chosen sub-tab is remembered",await sub()==="Accounts,Server*,Rules");
await p.click('[data-adm="rules"]');await sl(250);
ok(T+"Admin/Rules: the rules page",await sub()==="Accounts,Server,Rules*"&&await p.evaluate(()=>!!document.querySelector('[data-ke]')&&!document.querySelector('[data-bkx]')));
ok(T+"Admin: no horizontal overflow on the three sub-tabs",await (async()=>{let r=await noOv();for(const t of ["acc","srv"]){await p.click(`[data-adm="${t}"]`);await sl(150);await p.evaluate(()=>document.querySelectorAll('#app details').forEach(d=>d.open=true));r=r&&await noOv()}return r})());
await p.click('[data-adm="acc"]');await sl(150);
// ---- Table: shard icon next to the lock
await GMr("table");
ok(T+"Table: the spending card has the lock button and the shard icon",await p.evaluate(()=>!!document.querySelector('#app [data-lock]')&&!!document.querySelector('#app [data-sh] svg')));
ok(T+"Table: no horizontal overflow",await noOv());
await p.close()}
console.log(`\nPASS ${pass} FAIL ${fails}`);await b.close();process.exit(fails?1:0)})();
