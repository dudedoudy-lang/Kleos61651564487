const {chromium}=require('playwright');const {mod,sv,cx}=require('./edh.js');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{const b=await chromium.launch();
for(const W of [320,390,1000]){
const ctx=await b.newContext({viewport:{width:W,height:900},deviceScaleFactor:1});const p=await ctx.newPage();
await p.addInitScript(()=>{const m={};window.storage={get:async k=>m[k]?{value:m[k]}:Promise.reject(new Error('none')),set:async(k,v)=>{m[k]=v}}});
await p.addInitScript(()=>{try{localStorage.setItem("kleos_ui_fd",JSON.stringify({gt_fra:1,gt_itm:1,gt_pow:1,gt_bls:1,gt_lock:1,gt_ab:1,gt_sh:1,cr_prk:1,cr_bls:1,cr_gp:1,pk_c0:1,pk_c1:1,pk_c2:1,pk_c3:1,sh_c0:1}))}catch(e){}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(require('./paths.js').HTML_URL);await p.waitForTimeout(400);
await p.fill('#gu','tom');await p.fill('#g1','gmpassword1');await p.fill('#g2','gmpassword1');await p.click('#ggo');await p.waitForTimeout(250);
const T='['+W+'] ';
const openAll=()=>p.evaluate(()=>document.querySelectorAll('#app details').forEach(d=>d.open=true));
const sleep=ms=>p.waitForTimeout(ms);
await p.evaluate(async()=>{ACC.u.x={id:'p1',h:'x',must:0,off:0};await saveAcc();S.cfg.spend=true;const c=S.ch.p1;c.name="Alexios";c.tot=60;
 c.ev.push({n:"Sight",d:"See the truth.",f:"none",m:1,u:0,v:"private"},{n:"Thunder",d:"A bolt.",f:"combat",m:3,u:0,v:"private"});
 c.eq.r={n:"Aegis",s:1,d:"A bronze shield.",f:"combat",m:1,u:0};
 c.inv.push({n:"Rope",s:1,d:"Hemp rope."},{n:"Lamp",s:1,d:"Gives light.",g:1,f:"day",m:2,u:0});
 S.cfg.gp=[{id:"b1",n:"Blessing of Athena",d:"Reroll one die.",to:"all",f:"day",m:2}];
 c.av.push("armleg","boucliers");c.spent=4;c.led.unshift({n:"L1",k:"pk",x:2,l:"Light armor",a:{id:"armleg"},t:"x"},{n:"L2",k:"pk",x:2,l:"Shield Mastery",a:{id:"boucliers"},t:"x"});c.arm=1;c.sd=1;
 await saveGP();await save()});
// ===== A. player: nav + Primary windows
await p.evaluate(()=>{S.user="x";S.role="player";S.me="p1";S.spy=null;S.tab="combat";S.cd.perks=true;S.cd.style=true;draw()});await sleep(250);
const nav=await p.$$eval('nav button',x=>x.map(e=>e.textContent.trim()));
ok(nav.includes('Primary')&&!nav.includes('Combat'),T+'tab renamed Combat → Primary '+nav.join('/'));
const st=await p.$$eval('details[data-cd="style"] details.cri',x=>({n:x.length,open:x.filter(d=>d.open).length}));
ok(st.n===await p.evaluate(()=>stylesOf(S.ch.p1).length)&&st.n>=1&&st.open===0,T+'each Combat Style is a closed dropdown ('+st.n+')');
await p.click('details[data-cd="style"] details.cri>summary');await sleep(150);
ok(await p.$eval('details[data-cd="style"] details.cri[open] select[data-st^="t:"]',e=>!!e),T+'style dropdown holds its weapon selector');
const sums=await p.$$eval('details[data-cd="perks"] details.cri>summary',x=>x.map(e=>e.textContent.replace(/\s+/g," ").trim()));
ok(JSON.stringify(sums)==='["Powers2","Equipment2","Perks2","Blessings1"]',T+'Perks window categories '+JSON.stringify(sums));
ok(await p.$$eval('details[data-cd="perks"] details.cri[open]',x=>x.length)===4,T+'categories open by default');
const pillTxt=n=>p.evaluate(n=>{const c=[...document.querySelectorAll('details[data-cd="perks"] .chip')].find(c=>c.innerText.toLowerCase().includes(n.toLowerCase()));return c?c.innerText.replace(/\s+/g,' ').trim():null},n);
ok(/3\/3/.test(await pillTxt('Thunder'))&&!/\d\/\d/.test(await pillTxt('Sight')),T+'power pill: Thunder 3/3, unlimited Sight no counter');
ok(/1\/1/.test(await pillTxt('Aegis')),T+'item pill: Aegis 1/1');
ok(/0\/2|2\/2/.test(await pillTxt('Athena')),T+'blessing pill with counter');
const lightName=await p.evaluate(()=>AV.find(a=>a[0]==="armleg")[1]);
ok(!!(await pillTxt(lightName)),T+'purchased perk is a pill');
// single-use perk quick toggle
const frq=await p.evaluate(()=>AV.find(a=>a[0]==="boucliers"));
ok(/1\/1/.test(await pillTxt(frq[1])===null?"":await pillTxt(frq[1]))||frq[4]==="","T"+'perk counter present when it has a frequency ('+(frq[4]||'none')+')');
// window opens, doesn't unfold
await p.click('[data-pw="1"]');await sleep(200);
ok(await p.evaluate(()=>$("#modal").style.display==="flex")&&/A bolt/.test(await p.innerText('#modal'))&&await p.$$eval('#modal [data-wt]',x=>x.length)===3,T+'power pill opens a window (3 tick boxes)');
await p.click('#modal [data-wt="0"]');await sleep(200);await p.click('#modal [data-wt="1"]');await sleep(250);
ok(await p.evaluate(()=>S.ch.p1.ev[1].u)===2&&/1\/3/.test(await pillTxt('Thunder')),T+'ticks in the window update the pill (1/3 left)');
await p.click('#modal [data-wt="1"]');await sleep(250);
ok(await p.evaluate(()=>S.ch.p1.ev[1].u)===1,T+'untick lowers usage');
await p.click('#mc');await sleep(150);
await p.click('[data-pw="0"]');await sleep(200);
ok(await p.$$eval('#modal [data-wt]',x=>x.length)===0&&/See the truth/.test(await p.innerText('#modal')),T+'unlimited power: window without tick boxes');
await p.click('#mc');await sleep(150);
await p.click(`[data-perk="armleg"]`);await sleep(200);
ok(await p.evaluate(()=>$("#modal").style.display==="flex"),T+'perk pill opens its window');await p.click('#mc');await sleep(150);
await p.screenshot({path:`nf2_primary_${W}.png`,fullPage:true});
// ===== B. skills
await p.evaluate(()=>{S.tab="skills";draw()});await sleep(200);
const sk=await p.$$eval('#app details.cri[data-fold^="sk_"]',x=>({n:x.length,open:x.filter(d=>d.open).length,t:x.map(d=>d.querySelector('summary').innerText.replace(/\s+/g,' ').toUpperCase())}));
ok(sk.n===6&&sk.open===0&&/STRENGTH/.test(sk.t[0])&&/DICE/.test(sk.t[0]),T+'6 abilities = 6 closed dropdowns showing dice '+sk.t[0]);
await p.click('#app details.cri>summary');await sleep(150);
ok(await p.$$eval('#app details.cri[open] [data-sy]',x=>x.length)>0||await p.$$eval('#app details.cri[open] .sd',x=>x.length)>0,T+'opened skill shows its sub-domains');
// ===== C. inventory
await p.evaluate(()=>{S.tab="inv";draw()});await sleep(200);
const iv=await p.$$eval('#app details.cri',x=>x.map(d=>d.querySelector('summary').innerText.replace(/\s+/g,' ').toLowerCase()));
ok(iv.length===3&&iv.some(t=>/right hand/.test(t)&&/aegis/.test(t))&&iv.some(t=>/rope/.test(t))&&iv.some(t=>/lamp/.test(t)),T+'worn + backpack items are dropdowns '+iv.length);
ok(await p.$$eval('#app details.cri[open]',x=>x.length)===0,T+'closed by default');
ok((await p.innerText('#app')).includes('— empty —'),T+'empty slots stay plain rows');
await openAll();await sleep(100);
ok(/Gives light/.test(await p.innerText('#app'))&&/Hemp rope/.test(await p.innerText('#app')),T+'description inside the dropdown');
await p.click('[data-iu="inv|1|0"]');await sleep(250);
ok(await p.evaluate(()=>S.ch.p1.inv[1].u)===1,T+'tick inside the item dropdown');
await p.selectOption('[data-ie="0"]','l');await sleep(300);
ok(await p.evaluate(()=>S.ch.p1.eq.l&&S.ch.p1.eq.l.n==="Rope"&&S.ch.p1.inv.length===1),T+'equip from the dropdown moves the item to Left hand');
await openAll();await p.click('[data-uq="l"]');await sleep(300);
ok(await p.evaluate(()=>!S.ch.p1.eq.l&&S.ch.p1.inv.some(x=>x.n==="Rope")),T+'unequip from the dropdown');
await p.screenshot({path:`nf2_inv_${W}.png`,fullPage:true});
// ===== D. live view GM tab
await p.evaluate(async()=>{S.role="mj";S.me="p1";S.spy="p1";S.tab="gmt";S.ch.p1.fr=[{n:"Spark",o:"recognition",e:1,s:2,u:2,st:[1,2,3,4],lv:["a","b","",""]}];S.ch.p1.fs=2;await save();draw()});await sleep(250);
const heads=await p.$$eval('#app>details.cdd>summary',x=>x.map(e=>e.innerText.replace(/\s+/g,' ').trim().toLowerCase()));
ok(['locks','fragments','items','powers & abilities','blessings','abilities (gm)','shards'].every((k,i)=>(heads[i]||'').startsWith(k)),T+'GM tab sections '+heads.join(' | '));
await openAll();await sleep(100);
ok(await p.$$eval('#app details.cri',x=>x.length)===5&&await p.$$eval('[data-gpl="p1"],[data-gsl^="p1|"]',x=>x.length)===3,T+'each creation is a dropdown; pool + slot controls kept');
ok(await p.$$eval('#app details.cri [data-ci$="|n"]',x=>x.length)===1&&await p.$$eval('#app details.cri [data-ce$="|n"]',x=>x.length)===2&&await p.$$eval('#app details.cri [data-gk$="|n"]',x=>x.length)===1&&await p.$$eval('#app details.cri [data-gfn]',x=>x.length)===1,T+'GM item (1), powers (2), blessing (1), Fragment (1) all editable here');
await mod(p,'[data-ci$="|n"]');await p.fill('[data-ci$="|n"]','Oil lamp');await p.press('[data-ci$="|n"]','Tab');await sleep(300);
ok(await p.evaluate(()=>S.ch.p1.inv.some(x=>x.n==="Oil lamp")),T+'GM item renamed from the GM tab');
await sv(p);
await mod(p,'[data-gk="b1|n"]');await p.fill('[data-gk="b1|n"]','Blessing of Hera');await p.press('[data-gk="b1|n"]','Tab');await sleep(300);
ok(await p.evaluate(()=>S.cfg.gp[0].n==="Blessing of Hera"),T+'blessing renamed in the open edit');await sv(p);
ok(await p.evaluate(()=>S.log.some(l=>/Blessing edited/.test(l[2]))&&S.cfg.gp[0].n==="Blessing of Hera"),T+'blessing saved (log "Blessing edited")');
await p.screenshot({path:`nf2_gm_${W}.png`,fullPage:true});
// ===== E. GM Perks (now Admin > Catalog > Perks; the old 'pks' tab redirects there)
await p.evaluate(()=>{S.role="mj";S.me="mj";S.spy=null;S.tab="pks";draw()});await sleep(250);
const n0=await p.evaluate(()=>DEFPK.length);
const cats=await p.$$eval('#app>details.cdd>details.cdd>summary',x=>x.map(e=>e.textContent.replace(/\s+/g,' ').trim().toLowerCase()));
ok(cats.length===4&&/^repeatable/.test(cats[0])&&/^category 3/.test(cats[3]),T+'GM Admin > Catalog > Perks: 4 category dropdowns '+cats.join('|'));
const pkCri=await p.evaluate(()=>{const d=[...document.querySelectorAll('#app>details.cdd')].find(e=>/^perks/i.test(e.querySelector(':scope>summary').textContent.trim()));return d?[d.querySelectorAll('details.cri').length,d.querySelectorAll('details.cri[open]').length]:[-1,-1]});
ok(pkCri[0]===n0&&pkCri[1]===0,T+'every base perk is a closed dropdown ('+n0+')');
await openAll();await sleep(100);
// rename + cost + effect on a base perk
await mod(p,'[data-pke="boucliers|n"]');
await p.fill('[data-pke="boucliers|n"]','Aegis Mastery');await p.press('[data-pke="boucliers|n"]','Tab');await sleep(300);
await p.fill('[data-pke="boucliers|cost"]','3');await p.press('[data-pke="boucliers|cost"]','Tab');await sleep(300);
await p.fill('[data-pke="boucliers|d"]','Custom shield text.');await p.press('[data-pke="boucliers|d"]','Tab');await sleep(300);
ok(await p.evaluate(()=>{const a=AV.find(x=>x[0]==="boucliers");return a[1]==="Aegis Mastery"&&a[3]===3&&PD.boucliers==="Custom shield text."&&Array.isArray(S.cfg.pk)}),T+'base perk renamed / repriced / effect changed (AV synced, catalog saved)');
ok(await p.evaluate(()=>S.ch.p1.led.find(e=>e.a&&e.a.id==="boucliers").x===2&&S.ch.p1.spent===4),T+'new price does not touch past purchases');
await p.evaluate(()=>{const e=document.querySelector('[data-pke="boucliers|cost"]');e.value="";e.dispatchEvent(new Event("change"))});await sleep(250);
ok(await p.evaluate(()=>AV.find(x=>x[0]==="boucliers")[3])===3&&/cost/i.test(await p.innerText('#toast')),T+'invalid cost refused');
await p.selectOption('[data-pke="boucliers|cat"]','3');await sleep(300);
ok(await p.evaluate(()=>AV.find(x=>x[0]==="boucliers")[2])===3,T+'category changed');
await p.selectOption('[data-pke="boucliers|f"]','day');await sleep(300);
ok(await p.evaluate(()=>AV.find(x=>x[0]==="boucliers")[4])==="day",T+'frequency set (long rest)');
await p.fill('[data-pke="boucliers|m"]','3');await p.press('[data-pke="boucliers|m"]','Tab');await sleep(250);
ok(await p.evaluate(()=>{const q=S.cfg.pk.find(x=>x.id==="boucliers");return q.m===3&&q.f==="day"}),T+'number of uses set (3/long rest)');
await openAll();await p.check('[data-pke="boucliers|mu"]');await sleep(300);
ok(await p.evaluate(()=>AV.find(x=>x[0]==="boucliers")[5])==="multi",T+'"several times" set');
await sv(p);
// prerequisite loop refused
const pre=await p.evaluate(()=>AV.find(a=>a[6])||null);
if(pre){await openAll();await mod(p,`[data-pke="${pre[6]}|pre"]`);await p.selectOption(`[data-pke="${pre[6]}|pre"]`,pre[0]);await sleep(250);
 ok(await p.evaluate(a=>{const q=S.cfg.pk.find(x=>x.id===a[6]);return !q.pre},pre)&&/loop/i.test(await p.innerText('#toast')),T+'circular prerequisite refused');await cx(p)}
// ===== F. create a shop perk
await p.evaluate(()=>{S.tab="create";uiGet("sub").crt="prk";uiSet("sub");draw()});await sleep(200);await openAll();
await p.fill('#spn','Gift of Hermes');await p.fill('#spd','Move twice in a round.');await p.selectOption('#spc','2');await p.fill('#spk','5');await p.selectOption('#spf','day');await p.fill('#spu','2');await p.click('#spok');await sleep(300);
ok(await p.evaluate(()=>{const a=AV.find(x=>x[1]==="Gift of Hermes");return !!a&&a[2]===2&&a[3]===5&&a[4]==="day"&&PD[a[0]]==="Move twice in a round."&&/^x/.test(a[0])})&&await p.evaluate(()=>S.tab)==="create"&&await p.$eval('#spn',e=>e.value)==="",T+'shop perk created, stays on Create page');
ok(await p.evaluate(()=>S.cfg.gp.length)===1,T+'blessings untouched by the shop perk');
await p.fill('#spn','Bad');await p.fill('#spk','');await p.click('#spok');await sleep(200);
ok(!(await p.evaluate(()=>AV.some(a=>a[1]==="Bad"))),T+'empty cost refused');
const pid=await p.evaluate(()=>AV.find(a=>a[1]==="Gift of Hermes")[0]);
// player buys it
await p.evaluate(async()=>{S.role="player";S.me="p1";S.spy=null;S.tab="shards";S.ch.p1.tot=60;await save();draw()});await sleep(250);await openAll();
ok(await p.$(`[data-b="${pid}"]`)!==null&&/5 S/.test(await p.$eval(`[data-b="${pid}"]`,e=>e.textContent)),T+'shop perk shows in players\' Perks list at its price');
await p.click(`[data-b="${pid}"]`);await sleep(350);
ok(await p.evaluate(p=>S.ch.p1.av.includes(p),pid),T+'player buys the shop perk');
await p.evaluate(()=>{S.tab="combat";draw()});await sleep(200);
ok(/2\/2/.test(await pillTxt('Gift of Hermes')),T+'bought perk appears as a pill 2/2 in Primary');
await p.click(`[data-perk="${pid}"]`);await sleep(200);
ok(/Move twice/.test(await p.innerText('#modal'))&&await p.$$eval('#modal [data-wt]',x=>x.length)===2,T+'its window shows the GM text and 2 tick boxes');
await p.click('#modal [data-wt="0"]');await sleep(300);
ok(/1\/2/.test(await pillTxt('Gift of Hermes'))&&await p.$$eval('#modal [data-wt].on',x=>x.length)===1&&await p.$(`[data-pu]`)===null,T+'tick in the window: pill 1/2, no quick toggle');await p.click('#mc');await sleep(150);
// ===== G. persistence
const synced=await p.evaluate(async()=>{const before=AV.length;await pull();return AV.length===before&&AV.some(a=>a[1]==="Gift of Hermes")&&AV.some(a=>a[1]==="Aegis Mastery")});
ok(synced,T+'catalog survives a reload from the server');
// ===== H. deletion
await p.evaluate(()=>{S.role="mj";S.me="mj";S.spy=null;S.tab="pks";draw()});await sleep(250);await openAll();
const spent0=await p.evaluate(()=>S.ch.p1.spent);
await p.click('[data-pkd="armleg"]');await sleep(200);
ok(/without refund/i.test(await p.innerText('#modal'))&&/1 player/.test(await p.innerText('#modal'))&&/light armor/i.test(await p.innerText('#modal')),T+'delete asks confirmation (owners, no refund, armor note)');
await p.click('#modal button:has-text("Cancel")').catch(()=>{});await sleep(150);
ok(await p.evaluate(()=>AV.some(a=>a[0]==="armleg")),T+'cancel keeps the perk');
await p.click('[data-pkd="armleg"]');await sleep(200);await p.click('#modal button:has-text("Delete")');await sleep(400);
ok(await p.evaluate(()=>!AV.some(a=>a[0]==="armleg")&&!S.cfg.pk.some(x=>x.id==="armleg")&&!S.ch.p1.av.includes("armleg")&&S.ch.p1.arm===0&&!S.ch.p1.led.some(e=>e.a&&e.a.id==="armleg")),T+'deleted: gone from catalog, from the player, armor dropped, ledger line removed');
ok(await p.evaluate(s=>S.ch.p1.spent===s,spent0),T+'no refund: shards spent unchanged');
await openAll();await p.click('[data-pkd="boucliers"]');await sleep(200);await p.click('#modal button:has-text("Delete")');await sleep(400);
ok(await p.evaluate(()=>S.ch.p1.sd===0&&!S.ch.p1.av.includes("boucliers")),T+'deleting the shield perk resets the shield');
const hadX=await p.evaluate(()=>{S.ch.p1.xs=[{t:"Sword",n:1,d:6}];S.ch.p1.sk["Style 2"]=3;S.ch.p1.av.push("xstyle");return true});
await p.evaluate(()=>{draw()});await sleep(150);await openAll();await p.click('[data-pkd="xstyle"]');await sleep(200);await p.click('#modal button:has-text("Delete")');await sleep(400);
ok(await p.evaluate(()=>S.ch.p1.xs.length===1&&S.ch.p1.sk["Style 2"]===3&&!S.ch.p1.av.includes("xstyle")),T+'deleting Extra Style keeps existing styles');
// a prerequisite pointing to a deleted perk is cleared
const preId=await p.evaluate(()=>{const a=AV.find(x=>x[6]);return a?a[0]:null});
if(preId){const par=await p.evaluate(i=>AV.find(x=>x[0]===i)[6],preId);await p.evaluate(()=>{draw()});await sleep(150);await openAll();await p.click(`[data-pkd="${par}"]`);await sleep(200);await p.click('#modal button:has-text("Delete")');await sleep(400);
 ok(await p.evaluate(i=>(AV.find(x=>x[0]===i)||[])[6]==="",preId),T+'prerequisite on a deleted perk is cleared')}
// blessings rename in Create
await p.evaluate(()=>{S.tab="create";uiGet("sub").crt="prk";uiSet("sub");draw()});await sleep(200);
const ct=await p.innerText('#app')+" "+await p.evaluate(()=>{uiGet("sub").crt="bls";uiSet("sub");draw();return document.querySelector("#app").innerText});
ok(/create blessings/i.test(ct)&&/create a perk/i.test(ct)&&!/GM perk/i.test(ct),T+'Create tab: "Create a perk" (shop) + "Create blessings"');
ok(errs.length===0,T+'no JS errors '+errs.join(';'));
await ctx.close()}
await b.close()})();
