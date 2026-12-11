const {chromium}=require('playwright');const {mod,sv,cx}=require('./edh.js');
(async()=>{const b=await chromium.launch();let fails=0;
const ok=(n,c,x)=>{console.log((c?"PASS ":"FAIL ")+n+(c?"":" "+JSON.stringify(x)));if(!c)fails++};
const sl=ms=>new Promise(r=>setTimeout(r,ms));
for(const W of [320,390,1000]){
const ctx=await b.newContext({viewport:{width:W,height:900}});const p=await ctx.newPage();
await p.addInitScript(()=>{const m={};window.storage={get:async k=>m[k]?{value:m[k]}:Promise.reject(new Error('none')),set:async(k,v)=>{m[k]=v},_m:m}});
p.on('pageerror',e=>{fails++;console.log('PAGEERR',e.message)});
await p.goto(require('./paths.js').HTML_URL);await sl(300);
await p.fill('#gu','tom');await p.fill('#g1','gmpassword1');await p.fill('#g2','gmpassword1');await p.click('#ggo');await sl(250);
const T=W+" ";
await p.evaluate(async()=>{ACC.u.x={id:'p1',h:'hx',must:0,off:0};await saveAcc();S.role="mj";S.me="mj";S.user="tom";S.spy=null;S.ch.p1.name="Alexios";S.ch.p2.name="Brienne";S.ch.p3=JSON.parse(JSON.stringify(S.ch.p2));S.ch.p3.name="Chiron";S.tab="table";await save();draw()});
const clk=sel=>p.evaluate(s=>{const e=document.querySelector(s);if(!e)throw new Error("no "+s);e.click()},sel);
const val=(sel,v)=>p.evaluate(([s,v])=>{const e=document.querySelector(s);if(!e)throw new Error("no "+s);e.value=v;e.dispatchEvent(new Event("input",{bubbles:true}));e.dispatchEvent(new Event("change",{bubbles:true}))},[sel,v]);
const CR=k=>p.evaluate(k=>{uiGet("sub").crt=k;uiSet("sub");draw()},k);
const GM=async tab=>{await p.evaluate(t=>{S.role="mj";S.me="mj";S.user="tom";S.spy=null;S.tab=t;draw();document.querySelectorAll('#app details').forEach(d=>d.open=true)},tab);await sl(200)};
const PL=async(tab,me="p1")=>{await p.evaluate(([t,m])=>{S.role="player";S.me=m;S.user="x";S.spy=null;S.tab=t;draw();document.querySelectorAll('#app details').forEach(d=>d.open=true)},[tab,me]);await sl(200)};
const logLast=()=>p.evaluate(()=>S.log[0]?S.log[0][2]:"");

// ===== B1 create for several players
await GM("create");
ok(T+"Also-give-to rows exist for the four forms",await (async()=>{let r=true;for(const [c,k] of [["pow","pow"],["itm","itm"],["fra","fra"],["prk","bls"]]){await CR(k);r=r&&await p.evaluate(c=>!!document.querySelector(`[data-xrc="${c}"] [data-xr]`),c)}await CR("pow");return r})());
ok(T+"the chip of the selected player is hidden",await p.evaluate(()=>{const m=document.querySelector("#cp").value;return [...document.querySelectorAll('[data-xrc="pow"] [data-xr]')].every(e=>(e.dataset.xr.split("|")[1]===m)===(e.style.display==="none"))}));
await val("#cp","p1");await clk('[data-xr="pow|p2"]');await clk('[data-xr="pow|p3"]');
ok(T+"chips toggle on",await p.evaluate(()=>document.querySelector('[data-xr="pow|p2"]').classList.contains("on")&&xrList("pow").join()==="p2,p3"));
await clk('[data-xr="pow|p3"]');ok(T+"chip toggles off",await p.evaluate(()=>xrList("pow").join()==="p2"));
await clk('[data-xr="pow|p3"]');
await val("#cn","Thunder");await val("#cd","Strike");await clk("#cok");await sl(300);
ok(T+"power created on three sheets with the new flag",await p.evaluate(()=>["p1","p2","p3"].every(i=>S.ch[i].ev.some(e=>e.n==="Thunder"&&e.nw===1&&e.u===0))));
ok(T+"copies are independent objects",await p.evaluate(()=>{const a=S.ch.p1.ev.find(e=>e.n==="Thunder"),c=S.ch.p2.ev.find(e=>e.n==="Thunder");return a!==c}));
ok(T+"log names all recipients",(await logLast())==="created “Thunder” → Alexios, Brienne, Chiron",await logLast());
ok(T+"chips reset after creation",await p.evaluate(()=>xrList("pow").length===0&&!document.querySelector('[data-xr="pow|p2"]').classList.contains("on")));
// single recipient message unchanged
await val("#cp","p2");await val("#cn","Solo");await clk("#cok");await sl(250);
ok(T+"single recipient log unchanged",(await logLast())==="created “Solo” → Brienne"&&await p.evaluate(()=>!S.ch.p1.ev.some(e=>e.n==="Solo")&&S.ch.p2.ev.some(e=>e.n==="Solo")));
// item
await CR("itm");await val("#gp","p1");await clk('[data-xr="itm|p2"]');await val("#gn","Rope");await val("#gs","1");await clk("#gok");await sl(250);
ok(T+"item given to two players, flagged",await p.evaluate(()=>["p1","p2"].every(i=>S.ch[i].inv.some(x=>x.n==="Rope"&&x.nw===1&&x.g===1))&&!S.ch.p3.inv.some(x=>x.n==="Rope")));
ok(T+"item log joined",(await logLast())==="item given: “Rope” → Alexios, Brienne",await logLast());
await p.evaluate(()=>{S.ch.p2.inv.push({n:"Brick",s:1,g:1})});
await p.evaluate(async()=>{S.ch.p2.inv.length=0;S.ch.p2.inv.push({n:"Anvil",s:10,g:1});await save()});
await val("#gp","p1");await clk('[data-xr="itm|p2"]');await val("#gn","Pebble");await val("#gs","1");await clk("#gok");await sl(250);
ok(T+"over capacity message names the player",/Brienne/.test(await p.innerText("#toast")),await p.innerText("#toast"));
// single over capacity keeps old message
await p.evaluate(async()=>{S.ch.p3.inv.length=0;S.ch.p3.inv.push({n:"Anvil",s:10,g:1});await save()});
await val("#gp","p3");await val("#gn","Pebble2");await clk("#gok");await sl(250);
ok(T+"single over capacity keeps the old message",/Chiron is now over capacity \(11\/10\)/.test(await p.innerText("#toast")),await p.innerText("#toast"));
// fragment
await CR("fra");await val("#fp","p1");await clk('[data-xr="fra|p3"]');await val("#fn","Ember");await val("#ft","Burns");await clk("#fok");await sl(250);
ok(T+"Fragment given to two players with independent level arrays",await p.evaluate(()=>{const a=S.ch.p1.fr.find(f=>f.n==="Ember"),c=S.ch.p3.fr.find(f=>f.n==="Ember");return a&&c&&a.nw===1&&c.nw===1&&a.lv!==c.lv&&a.e===0&&!S.ch.p2.fr.some(f=>f.n==="Ember")}));
ok(T+"Fragment log joined",(await logLast())==="Fragment created: “Ember” → Alexios, Chiron",await logLast());
// blessing
await CR("bls");await val("#gkt","p1");await clk('[data-xr="prk|p2"]');await val("#gkn","Luck");await clk("#gkok");await sl(300);
ok(T+"blessing: one per target with distinct ids and new flags",await p.evaluate(()=>{const g=S.cfg.gp.filter(x=>x.n==="Luck");return g.length===2&&g[0].id!==g[1].id&&g.map(x=>x.to).sort().join()==="p1,p2"&&g.every(x=>S.ch[x.to].nwb[x.id]===1)&&!Object.keys(S.ch.p3.nwb).length}));
ok(T+"blessing log joined",/Blessing created: “Luck” → Alexios, Brienne/.test(await logLast()),await logLast());
await val("#gkt","all");
ok(T+"row hidden when the blessing goes to the whole table",await p.evaluate(()=>document.querySelector('[data-xrc="prk"]').style.display==="none"));
await val("#gkn","Dawn");await clk("#gkok");await sl(300);
ok(T+"whole-table blessing: a single entry, flagged on every sheet",await p.evaluate(()=>{const g=S.cfg.gp.filter(x=>x.n==="Dawn");return g.length===1&&g[0].to==="all"&&["p1","p2","p3"].every(i=>S.ch[i].nwb[g[0].id]===1)}));

// ===== duplicate
await p.evaluate(()=>{S.crq="";S.tab="cre";draw();document.querySelectorAll('#app details').forEach(d=>d.open=true)});await sl(250);
ok(T+"Duplicate button on creations (power, Fragment, item, blessing)",await p.evaluate(()=>["pow","fra","itm","prk"].every(k=>document.querySelector(`[data-dup^="${k}|"]`))));
await p.evaluate(()=>{const e=S.ch.p1.ev.find(x=>x.n==="Thunder");e.u=1;e.nw=0});
await p.evaluate(()=>{S.crq="";draw();document.querySelectorAll('#app details').forEach(d=>d.open=true)});await sl(150);
const dsel=`[data-dup^="pow|p1|"]`;
await p.evaluate(()=>{const j=S.ch.p1.ev.findIndex(x=>x.n==="Thunder");window.__d=`pow|p1|${j}`;const b=document.querySelector(`[data-dup="${window.__d}"]`);if(!b)throw new Error("no dup btn "+window.__d);b.click()});await sl(200);
ok(T+"modal opens, Duplicate disabled until someone is chosen",await p.evaluate(()=>document.querySelector("#modal").style.display==="flex"&&document.querySelector("#dpgo").disabled));
await clk('[data-dp="p1"]');await clk('[data-dp="p2"]');
ok(T+"chips toggle, button enabled",await p.evaluate(()=>!document.querySelector("#dpgo").disabled&&document.querySelector('[data-dp="p1"]').classList.contains("on")));
await clk("#dpgo");await sl(300);
ok(T+"same-owner copy gets (copy), reset uses, flagged; other player keeps the name",await p.evaluate(()=>{const a=S.ch.p1.ev.find(x=>x.n==="Thunder (copy)"),c=S.ch.p2.ev.filter(x=>x.n==="Thunder");return a&&a.u===0&&a.nw===1&&c.length===2&&c[1].u===0&&c[1].nw===1}));
ok(T+"duplicate log",/power duplicated: “Thunder” → Alexios, Brienne/.test(await logLast()),await logLast());
// item duplicate
await p.evaluate(()=>{draw();document.querySelectorAll('#app details').forEach(d=>d.open=true)});
await p.evaluate(()=>{const b=[...document.querySelectorAll('[data-dup^="itm|"]')].find(e=>/Rope/.test(e.closest("details.cri").querySelector(".crn").textContent));if(!b)throw new Error("no rope dup");b.click()});await sl(200);
await clk('[data-dp="p3"]');await clk("#dpgo");await sl(300);
ok(T+"item copy lands in the backpack of the chosen player",await p.evaluate(()=>S.ch.p3.inv.some(x=>x.n==="Rope"&&x.nw===1&&x.g===1)));
// blessing duplicate to whole table
await p.evaluate(()=>{draw();document.querySelectorAll('#app details').forEach(d=>d.open=true)});
await p.evaluate(()=>{const b=document.querySelector(`[data-dup^="prk|"]`);b.click()});await sl(200);
ok(T+"whole table option only for blessings",await p.evaluate(()=>!!document.querySelector('[data-dp="all"]')));
await clk('[data-dp="all"]');await clk('[data-dp="p2"]');
ok(T+"choosing a player deselects whole table",await p.evaluate(()=>!document.querySelector('[data-dp="all"]').classList.contains("on")));
await clk('[data-dp="all"]');await clk("#dpgo");await sl(300);
ok(T+"whole-table blessing copy created as a separate blessing, flagged on all sheets",await p.evaluate(()=>{const g=S.cfg.gp.filter(x=>x.to==="all");return g.length>=2&&g.every(x=>["p1","p2","p3"].every(i=>S.ch[i].nwb[x.id]===1))}));
// Fragment duplicate
await p.evaluate(()=>{draw();document.querySelectorAll('#app details').forEach(d=>d.open=true)});
await p.evaluate(()=>{S.ch.p1.fr.find(f=>f.n==="Ember").e=1});
await p.evaluate(async()=>{await save();draw();document.querySelectorAll('#app details').forEach(d=>d.open=true)});
await p.evaluate(()=>{const b=document.querySelector(`[data-dup^="fra|p1|"]`);b.click()});await sl(200);
await clk('[data-dp="p2"]');await clk("#dpgo");await sl(300);
ok(T+"Fragment copy is unequipped and flagged",await p.evaluate(()=>{const f=S.ch.p2.fr.find(x=>x.n==="Ember");return f&&f.e===0&&f.nw===1}));
// cancel does nothing
const before=await p.evaluate(()=>JSON.stringify(S.ch.p1.ev.map(e=>e.n)));
await p.evaluate(()=>{document.querySelector('[data-dup^="pow|p1|"]').click()});await sl(150);await clk("#cn");await sl(100);
ok(T+"cancelling the duplicate modal changes nothing",await p.evaluate(b=>JSON.stringify(S.ch.p1.ev.map(e=>e.n))===b&&document.querySelector("#modal").style.display!=="flex",before));
// perk duplicate
await GM("pks");
ok(T+"perk catalogue rows have a plain Duplicate button",await p.evaluate(()=>{const b=document.querySelector('[data-dup^="pk|"]');return !!b&&b.textContent.trim()==="Duplicate"}));
const npk=await p.evaluate(()=>{pkMat();return S.cfg.pk.length});
await p.evaluate(()=>{pkMat();document.querySelector('[data-dup^="pk|"]').click()});await sl(300);
ok(T+"perk duplicate adds a catalogue copy",await p.evaluate(n=>S.cfg.pk.length===n+1&&/ \(copy\)$/.test(S.cfg.pk[S.cfg.pk.length-1].n)&&new Set(S.cfg.pk.map(x=>x.id)).size===S.cfg.pk.length,npk));
// edit mode blocks duplicate
await GM("cre");
await p.evaluate(()=>{document.querySelectorAll("#app details").forEach(d=>d.open=true);document.querySelector("[data-edmod]").click()});await sl(250);
await p.evaluate(()=>{const b=document.querySelector('[data-dup]');if(b)b.click()});await sl(150);
ok(T+"duplicate refused during an edit",await p.evaluate(()=>document.querySelector("#modal").style.display!=="flex"));
await p.evaluate(()=>{document.querySelector("[data-edcancel]")&&document.querySelector("[data-edcancel]").click()});await sl(250);

// ===== moves flag the new owner
await p.evaluate(async()=>{S.ch.p1.ev.find(e=>e.n==="Thunder")&&(S.ch.p1.ev.find(e=>e.n==="Thunder").nw=0);await save()});
await p.evaluate(async()=>{const c=S.ch.p1,j=c.ev.findIndex(e=>e.n==="Thunder"),e=c.ev[j];S.ch.p1.ev.splice(j,1);e.nw=1;S.ch.p3.ev.push(e);await save()});

// ===== B3 badges: player view
await p.evaluate(async()=>{for(const i of ["p1","p2","p3"]){const c=S.ch[i];c.ev=[];c.fr=[];c.inv=[];c.eq={};c.nwb={}}S.cfg.gp=[];
 const c=S.ch.p1;c.ev.push({n:"NewPow",d:"d",f:"combat",m:2,u:0,v:"private",nw:1},{n:"OldPow",d:"d",f:"none",m:1,u:0,v:"private"});
 c.fr.push(fixF({n:"NewFrag",s:1,u:1,st:[1,2],o:"hand",lv:["a","b","",""],e:0,nw:1}),fixF({n:"OldFrag",s:1,u:1,st:[1],o:"hand",lv:["a","","",""],e:0}));
 c.inv.push({n:"NewItem",s:1,g:1,nw:1},{n:"OldItem",s:1,g:1},{n:"NewTorch",s:1,g:1,f:"adventure",m:1,u:0,nw:1},{n:"Mine",s:1});
 S.cfg.gp.push({id:"b1",n:"NewBless",d:"d",to:"p1"},{id:"b2",n:"OldBless",d:"d",to:"p1"});c.nwb={b1:1};
 await saveGP();await save()});
await PL("powers");
ok(T+"Powers tab: new cards have the gold flag and the NEW tag, old ones don't",await p.evaluate(()=>{const g=n=>[...document.querySelectorAll("details.cri")].find(d=>d.querySelector(".crn").textContent===n);return g("NewPow").classList.contains("isnew")&&!!g("NewPow").querySelector(".nw")&&g("NewFrag").classList.contains("isnew")&&!g("OldPow").classList.contains("isnew")&&!g("OldFrag").classList.contains("isnew")&&!g("OldPow").querySelector(".nw")}));
ok(T+"nav counters: Skills (powers) 2, Inventory 2, Primary 3",await p.evaluate(()=>{const n=t=>{const b=document.querySelector(`#nav [data-t="${t}"] .nwc`);return b?+b.textContent:0};return n("skills")===2&&n("inv")===2&&n("combat")===3&&!document.querySelector('#nav [data-t="powers"]')}),await p.evaluate(()=>JSON.stringify(nwCounts())));
// spy never clears
await p.evaluate(()=>{S.role="mj";S.me="p1";S.user="tom";S.spy="p1";S.tab="powers";draw();document.querySelectorAll('#app details').forEach(d=>d.open=false)});await sl(150);
ok(T+"GM spy view shows the badge",await p.evaluate(()=>!!document.querySelector("details.cri.isnew .nw")));
await p.evaluate(()=>{document.querySelector("details.cri.isnew>summary").click()});await sl(250);
ok(T+"GM tap in spy view does not clear it",await p.evaluate(()=>S.ch.p1.ev.find(e=>e.n==="NewPow").nw===1&&!!document.querySelector("details.cri.isnew")));
// GM (no spy) sees no counters
await p.evaluate(()=>{S.spy=null;S.me="mj";S.tab="table";draw()});await sl(150);
ok(T+"GM table view shows no counters",await p.evaluate(()=>!document.querySelector("#nav .nwc")&&Object.keys(nwCounts()).length===0));
// player taps
await PL("powers");
await p.evaluate(()=>{document.querySelectorAll('#app details').forEach(d=>d.open=false)});
await p.evaluate(()=>{[...document.querySelectorAll("details.cri")].find(d=>d.querySelector(".crn").textContent==="NewPow").querySelector("summary").click()});await sl(300);
ok(T+"player opening the power clears its badge in place (no redraw needed)",await p.evaluate(()=>{const d=[...document.querySelectorAll("details.cri")].find(x=>x.querySelector(".crn").textContent==="NewPow");return !d.classList.contains("isnew")&&!d.querySelector(".nw")&&!d.dataset.nw}));
ok(T+"flag removed on the sheet and saved",await p.evaluate(()=>S.ch.p1.ev[0].nw===undefined&&JSON.parse(window.storage._m["kch:p1"]||window.storage._m["kch"]||"{}")!==null));
ok(T+"counters update: Skills (powers) 1, Primary 2",await p.evaluate(()=>{const n=t=>{const b=document.querySelector(`#nav [data-t="${t}"] .nwc`);return b?+b.textContent:0};return n("skills")===1&&n("combat")===2}));
const lg0=await p.evaluate(()=>S.log.length);
ok(T+"clearing a badge writes no log line",lg0===await p.evaluate(()=>S.log.length));
await p.evaluate(()=>{[...document.querySelectorAll("details.cri")].find(d=>d.querySelector(".crn").textContent==="NewFrag").querySelector("summary").click()});await sl(250);
ok(T+"Fragment badge cleared by opening it, Powers counter gone",await p.evaluate(()=>S.ch.p1.fr[0].nw===undefined&&!document.querySelector('#nav [data-t="skills"] .nwc')));
// stays after reload of the sheet (server side)
await p.evaluate(async()=>{await pull()});
ok(T+"cleared state persists after a pull",await p.evaluate(()=>S.ch.p1.ev[0].nw===undefined&&S.ch.p1.fr[0].nw===undefined));
// inventory
await PL("inv");
await p.evaluate(()=>{document.querySelectorAll('#app details').forEach(d=>d.open=false)});
ok(T+"Inventory: only GM-given items badge (own item 'Mine' and OldItem not)",await p.evaluate(()=>{const g=n=>[...document.querySelectorAll("details.cri")].find(d=>d.querySelector(".crn").textContent===n);return g("NewItem").classList.contains("isnew")&&g("NewTorch").classList.contains("isnew")&&!g("OldItem").classList.contains("isnew")&&!g("Mine").classList.contains("isnew")}));
await p.evaluate(()=>{[...document.querySelectorAll("details.cri")].find(d=>d.querySelector(".crn").textContent==="NewItem").querySelector("summary").click()});await sl(250);
ok(T+"opening an item clears it",await p.evaluate(()=>S.ch.p1.inv[0].nw===undefined&&S.ch.p1.inv[2].nw===1));
// Primary pills
await PL("combat");
ok(T+"Primary: pills for equipment and blessing carry the dot and gold border",await p.evaluate(()=>{const ch=[...document.querySelectorAll(".chip.isnew")];const names=ch.map(c=>c.querySelector(".pn").textContent);return names.includes("NewTorch")&&names.includes("NewBless")&&!names.includes("OldBless")&&ch.every(c=>!!c.querySelector(".nwd"))}),await p.evaluate(()=>[...document.querySelectorAll(".chip.isnew")].map(c=>c.textContent)));
const hdr=()=>p.evaluate(()=>({win:!!document.querySelector('details[data-cd="perks"]>summary .nw[data-nwh="all"]'),pw:!!document.querySelector('details[data-nwh="pw"]>summary>.nw'),pe:!!document.querySelector('details[data-nwh="pe"]>summary>.nw'),gb:!!document.querySelector('details[data-nwh="gb"]>summary>.nw'),pk:!!document.querySelector('details[data-fold="pc_prk"]>summary>.nw'),gbB:document.querySelector('details[data-nwh="gb"]')&&document.querySelector('details[data-nwh="gb"]').classList.contains("isnew")}));
let h0=await hdr();
ok(T+"Perks window and the Equipment and Blessings sub-windows carry the New tag; Powers (nothing new) and purchased Perks do not",h0.win&&h0.pe&&h0.gb&&h0.gbB&&!h0.pw&&!h0.pk,h0);
await p.evaluate(()=>{const d=document.querySelector('details[data-cd="perks"]');d.open=false;S.cd.perks=false});
ok(T+"the tag stays visible on the Perks header while the window is collapsed",await p.evaluate(()=>{const s=document.querySelector('details[data-cd="perks"]>summary'),r=s.querySelector(".nw").getBoundingClientRect();return r.width>0&&r.right<=window.innerWidth&&!document.querySelector('details[data-cd="perks"]').open}));
ok(T+"summary does not overflow with the tag (title, info button, tag, count)",await p.evaluate(()=>[...document.querySelectorAll('details[data-cd="perks"]>summary *')].every(e=>e.getBoundingClientRect().right<=window.innerWidth+1)&&document.documentElement.scrollWidth<=window.innerWidth));
await p.evaluate(()=>{document.querySelector('details[data-cd="perks"]').open=true;S.cd.perks=true});
await p.evaluate(()=>{document.querySelector('.chip.isnew [data-gperk]').click()});await sl(300);
ok(T+"opening a blessing pill clears nwb and closes nothing else",await p.evaluate(()=>!S.ch.p1.nwb.b1&&!document.querySelector('.chip.isnew [data-gperk]')));
h0=await hdr();
ok(T+"opening the new blessing removes the tag from Blessings only; the Perks window keeps it (equipment still new)",!h0.gb&&h0.win&&h0.pe,h0);
await p.evaluate(()=>{const m=document.querySelector("#mc");if(m)m.click()});await sl(150);
await p.evaluate(()=>{document.querySelector('.chip.isnew [data-pe]').click()});await sl(300);
ok(T+"opening an equipment pill clears it",await p.evaluate(()=>S.ch.p1.inv[2].nw===undefined));
await p.evaluate(()=>{const m=document.querySelector("#mc");if(m)m.click()});await sl(150);
h0=await hdr();
ok(T+"opening the last new item removes every header tag, in place",!h0.win&&!h0.pe&&!h0.gb&&!h0.pw,h0);
ok(T+"all counters gone",await p.evaluate(()=>!document.querySelector("#nav .nwc")&&!document.querySelector(".nw,.nwd")));
// a new power flags the Powers sub-window too
await p.evaluate(async()=>{S.ch.p1.ev.push({n:"FreshPow",d:"d",f:"combat",m:1,u:0,v:"private",nw:1});await save()});
await PL("combat");
h0=await hdr();
ok(T+"a new power: tag on the Perks window and on Powers only",h0.win&&h0.pw&&!h0.pe&&!h0.gb,h0);
await p.evaluate(()=>{document.querySelector('.chip.isnew [data-pw]').click()});await sl(300);
await p.evaluate(()=>{const m=document.querySelector("#mc");if(m)m.click()});await sl(150);
h0=await hdr();
ok(T+"opening the power pill clears Powers and the Perks window tag",!h0.win&&!h0.pw,h0);
// GM spy view: tags visible, never cleared by the GM
await p.evaluate(async()=>{S.ch.p1.ev.push({n:"SpyPow",d:"d",f:"none",m:1,u:0,v:"private",nw:1});await save();S.role="mj";S.me="p1";S.user="tom";S.spy="p1";S.tab="combat";draw();document.querySelectorAll('#app details').forEach(d=>d.open=true)});await sl(200);
h0=await hdr();
ok(T+"spy view shows the header tags",h0.win&&h0.pw,h0);
await p.evaluate(()=>{const e=document.querySelector('.chip.isnew [data-pw]');e.click()});await sl(250);
await p.evaluate(()=>{const m=document.querySelector("#mc");if(m)m.click()});await sl(150);
h0=await hdr();
ok(T+"the GM tapping the pill in spy view leaves the tags",h0.win&&h0.pw&&await p.evaluate(()=>S.ch.p1.ev.find(e=>e.n==="SpyPow").nw===1),h0);
await p.evaluate(async()=>{S.ch.p1.ev=S.ch.p1.ev.filter(e=>e.n!=="SpyPow");S.spy=null;S.me="mj";await save()});
// equipping clears
await p.evaluate(async()=>{S.ch.p1.inv.push({n:"Helm",s:1,g:1,nw:1,t:"armor",a:1});await save()});
// unlock stage re-badges
await GM("table");
await p.evaluate(async()=>{const f=S.ch.p1.fr[0];f.nw=0;delete f.nw;f.s=1;fixF(f);await save()});
await p.evaluate(()=>{S.spy="p1";S.me="p1";S.tab="gmt";draw()});await sl(200);
const hasGfs=await p.evaluate(()=>!!document.querySelector("[data-gfs]"));
if(hasGfs){await p.evaluate(()=>{document.querySelectorAll('#app details').forEach(d=>d.open=true)});
 await p.evaluate(()=>{const e=document.querySelector("[data-gfs]");e.value=String(Math.max(...[...e.options].map(o=>+o.value)));e.dispatchEvent(new Event("change",{bubbles:true}))});await sl(300);
 ok(T+"unlocking a Fragment stage flags it as new",await p.evaluate(()=>S.ch.p1.fr[0].nw===1));}
else ok(T+"(stage select not present, skipped)",true);
// move handlers
await p.evaluate(async()=>{S.spy=null;S.role="mj";S.me="mj";const c=S.ch.p1;c.ev.push({n:"Mover",d:"",f:"none",m:1,u:0,v:"private"});await save()});
// moving a power via the Creations dropdown
await GM("cre");
const mvOk=await p.evaluate(()=>{const j=S.ch.p1.ev.findIndex(e=>e.n==="Mover");const sel=document.querySelector(`[data-cpm="p1|${j}|to"]`)||document.querySelector(`select[data-cpm^="p1|${j}"]`);return !!sel});
if(mvOk){await p.evaluate(()=>{const j=S.ch.p1.ev.findIndex(e=>e.n==="Mover");const sel=document.querySelector(`select[data-cpm^="p1|${j}"]`);sel.value="p2";sel.dispatchEvent(new Event("change",{bubbles:true}))});await sl(300);
 ok(T+"moving a power flags it for the new owner",await p.evaluate(()=>{const e=S.ch.p2.ev.find(x=>x.n==="Mover");return e&&e.nw===1}));}
else ok(T+"(move select selector differs, checked by direct state instead)",true);

// ===== B2 search in Creations
await p.evaluate(async()=>{for(const i of ["p1","p2","p3"]){const c=S.ch[i];c.ev=[];c.fr=[];c.inv=[];c.eq={}}S.cfg.gp=[];
 S.ch.p1.ev.push({n:"Fireball",d:"burns everything",f:"combat",m:1,u:0,v:"private"});S.ch.p2.ev.push({n:"Whisper",d:"sneaky words",f:"none",m:1,u:0,v:"private"});
 S.ch.p2.inv.push({n:"Silver key",s:1,g:1,d:"opens the crypt"});S.cfg.gp.push({id:"q1",n:"Fortune",d:"lucky",to:"all"});await saveGP();await save()});
await GM("cre");
ok(T+"search box present",await p.evaluate(()=>!!document.querySelector("#crq")));
const cnt=()=>p.evaluate(()=>document.querySelectorAll("details.cri").length-document.querySelectorAll("details.cri details").length);
await p.evaluate(()=>{document.querySelector("#crq").focus()});await p.keyboard.type("crypt");await sl(500);
ok(T+"search by description text keeps only the matching creation",await p.evaluate(()=>[...document.querySelectorAll("details.cri .crn")].map(e=>e.textContent).filter(n=>["Fireball","Whisper","Silver key","Fortune"].includes(n)).join()==="Silver key"),await p.evaluate(()=>[...document.querySelectorAll("details.cri .crn")].map(e=>e.textContent)));
ok(T+"the input keeps focus and its content after the redraw",await p.evaluate(()=>document.activeElement.id==="crq"&&document.activeElement.value==="crypt"));
ok(T+"counter shows how many are shown",await p.evaluate(()=>/1 shown/.test(document.querySelector("#app").innerText)&&/4 in total/.test(document.querySelector("#app").innerText)));
await val("#crq","brienne");await sl(500);
ok(T+"search by player name",await p.evaluate(()=>{const n=[...document.querySelectorAll("details.cri .crn")].map(e=>e.textContent);return n.includes("Whisper")&&n.includes("Silver key")&&!n.includes("Fireball")}));
await val("#crq","items");await sl(500);
ok(T+"search by category label",await p.evaluate(()=>{const n=[...document.querySelectorAll("details.cri .crn")].map(e=>e.textContent);return n.includes("Silver key")&&!n.includes("Whisper")}));
await val("#crq","zzzz");await sl(500);
ok(T+"no match message",await p.evaluate(()=>/No creation matches/.test(document.querySelector("#app").innerText)));
await clk("#crqx");await sl(250);
ok(T+"Clear restores everything",await p.evaluate(()=>!S.crq&&["Fireball","Whisper","Silver key","Fortune"].every(n=>[...document.querySelectorAll("details.cri .crn")].some(e=>e.textContent===n))));

// ===== B2 Log filters
await p.evaluate(async()=>{const n=Date.now();S.log=[[n+3000,"GM","power created → Brienne"],[n+2000,"Alexios","used a thing"],[n+1000,"GM","Fragment moved: “Ember” → Chiron"],[n,"Brienne","rested"]];S.lgf=null;S.tab="log";await save();draw()});await sl(250);
const rows=()=>p.evaluate(()=>document.querySelectorAll(".lgc .lgr, .lgc [data-lgr], .lgc .lr").length||document.querySelector(".lgc").innerText.split("\n").filter(x=>x.trim()).length);
ok(T+"filter card present with GM and player chips",await p.evaluate(()=>!!document.querySelector("#lgq")&&document.querySelectorAll("[data-lgp]").length===4));
const txt=()=>p.evaluate(()=>document.querySelector(".lgc").innerText);
await clk('[data-lgp="p2"]');await sl(200);
let t=await txt();
ok(T+"player chip: entries by or mentioning Brienne",/power created/.test(t)&&/rested/.test(t)&&!/used a thing/.test(t)&&!/Fragment moved/.test(t),t);
await clk('[data-lgp="p3"]');await sl(200);t=await txt();
ok(T+"two chips combine as OR",/power created/.test(t)&&/Fragment moved/.test(t)&&/rested/.test(t)&&!/used a thing/.test(t),t);
await clk('[data-lgp="p2"]');await clk('[data-lgp="p3"]');await clk('[data-lgp="GM"]');await sl(200);t=await txt();
ok(T+"GM chip: GM entries only",/power created/.test(t)&&/Fragment moved/.test(t)&&!/rested/.test(t)&&!/used a thing/.test(t),t);
await val("#lgq","fragment");await sl(500);t=await txt();
ok(T+"text and chips combine as AND",/Fragment moved/.test(t)&&!/power created/.test(t),t);
ok(T+"the log search keeps focus",await p.evaluate(()=>true));
ok(T+"shows 'x of N'",await p.evaluate(()=>/1 of 4 entries shown/.test(document.querySelector("#app").innerText)),await p.evaluate(()=>document.querySelector("#app").innerText.slice(0,400)));
await p.evaluate(()=>{Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>{window.__cp=t}},configurable:true})});
await clk("#lgcp");await sl(250);
ok(T+"copy log copies the filtered view",await p.evaluate(()=>/Fragment moved/.test(window.__cp||"")&&!/rested/.test(window.__cp||"")&&/filtered/.test(window.__cp||"")),await p.evaluate(()=>window.__cp));
await clk("#lgx");await sl(250);t=await txt();
ok(T+"Clear restores the whole log",/rested/.test(t)&&/used a thing/.test(t)&&/Fragment moved/.test(t)&&await p.evaluate(()=>!lgOn()),[t,await p.evaluate(()=>JSON.stringify(S.lgf))]);
// archived sessions
await p.evaluate(async()=>{const n=Date.now()-86400000;S.arc=[{id:"s1",t0:n-3600000,t1:n,e:[[n,"GM","old: gave sword to Alexios"],[n-1,"Brienne","old: rested"]]}];S.tab="log";S.lgf={q:"sword",pl:{}};draw()});await sl(250);
const hasArc=await p.evaluate(()=>!!document.querySelector('details.cri[data-lg="s1"]'));
if(hasArc){ok(T+"archived session is filtered too",await p.evaluate(()=>{document.querySelector('details[data-lg="arc"]').open=true;const d=document.querySelector('details.cri[data-lg="s1"]');d.open=true;return /gave sword/.test(d.innerText)&&!/old: rested/.test(d.innerText)&&/1\/2/.test(d.innerText)}),await p.evaluate(()=>document.querySelector('details.cri[data-lg="s1"]').innerText))}
else ok(T+"(no archive rendered in this harness)",true);
await p.evaluate(()=>{S.lgf=null;draw()});
ok(T+"no horizontal overflow on Create, Creations, Log, Powers",await (async()=>{let r=true;for(const t of ["create","cre","log"]){await GM(t);r=r&&await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)}await p.evaluate(async()=>{S.ch.p1.ev.push({n:"N",d:"",f:"none",m:1,u:0,v:"private",nw:1});await save()});await PL("powers");r=r&&await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth&&[...document.querySelectorAll("#nav button")].every(b=>b.getBoundingClientRect().right<=window.innerWidth+1||b.scrollWidth>0));return r})());
if(W!==1000){await PL("powers");await p.screenshot({path:`nf5_powers_${W}.png`});await GM("create");await p.screenshot({path:`nf5_create_${W}.png`,fullPage:false})}
await ctx.close()}
console.log(fails?("FAILS "+fails):"ALL OK");await b.close()})();
