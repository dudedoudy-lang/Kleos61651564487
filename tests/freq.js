const {chromium}=require('playwright');const {mod,sv,cx}=require('./edh.js');
(async()=>{const b=await chromium.launch();let fails=0;
const ok=(n,c,x)=>{console.log((c?"PASS ":"FAIL ")+n+(c?"":" "+JSON.stringify(x)));if(!c)fails++};
for(const W of [320,390,1000]){
const p=await b.newPage({viewport:{width:W,height:900}});
await p.addInitScript(()=>{const m={};window.storage={get:async k=>m[k]?{value:m[k]}:Promise.reject(new Error('none')),set:async(k,v)=>{m[k]=v}}});
p.on('pageerror',e=>{fails++;console.log('PAGEERR',e.message)});
await p.addInitScript(require('./openall.js'));await p.goto(require('./paths.js').HTML_URL);await p.waitForTimeout(300);
await p.fill('#gu','tom');await p.fill('#g1','gmpassword1');await p.fill('#g2','gmpassword1');await p.click('#ggo');await p.waitForTimeout(250);
await p.evaluate(async()=>{ACC.u.x={id:'p1',h:'x',must:0,off:0};await saveAcc()});
const T=W+" ";
await p.evaluate(async()=>{S.ch.p1.name="Alexios";S.ch.p2.name="Brienne";S.user="x";S.role="mj";S.me="mj";S.spy=null;S.tab="create";await save();draw()});await p.waitForTimeout(150);
// ---- Create tab folds
ok(T+"Create tab: six sub-tabs (one per type, then Creations), no dropdown wrappers",await p.$$eval('#app .subt button',x=>x.length)===6&&await p.$$eval('#app>details.cdd',x=>x.length)===0);
await p.click('[data-sub="crt|bls"]');await p.waitForTimeout(100);
ok(T+"choosing a sub-tab is remembered",await p.evaluate(()=>JSON.parse(localStorage.getItem("kleos_ui_sub")||"{}").crt==="bls"));
// perk with frequency (whole table), perk without (p1 only)
await p.fill('#gkn','Blessing of Athena');await p.fill('#gkd','Reroll one die.');await p.selectOption('#gkf','day');await p.fill('#gkm','2');await p.click('#gkok');await p.waitForTimeout(250);
ok(T+"perk created with frequency per day x2",await p.evaluate(()=>S.cfg.gp[0].f==="day"&&S.cfg.gp[0].m===2&&S.cfg.gp[0].to==="all"));
ok(T+"the sub-tab stays on Blessing after creating",await p.$eval('#app .subt .on',d=>d.textContent==="Blessing"));
await p.fill('#gkn','Pact of Ares');await p.selectOption('#gkt','p1');await p.click('#gkok');await p.waitForTimeout(250);
ok(T+"perk without frequency has no f/m",await p.evaluate(()=>S.cfg.gp[1].f===undefined&&S.cfg.gp[1].m===undefined));
// items
await p.click('[data-sub="crt|itm"]');await p.fill('#gn','Aegis');await p.fill('#gd','A bronze shield.');await p.selectOption('#gf','combat');await p.fill('#gm','1');await p.selectOption('#gp','p1');await p.click('#gok');await p.waitForTimeout(250);
await p.fill('#gn','Rope');await p.selectOption('#gp','p1');await p.click('#gok');await p.waitForTimeout(250);
const inv=await p.evaluate(()=>S.ch.p1.inv.map(x=>[x.n,x.f||null,x.m||null,x.u===undefined?null:x.u]));
ok(T+"item with frequency stored; item without has none",JSON.stringify(inv)==='[["Aegis","combat",1,0],["Rope",null,null,null]]',inv);
// powers
await p.evaluate(async()=>{const c=S.ch.p1;c.ev.push({n:"Divine Sight",d:"See the truth.",f:"none",m:1,u:0,v:"private"},{n:"Thunder",d:"A bolt.",f:"combat",m:3,u:0,v:"private"});await save()});
// ---- Primary > Perks (player)
await p.evaluate(()=>{S.role="player";S.me="p1";S.spy=null;S.tab="combat";S.cd.perks=true;draw()});await p.waitForTimeout(200);
ok(T+"3 categories in Perks (Powers, Equipment, Blessings), open by default",await p.$$eval('details[data-cd="perks"] details.cri',x=>x.length)===3&&await p.$$eval('details[data-cd="perks"] details.cri[open]',x=>x.length)===3);
const sums=await p.$$eval('details[data-cd="perks"] details.cri>summary',x=>x.map(e=>{const c=e.cloneNode(true);c.querySelectorAll('.nw').forEach(n=>n.remove());return c.textContent.replace(/\s+/g," ").trim()}));
ok(T+"titles and counters",JSON.stringify(sums)==='["Powers2","Equipment1","Blessings2"]',sums);
ok(T+"outer counter = 5",await p.$eval('details[data-cd="perks"]>summary .pkn',e=>e.textContent.trim())==="5");
const ct=await p.innerText('#app');
ok(T+"unlimited power shown in Primary",ct.includes("Divine Sight")&&ct.includes("Thunder"));
ok(T+"item with frequency shown, item without frequency NOT",ct.includes("Aegis")&&!ct.includes("Rope"));
ok(T+"all elements are pills (no tick boxes in the list)",await p.$$eval('details[data-cd="perks"] .chip',x=>x.length)===5&&await p.$$eval('details[data-cd="perks"] [data-iu],details[data-cd="perks"] [data-u],details[data-cd="perks"] [data-gu]',x=>x.length)===0);
ok(T+"counters in pills: Thunder 3/3, Aegis 1/1, unlimited has none",await p.evaluate(()=>{const t=n=>[...document.querySelectorAll('details[data-cd="perks"] .chip')].find(c=>c.innerText.includes(n)).innerText.replace(/\s+/g,' ');return /3\/3/.test(t("Thunder"))&&/1\/1/.test(t("Aegis"))&&!/\//.test(t("Divine Sight"))}));
// ---- ticks inside the pill window, synchronised
await p.click('[data-pe="inv|0"]');await p.waitForTimeout(200);
ok(T+"item pill opens a window with the tick box",await p.evaluate(()=>$("#modal").style.display==="flex")&&await p.$$eval('#modal [data-wt]',x=>x.length)===1);
await p.click('#modal [data-wt="0"]');await p.waitForTimeout(250);
ok(T+"item tick from the pill window",await p.evaluate(()=>S.ch.p1.inv[0].u)===1&&await p.$eval('#modal [data-wt="0"]',e=>e.classList.contains("on"))&&/0\/1/.test(await p.innerText('details[data-cd="perks"]')));
await p.click('#mc');await p.waitForTimeout(150);
await p.evaluate(()=>{S.tab="inv";draw();document.querySelectorAll("#app details.cri").forEach(d=>d.open=true)});await p.waitForTimeout(150);
ok(T+"same tick shown in Inventory",await p.$eval('[data-iu="inv|0|0"]',e=>e.classList.contains("on")));
await p.click('[data-iu="inv|0|0"]');await p.waitForTimeout(200);
ok(T+"untick from Inventory",await p.evaluate(()=>S.ch.p1.inv[0].u)===0);
await p.evaluate(()=>{S.tab="combat";draw()});await p.waitForTimeout(150);
ok(T+"synced back in Primary (1/1)",/1\/1/.test(await p.innerText('details[data-cd="perks"]')));
await p.click('[data-pw="1"]');await p.waitForTimeout(200);await p.click('#modal [data-wt="0"]');await p.waitForTimeout(250);await p.click('#mc');await p.waitForTimeout(150);
await p.evaluate(()=>{S.tab="powers";draw();document.querySelectorAll("#app details.cri").forEach(d=>d.open=true)});await p.waitForTimeout(150);
ok(T+"power tick (pill window) synced to Powers tab",await p.$eval('[data-u="1|0"]',e=>e.classList.contains("on"))&&await p.evaluate(()=>S.ch.p1.ev[1].u)===1);
await p.evaluate(()=>{S.tab="combat";draw()});await p.waitForTimeout(150);
const gid=await p.evaluate(()=>S.cfg.gp[0].id);
await p.click(`[data-gperk="${gid}"]`);await p.waitForTimeout(200);await p.click('#modal [data-wt="0"]');await p.waitForTimeout(250);await p.click('#modal [data-wt="1"]');await p.waitForTimeout(250);await p.click('#mc');await p.waitForTimeout(150);
ok(T+"table-wide blessing: usage is per player",await p.evaluate(g=>S.ch.p1.gu[g]===2&&S.ch.p2.gu[g]===undefined,gid));
ok(T+"blessing pill shows 0/2",/0\/2/.test(await p.innerText('details[data-cd="perks"]')));
// ---- rest rules (GM table buttons)
const rest=async k=>{await p.evaluate(()=>{S.role="mj";S.me="mj";S.spy=null;S.tab="table";draw()});await p.waitForTimeout(150);await p.click('[data-rtall]');await p.click(`[data-r="${k}"]`);await p.waitForTimeout(300)};
const st=()=>p.evaluate(g=>({aeg:S.ch.p1.inv[0].u,thu:S.ch.p1.ev[1].u,sight:S.ch.p1.ev[0].u,bl:S.ch.p1.gu[g]||0}),gid);
const setS=(a,t,s,bl)=>p.evaluate(([a,t,s,bl,g])=>{S.ch.p1.inv[0].u=a;S.ch.p1.ev[1].u=t;S.ch.p1.ev[0].u=s;if(bl)S.ch.p1.gu[g]=bl;else delete S.ch.p1.gu[g]},[a,t,s,bl,gid]);
await p.evaluate(async()=>{S.ch.p1.inv[0].m=1;S.ch.p1.ev[0].m=3;await save()});
await setS(1,2,2,2);await rest("combat");let r=await st();
ok(T+"end of combat: per-combat item and power reset, per-day perk kept",r.aeg===0&&r.thu===0&&r.sight===2&&r.bl===2,r);
await setS(1,2,2,2);await rest("long");r=await st();
ok(T+"long rest: per-combat and per-day reset, unlimited kept",r.aeg===0&&r.thu===0&&r.bl===0&&r.sight===2,r);
await setS(1,2,2,2);await rest("inter");r=await st();
ok(T+"interrupted rest: per-combat reset, per-day halved",r.aeg===0&&r.thu===0&&r.bl===1,r);
await p.evaluate(()=>{S.ch.p1.inv[0].f="adventure"});
await setS(1,2,2,2);await rest("adventure");r=await st();
ok(T+"new adventure: everything with a frequency reset, unlimited kept",r.aeg===0&&r.thu===0&&r.bl===0&&r.sight===2,r);
ok(T+"p2 unaffected / no errors in gu",await p.evaluate(()=>Object.keys(S.ch.p2.gu).length===0));
// ---- edit frequency in Creations
await p.evaluate(async()=>{S.ch.p1.inv[0].f="combat";S.ch.p1.inv[0].u=1;await save();S.tab="cre";draw()});await p.waitForTimeout(200);
await p.evaluate(()=>document.querySelectorAll("#app details").forEach(d=>d.open=true));await p.waitForTimeout(100);
await mod(p,'[data-ci="p1|inv|0|f"]');await p.selectOption('[data-ci="p1|inv|0|f"]','day');await p.waitForTimeout(250);
await p.fill('[data-ci="p1|inv|0|m"]','3');await p.press('[data-ci="p1|inv|0|m"]','Tab');await p.waitForTimeout(250);
ok(T+"item frequency edited in Creations (nature + number)",await p.evaluate(()=>S.ch.p1.inv[0].f==="day"&&S.ch.p1.inv[0].m===3&&S.ch.p1.inv[0].u===1));
await sv(p);
await p.evaluate(()=>document.querySelectorAll("#app details").forEach(d=>d.open=true));await p.waitForTimeout(100);
await mod(p,`[data-gk="${gid}|f"]`);await p.selectOption(`[data-gk="${gid}|f"]`,'combat');await p.waitForTimeout(250);
await p.fill(`[data-gk="${gid}|m"]`,'4');await p.press(`[data-gk="${gid}|m"]`,'Tab');await p.waitForTimeout(250);
ok(T+"perk frequency edited in Creations",await p.evaluate(()=>S.cfg.gp[0].f==="combat"&&S.cfg.gp[0].m===4));
await sv(p);
await p.evaluate(()=>document.querySelectorAll("#app details").forEach(d=>d.open=true));await p.waitForTimeout(100);
await mod(p,'[data-ci="p1|inv|0|f"]');await p.selectOption('[data-ci="p1|inv|0|f"]','none');await p.waitForTimeout(250);
ok(T+"removing the frequency strips the fields",await p.evaluate(()=>{const x=S.ch.p1.inv[0];return x.f===undefined&&x.m===undefined&&x.u===undefined}));
await sv(p);
await p.evaluate(()=>{S.role="player";S.me="p1";S.spy=null;S.tab="combat";draw()});await p.waitForTimeout(150);
const s2=await p.$$eval('details[data-cd="perks"] details.cri>summary',x=>x.map(e=>{const c=e.cloneNode(true);c.querySelectorAll('.nw').forEach(n=>n.remove());return c.textContent.replace(/\s+/g," ").trim()}));
ok(T+"item without frequency leaves the Equipment list",JSON.stringify(s2)==='["Powers2","Blessings2"]',s2);
// ---- removed sentences
ok(T+"Endurance window: 'At 0…' sentence removed",!(await p.innerText('#app')).includes("At 0: a Wound is ticked"));
await p.evaluate(()=>{uiGet("sub").sh="id";uiSet("sub");S.tab="sheet";draw()});await p.waitForTimeout(150);
ok(T+"origin: 'Chosen once…' removed",!(await p.innerText('#app')).includes("Chosen once")&&(await p.innerText('#app')).includes("Choose your Origin"));
// ---- Sheet tab dropdowns
await p.evaluate(()=>{S.tab="sheet";draw()});await p.waitForTimeout(150);
const sh=await p.$$eval('#app>details.cdd>summary',x=>x.map(e=>{const c=e.cloneNode(true);c.querySelectorAll('.nw').forEach(n=>n.remove());return c.textContent.replace(/\s+/g," ").trim()}));
ok(T+"Sheet/Identity: Name, the four text windows and Account are dropdowns, all closed",JSON.stringify(sh)==='["Name","Story","Goals","Friendships and bonds","Appearance","Account · x"]'&&await p.$$eval('#app>details.cdd[open]',x=>x.length)===0,sh);
await p.click('summary:has-text("Story")');await p.fill('textarea[data-f="bg.story"]','Born under a blue moon.');await p.press('textarea[data-f="bg.story"]','Tab');await p.waitForTimeout(250);
ok(T+"Sheet: typing inside a dropdown saves",await p.evaluate(()=>S.ch.p1.bg.story)==="Born under a blue moon.");
await p.evaluate(()=>draw());await p.waitForTimeout(100);
ok(T+"Sheet: open dropdown stays open after a redraw",await p.$eval('details[data-fold="sh_story"]',d=>d.open));
await p.click('summary:has-text("Name")');await p.fill('[data-f="name"]','Alexios II');await p.press('[data-f="name"]','Tab');await p.waitForTimeout(250);
ok(T+"Sheet: name edit works",await p.evaluate(()=>S.ch.p1.name)==="Alexios II");
// ---- other GM pages
await p.evaluate(()=>{S.role="mj";S.me="mj";S.spy=null;S.tab="acc";draw()});await p.waitForTimeout(150);
const ac=await p.$$eval('#app>details.cdd',x=>x.map(e=>[e.querySelector("summary").textContent.replace(/\s+/g," ").trim(),e.open]));
ok(T+"Accounts: dropdowns (lists + new account open, GM password closed)",ac.length>=3&&ac.find(a=>/New account/.test(a[0]))[1]&&!ac.find(a=>/My GM password/.test(a[0]))[1],ac);
if(await p.$('summary:has-text("Sheets without an account")')){await p.click('summary:has-text("Sheets without an account")');await p.waitForTimeout(150);await p.click('summary:has-text("Sheets without an account")');await p.waitForTimeout(150);
 ok(T+"Accounts: clicking a dropdown title never opens the delete-sheet popup",await p.evaluate(()=>getComputedStyle(document.querySelector("#modal")).display==="none"))}
await p.evaluate(()=>{S.tab="table";draw()});await p.waitForTimeout(150);
const np=await p.evaluate(()=>Object.keys(S.ch).length);
await p.click('[data-sh]');await p.waitForTimeout(150);
ok(T+"Table: the shard icon opens the window with one choice per player",await p.$$eval('#modal [data-shp]',x=>x.length)===np&&await p.evaluate(()=>getComputedStyle(document.querySelector("#modal")).display==="flex"));
await p.click('#shc');await p.waitForTimeout(100);
await p.evaluate(()=>{S.role="mj";S.me="p1";S.spy="p1";S.tab="gmt";draw()});await p.waitForTimeout(150);
ok(T+"GM tools tab: 7 dropdowns, closed",await p.$$eval('#app>details.cdd',x=>x.length)===7&&await p.$$eval('#app>details.cdd[open]',x=>x.length)===0);
// ---- no overflow with everything open
for(const [role,tab] of [["mj","create"],["mj","acc"],["mj","table"],["mj","gmt"],["player","combat"],["player","inv"],["player","sheet"],["player","skills"]]){
 await p.evaluate(([role,tab])=>{if(role==="mj"){S.role="mj";S.me=tab==="gmt"?"p1":"mj";S.spy=tab==="gmt"?"p1":null}else{S.role="player";S.me="p1";S.spy=null}S.tab=tab;S.cd.perks=true;draw();document.querySelectorAll("#app details").forEach(d=>d.open=true)},[role,tab]);await p.waitForTimeout(120);
 const ov=await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);ok(T+"no overflow "+role+"/"+tab,!ov);
}
if(W===390){await p.evaluate(()=>{S.role="player";S.me="p1";S.spy=null;S.tab="combat";S.cd.perks=true;draw();document.querySelectorAll('details[data-cd="perks"] details').forEach(d=>d.open=true)});await p.waitForTimeout(200);await p.evaluate(()=>document.querySelector('details[data-cd="perks"]').scrollIntoView());await p.screenshot({path:'freq_combat_390.png'});
 await p.evaluate(()=>{S.role="mj";S.me="mj";S.spy=null;S.tab="create";draw()});await p.waitForTimeout(150);await p.screenshot({path:'freq_create_390.png'})}
await p.close()}
console.log(fails?"FAILS "+fails:"ALL OK");await b.close()})();
