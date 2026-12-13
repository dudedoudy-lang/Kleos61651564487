// Tab layout with sub-tabs: player 5 tabs (Primary, Aptitude, Inventory, Sheet, Map), GM 5 (Table, Quests, Map, Create, Admin; the Perks live in Admin > Catalog).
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
ok(T+"player tabs: Primary, Aptitude, Inventory, Sheet, Map",JSON.stringify(await navs())==='["Primary","Aptitude","Inventory","Sheet","Map"]',await navs());
await GMr("table");
ok(T+"GM tabs: Table, Quests, Map, Create, Admin",JSON.stringify(await navs())==='["Table","Quests","Map","Create","Admin"]',await navs());
await p.evaluate(()=>{S.role="mj";S.me="p1";S.spy="p1";S.tab="combat";draw()});await sl(200);
ok(T+"GM looking at a sheet: ◂ Table, Primary, Aptitude, Inventory, Sheet, Map, GM",JSON.stringify(await navs())==='["◂ Table","Primary","Aptitude","Inventory","Sheet","Map","GM"]',await navs());
// ---- old tab names still land somewhere sensible
const sub1=(k)=>p.evaluate(k=>uiGet("sub")[k],k);
await p.evaluate(()=>{S.role="player";S.me="p1";S.user="x";S.spy=null;S.tab="powers";draw()});await sl(150);
ok(T+"an old 'powers' tab opens Aptitude on Powers",await p.evaluate(()=>S.tab==="skills")&&await sub1("apt")==="pw");
await p.evaluate(()=>{S.tab="shards";draw()});await sl(150);
ok(T+"an old player 'shards' tab opens Aptitude on Perks",await p.evaluate(()=>S.tab==="skills")&&await sub1("apt")==="pk");
await p.evaluate(()=>{S.tab="quests";draw()});await sl(150);
ok(T+"an old player 'quests' tab opens Sheet on Quests",await p.evaluate(()=>S.tab==="sheet")&&await sub1("sh")==="qs");
await p.evaluate(()=>{S.role="mj";S.me="p1";S.spy="p1";S.tab="quests";draw()});await sl(150);
ok(T+"…also when the GM looks at a sheet",await p.evaluate(()=>S.tab==="sheet"));
await p.evaluate(()=>{S.tab="shards";draw()});await sl(150);
ok(T+"…and an old 'shards' tab opens Aptitude on Perks there too",await p.evaluate(()=>S.tab==="skills")&&await sub1("apt")==="pk");
await p.evaluate(()=>{S.role="mj";S.me="mj";S.spy=null;S.tab="shards";draw()});await sl(150);
ok(T+"an old GM 'shards' tab opens Table",await p.evaluate(()=>S.tab==="table"));
await p.evaluate(()=>{S.tab="rules";draw()});await sl(150);
ok(T+"an old GM 'rules' tab opens Admin on its Rules sub-tab",await p.evaluate(()=>S.tab==="acc"&&document.querySelector('#app .subt .on').dataset.adm==="rules"));
await p.evaluate(()=>{S.tab="log";draw()});await sl(150);
ok(T+"an old GM 'log' tab opens Admin on its Log sub-tab",await p.evaluate(()=>S.tab==="acc"&&document.querySelector('#app .subt .on').dataset.adm==="log"&&!!document.querySelector('#slnew')));
await p.evaluate(()=>{S.tab="cre";draw()});await sl(150);
ok(T+"an old GM 'cre' tab opens Create on its Creations sub-tab",await p.evaluate(()=>S.tab==="create"&&document.querySelector('#app .subt .on').textContent==="Creations"&&!!document.querySelector('#crq')));
// ---- Primary
await PLr("combat");
ok(T+"Primary: the character name sits above the Balance",await p.evaluate(()=>{const n=document.querySelector('#app .pname'),bl=document.querySelector('#app .bal');return !!n&&n.textContent==="Alexios"&&!!bl&&!!(n.compareDocumentPosition(bl)&Node.DOCUMENT_POSITION_FOLLOWING)&&n.getBoundingClientRect().bottom<=bl.getBoundingClientRect().top+1}));
ok(T+"Primary: Abilities, Benefits, Combat Style, Combat actions, in that order, under the Endurance and Armor window",await p.evaluate(()=>{const d=[...document.querySelectorAll('#app details.cdd[data-cd]')],k=d.map(x=>x.dataset.cd),tri=document.querySelector('#app .tri'),first=d[0],tt=d.map(x=>x.querySelector('summary').textContent.replace(/ⓘ|New|\d+/g,'').trim());return JSON.stringify(k)==='["abil","perks","style","act"]'&&tt[1]==="Benefits"&&!tt.includes("Perks")&&!!(tri.compareDocumentPosition(first)&Node.DOCUMENT_POSITION_FOLLOWING)}),await p.evaluate(()=>[...document.querySelectorAll('#app details.cdd[data-cd]>summary')].map(x=>x.textContent)));
ok(T+"Primary: no horizontal overflow",await noOv());
// ---- Aptitude: Skills / Powers / Perks
const bar=()=>p.$$eval('#app .subt button',x=>x.map(b=>b.textContent.replace(/\d+$/,'')+(b.classList.contains('on')?'*':'')).join());
await p.evaluate(()=>{uiSet&&(uiGet("sub").apt="sk",uiSet("sub"))});await PLr("skills");
ok(T+"Aptitude: three sub-tabs, Skills first and selected",await bar()==="Skills*,Powers,Perks",await bar());
ok(T+"Aptitude/Skills: the six abilities as sub-sections, no Origin card, no Collapse all, no big section wrappers",await p.evaluate(()=>document.querySelectorAll('#app details.cri[data-fold^="sk_"]').length===6&&!document.querySelector('#app .orc')&&!document.querySelector('[data-fall]')&&!document.querySelector('#app details[data-fold="sp_sk"],#app details[data-fold="sp_pw"]')&&!/Activation pool/.test(document.querySelector('#app').textContent)));
ok(T+"Aptitude: the Shards balance stays above the sub-tabs",await p.evaluate(()=>{const a=document.querySelector('#app .big'),b=document.querySelector('#app .subt');return !!a&&!!b&&!!(a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING)}));
await p.evaluate(()=>{const d=document.querySelector('#app details.cri[data-fold^="sk_"]>summary');d.click()});await sl(100);
const skOpen=await p.evaluate(()=>[...document.querySelectorAll('#app details.cri[data-fold^="sk_"]')].filter(d=>d.open).length);
await p.click('[data-sub="apt|pw"]');await sl(200);
ok(T+"Aptitude/Powers: Fragments and powers, no abilities",await bar()==="Skills,Powers*,Perks"&&await p.evaluate(()=>/Activation pool/.test(document.querySelector('#app').textContent)&&!document.querySelector('#app details.cri[data-fold^="sk_"]')));
await p.click('[data-sub="apt|pk"]');await sl(200);
ok(T+"Aptitude/Perks: the shop, with its categories and the purchase history, and no second balance card",await bar()==="Skills,Powers,Perks*"&&await p.evaluate(()=>document.querySelectorAll('#app details.pkc').length===4&&/Recent purchases/.test(document.querySelector('#app').textContent)&&document.querySelectorAll('#app .big').length===1));
await p.evaluate(()=>draw());await sl(150);
ok(T+"Aptitude: the chosen sub-tab is remembered",await bar()==="Skills,Powers,Perks*");
await p.click('[data-sub="apt|sk"]');await sl(200);
ok(T+"Aptitude: sub-sections keep their own open state when you come back",await p.evaluate(()=>[...document.querySelectorAll('#app details.cri[data-fold^="sk_"]')].filter(d=>d.open).length)===skOpen);
// a new power is flagged on the Powers sub-tab, not on Skills or Perks
await p.evaluate(()=>{S.ch.p1.ev.push({n:"Test power",d:"d",f:Object.keys(FREQ)[0],m:1,u:0,v:"private",nw:1});draw()});await sl(150);
ok(T+"Aptitude: a new power adds a pastille on the Aptitude tab and on its Powers sub-tab only",await p.evaluate(()=>{const nb=[...document.querySelectorAll('#nav button')].find(b=>b.dataset.t==="skills"),sb=[...document.querySelectorAll('#app .subt button')].map(b=>b.querySelector('.nwc')?b.querySelector('.nwc').textContent:"");return nb.querySelector('.nwc').textContent==="1"&&JSON.stringify(sb)==='["","1",""]'}));
await p.evaluate(()=>{S.ch.p1.ev.pop();draw()});await sl(100);
ok(T+"Aptitude: no horizontal overflow on the three sub-tabs",await (async()=>{let r=true;for(const t of ["sk","pw","pk"]){await p.click(`[data-sub="apt|${t}"]`);await sl(120);await p.evaluate(()=>document.querySelectorAll('#app details').forEach(d=>d.open=true));r=r&&await noOv()}await p.click('[data-sub="apt|sk"]');return r})());
// ---- Sheet: name header, Identity / Sponsor / Quests / Notes, Account at the bottom
await p.evaluate(()=>{uiGet("sub").sh="id";uiSet("sub")});await PLr("sheet");
ok(T+"Sheet: four sub-tabs, Identity first and selected",await bar()==="Identity*,Sponsor,Quests,Notes",await bar());
ok(T+"Sheet: the Name header sits above the sub-tabs, Account below the content",await p.evaluate(()=>{const n=document.querySelector('#app details[data-fold="sh_name"]'),b=document.querySelector('#app .subt'),a=document.querySelector('#app details[data-fold="sh_acc"]');return !!n&&!!b&&!!a&&!!(n.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING)&&!!(b.compareDocumentPosition(a)&Node.DOCUMENT_POSITION_FOLLOWING)}));
ok(T+"Sheet/Identity: Origin and Talent, then Story, Goals, Friendships and bonds, Appearance",await p.evaluate(()=>{const o=document.querySelector('#app .orc'),t=[...document.querySelectorAll('#app details.cdd>summary')].map(s=>s.textContent.replace(/\s+/g,' ').replace(/ⓘ|▾|\d+$/g,'').trim());return !!o&&JSON.stringify(t.filter(x=>!/Name|Account/.test(x)))==='["Story","Goals","Friendships and bonds","Appearance"]'}),await p.$$eval('#app details.cdd>summary',x=>x.map(s=>s.textContent)));
await p.click('[data-sub="sh|sp"]');await sl(200);
ok(T+"Sheet/Sponsor: the sponsor fields, open at once, no Origin card",await bar()==="Identity,Sponsor*,Quests,Notes"&&await p.evaluate(()=>!!document.querySelector('#app input[data-f="sp"]')&&!document.querySelector('#app .orc')&&!!document.querySelector('#app [data-rule="sponsor"]')&&!!document.querySelector('#app details[data-fold="sh_acc"]')));
await p.fill('#app input[data-f="sp"]',"Athena");await p.evaluate(()=>document.querySelector('#app input[data-f="sp"]').dispatchEvent(new Event('change',{bubbles:true})));await sl(150);
await p.click('[data-sub="sh|qs"]');await sl(200);
ok(T+"Sheet/Quests: personal quests and the add button, no wrapper",await bar()==="Identity,Sponsor,Quests*,Notes"&&await p.evaluate(()=>!!document.querySelector('#app [data-qx="p|addq|"]')&&/My own quests/.test(document.querySelector('#app').textContent)&&!document.querySelector('#app details[data-fold="sh_quests"]')));
await p.evaluate(()=>{document.querySelector('[data-qx="p|addq|"]').click()});await sl(300);
ok(T+"Sheet/Quests: a personal quest can be added from there",await p.evaluate(()=>S.ch.p1.pq.length===1));
await p.click('[data-sub="sh|nt"]');await sl(200);
ok(T+"Sheet/Notes: the notes box",await bar()==="Identity,Sponsor,Quests,Notes*"&&await p.evaluate(()=>!!document.querySelector('#app textarea[data-f="bg.notes"]')));
await p.fill('#app textarea[data-f="bg.notes"]',"Remember the oracle");await p.evaluate(()=>document.querySelector('#app textarea[data-f="bg.notes"]').dispatchEvent(new Event('change',{bubbles:true})));await sl(200);
await p.click('[data-sub="sh|sp"]');await sl(150);await p.click('[data-sub="sh|nt"]');await sl(150);
ok(T+"Sheet: what was typed is kept when you change sub-tab",await p.evaluate(()=>S.ch.p1.bg.notes==="Remember the oracle"&&S.ch.p1.sp==="Athena"&&document.querySelector('#app textarea[data-f="bg.notes"]').value==="Remember the oracle"));
await p.evaluate(()=>draw());await sl(150);
ok(T+"Sheet: the chosen sub-tab is remembered",await bar()==="Identity,Sponsor,Quests,Notes*");
ok(T+"Sheet: no horizontal overflow on the four sub-tabs",await (async()=>{let r=true;for(const t of ["id","sp","qs","nt"]){await p.click(`[data-sub="sh|${t}"]`);await sl(120);await p.evaluate(()=>document.querySelectorAll('#app details').forEach(d=>d.open=true));r=r&&await noOv()}await p.click('[data-sub="sh|id"]');return r})());
// the Origin and Talent window is gone from Aptitude
await PLr("skills");await p.click('[data-sub="apt|sk"]');await sl(150);
ok(T+"Origin and Talent is only in Sheet/Identity",await p.evaluate(()=>!document.querySelector('#app .orc')&&!/Origin and Talent/.test(document.querySelector('#app').textContent)));
// the GM looking at a sheet gets the same sub-tabs
await p.evaluate(()=>{S.role="mj";S.me="p1";S.spy="p1";S.tab="sheet";draw()});await sl(200);
ok(T+"GM looking at a sheet: Sheet has its four sub-tabs and no Account section",await bar()==="Identity*,Sponsor,Quests,Notes"&&await p.evaluate(()=>!document.querySelector('#app details[data-fold="sh_acc"]')));
await p.evaluate(()=>{S.tab="skills";draw()});await sl(200);
ok(T+"…and Aptitude has Skills, Powers and Perks",await bar()==="Skills*,Powers,Perks");
// ---- GM Create: one sub-tab per type, Creations last
await p.evaluate(()=>{uiGet("sub").crt="pow";uiSet("sub")});await GMr("create");
ok(T+"Create: six sub-tabs, Power first and selected",await bar()==="Power*,Perk,Blessing,Fragment,Item,Creations",await bar());
const forms={pow:"#cn",prk:"#spn",bls:"#gkn",fra:"#fn",itm:"#gn"},names={pow:"Power",prk:"Perk",bls:"Blessing",fra:"Fragment",itm:"Item"};
for(const [k,sel] of Object.entries(forms)){
 await p.evaluate(k=>{const b=document.querySelector(`[data-sub="crt|${k}"]`);b.click()},k);await sl(150);
 ok(T+"Create/"+names[k]+": its form only",await p.evaluate(([sel,all])=>!!document.querySelector(sel)&&all.filter(x=>x!==sel).every(x=>!document.querySelector(x))&&document.querySelector('#app .subt .on').textContent===document.querySelector('#app .subt .on').textContent,[sel,Object.values(forms)]));
}
await p.click('[data-sub="crt|cre"]');await sl(200);
ok(T+"Create/Creations: the list and its search, no form",await bar()==="Power,Perk,Blessing,Fragment,Item,Creations*"&&await p.evaluate(()=>!!document.querySelector('#crq')&&!document.querySelector('#cn')));
await p.evaluate(()=>draw());await sl(150);
ok(T+"Create: the chosen sub-tab is remembered",await bar()==="Power,Perk,Blessing,Fragment,Item,Creations*");
ok(T+"Create: a power can still be created from its sub-tab",await (async()=>{await p.click('[data-sub="crt|pow"]');await sl(150);await p.fill('#cn','Sub-tab power');await p.click('#cok');await sl(400);return await p.evaluate(()=>Object.values(S.ch).some(c=>c.ev.some(e=>e.n==="Sub-tab power")))})());
ok(T+"Create: no horizontal overflow on every sub-tab",await (async()=>{let r=true;for(const t of ["pow","prk","bls","fra","itm","cre"]){await p.click(`[data-sub="crt|${t}"]`);await sl(120);r=r&&await noOv()}await p.click('[data-sub="crt|pow"]');return r})());
// ---- GM Quests: one sub-tab per category, Categories last
await p.evaluate(()=>{S.qm=qNorm(null);S.qmErr=0;uiGet("sub").qst="main";uiSet("sub")});await GMr("quests");
ok(T+"Quests (GM): Main, Side, Optional, Personal, Categories",await bar()==="Main*,Side,Optional,Personal,Categories",await bar());
await p.evaluate(()=>{document.querySelector('[data-sub="qst|side"]').click()});await sl(150);
await p.evaluate(()=>{document.querySelector('[data-qx="m|addq|side"]').click()});await sl(300);
ok(T+"Quests (GM): a quest added in Side is in Side only",await p.evaluate(()=>S.qm.q.length===1&&S.qm.q[0].c==="side"&&document.querySelectorAll('#app .cri').length>=1));
await p.click('[data-sub="qst|main"]');await sl(150);
ok(T+"Quests (GM): Main does not show it",await p.evaluate(()=>!document.querySelector('[data-qx^="m|st|"]')&&/No quest here yet/.test(document.querySelector('#app').textContent)));
await p.click('[data-sub="qst|__cats"]');await sl(200);
ok(T+"Quests (GM): Categories lists the four, with a field to add one",await p.evaluate(()=>document.querySelectorAll('#app [data-qcn]').length===4&&!!document.querySelector('#qcnew')&&!document.querySelector('[data-qx^="m|addq"]')));
await p.fill('#qcnew','Rumours');await p.click('#qcadd');await sl(400);
ok(T+"Quests (GM): a new category becomes a sub-tab, before Categories",await bar()==="Main,Side,Optional,Personal,Rumours,Categories*",await bar());
await p.fill('[data-qcn="side"]','Errands');await p.evaluate(()=>document.querySelector('[data-qcn="side"]').dispatchEvent(new Event('change',{bubbles:true})));await sl(400);
ok(T+"Quests (GM): a renamed category renames its sub-tab",await bar()==="Main,Side,Optional,Personal,Rumours,Categories*".replace("Side","Errands"),await bar());
await p.evaluate(()=>draw());await sl(150);
ok(T+"Quests (GM): the chosen sub-tab is remembered",(await bar()).endsWith("Categories*"));
ok(T+"Quests (GM): no horizontal overflow on every sub-tab",await (async()=>{let r=true;for(const t of ["main","side","opt","pers","__cats"]){await p.click(`[data-sub="qst|${t}"]`);await sl(120);r=r&&await noOv()}return r})());
// ---- Admin sub-tabs
await GMr("acc");await p.click('[data-adm="acc"]');await sl(150);
const sub=()=>p.$$eval('#app .subt button',x=>x.map(b=>b.textContent+(b.classList.contains('on')?'*':'')).join());
ok(T+"Admin: five sub-tabs (Catalog between Rules and Log), Accounts first and selected",await sub()==="Accounts*,Server,Rules,Catalog,Log",await sub());
ok(T+"Admin/Accounts: accounts and password, no backup",await p.evaluate(()=>!!document.querySelector('#nu')&&!!document.querySelector('[data-fold="ac_pw"]')&&!document.querySelector('[data-bkx]')&&!document.querySelector('[data-fold="tb_srv"]')));
await p.click('[data-adm="srv"]');await sl(200);
ok(T+"Admin/Server: reload and backup, no accounts",await sub()==="Accounts,Server*,Rules,Catalog,Log"&&await p.evaluate(()=>!!document.querySelector('[data-fold="tb_srv"]')&&!!document.querySelector('[data-bkx]')&&!document.querySelector('#nu')&&!document.querySelector('[data-fold="ac_pw"]')));
await p.evaluate(()=>draw());await sl(150);
ok(T+"Admin: the chosen sub-tab is remembered",await sub()==="Accounts,Server*,Rules,Catalog,Log");
await p.click('[data-adm="rules"]');await sl(250);
ok(T+"Admin/Rules: the rules page",await sub()==="Accounts,Server,Rules*,Catalog,Log"&&await p.evaluate(()=>!!document.querySelector('[data-ke]')&&!document.querySelector('[data-bkx]')));
await p.click('[data-adm="log"]');await sl(300);
ok(T+"Admin/Log: the session log, its search and the archive, under the sub-tabs",await sub()==="Accounts,Server,Rules,Catalog,Log*"&&await p.evaluate(()=>!!document.querySelector('#slnew')&&!!document.querySelector('#lgq')&&/Archive/.test(document.querySelector('#app').textContent)&&document.querySelector('#app').firstElementChild.classList.contains('subt')));
await p.evaluate(async()=>{await save("A log line for the sub-tab test","GM");draw()});await sl(200);
ok(T+"Admin/Log: new log lines show up there",await p.evaluate(()=>/A log line for the sub-tab test/.test(document.querySelector('#app').textContent)));
ok(T+"Admin: no horizontal overflow on its sub-tabs",await (async()=>{let r=await noOv();for(const t of ["acc","srv","cat","log"]){await p.click(`[data-adm="${t}"]`);await sl(150);await p.evaluate(()=>document.querySelectorAll('#app details').forEach(d=>d.open=true));r=r&&await noOv()}return r})());
await p.click('[data-adm="acc"]');await sl(150);
// ---- Table: shard icon next to the lock
await GMr("table");
ok(T+"Table: the spending card has the lock button and the shard icon",await p.evaluate(()=>!!document.querySelector('#app [data-lock]')&&!!document.querySelector('#app [data-sh] svg')));
ok(T+"Table: no horizontal overflow",await noOv());
await p.close()}
console.log(`\nPASS ${pass} FAIL ${fails}`);await b.close();process.exit(fails?1:0)})();
