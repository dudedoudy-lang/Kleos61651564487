const {chromium}=require('playwright');const {mod,sv,cx}=require('./edh.js');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{const b=await chromium.launch();let errs=0;
for(const W of [320,390,1000]){
const ctx=await b.newContext({viewport:{width:W,height:844},deviceScaleFactor:W<500?2:1});const p=await ctx.newPage();await p.addInitScript(()=>{try{const o=JSON.parse(localStorage.getItem("kleos_ui_fd")||"{}");for(let k=0;k<8;k++){o["pwf_"+k]=1;o["pwe_"+k]=1}localStorage.setItem("kleos_ui_fd",JSON.stringify(o))}catch(e){}});
await p.addInitScript(()=>{const m={};window.storage={get:async k=>m[k]?{value:m[k]}:Promise.reject(new Error('none')),set:async(k,v)=>{m[k]=v}}});
p.on('pageerror',e=>{errs++;console.log('PAGEERR',W,e.message)});
await p.goto(require('./paths.js').HTML_URL);await p.waitForTimeout(300);
await p.fill('#gu','tom');await p.fill('#g1','gmpassword1');await p.fill('#g2','gmpassword1');await p.click('#ggo');await p.waitForTimeout(250);
await p.evaluate(async()=>{ACC.u.x={id:'p1',h:'x',must:0,off:0};await saveAcc()});
await p.evaluate(async()=>{S.user="tom";S.role="mj";S.me="mj";S.tab="cre";S.ch.p1.name="Alexios";S.ch.p2.name="Brienne";
 S.ch.p1.ev.push({n:"Battle Cry",d:"Rally allies",f:"combat",m:2,u:1,v:"public"});S.ch.p2.ev.push({n:"Whispers",d:"Hear secrets",f:"day",m:1,u:0,v:"hidden"});
 S.ch.p1.fr.push({n:"Spark",s:2,u:2,o:"recognition",lv:["Stage one","Stage two","",""],e:1});
 S.ch.p1.inv.push({n:"Bronze Lamp",s:1,d:"Glows",g:1});S.ch.p1.inv.push({n:"My own rope",s:1,d:""});S.ch.p2.eq.r={n:"Aegis Spear",s:2,d:"Divine",g:1};
 S.cfg.gp=[{id:"k1",n:"Blessing of Athena",d:"Reroll one die",to:"all"},{id:"k2",n:"Pact of Ares",d:"Rage",to:"p1"}];
 await saveGP();await save();draw()});await p.waitForTimeout(250);
const q=s=>p.evaluate(s);
if(W===390){
 const t=await p.innerText('#app');
 ok(/CREATIONS/i.test(t)&&/7 in total/.test(t)&&/2 powers/.test(t)&&/2 blessings/.test(t)&&/1 Fragment/.test(t)&&/2 items/.test(t),'counts: 7 creations (own rope excluded): '+t.split('\n')[1]);
 ok(await q(()=>S.tab==='create'&&document.querySelector('#app .subt .on').textContent==='Creations'&&![...document.querySelectorAll('#nav button')].some(b=>b.textContent==='Creations')),'Creations is a sub-tab of Create, not a tab of its own');
 ok(await q(()=>[...document.querySelectorAll('#app>details>summary .tbn')].map(e=>e.textContent).join()==='Powers & abilities,Blessings,Fragments,Items'),'top level = categories');
 ok(await q(()=>[...document.querySelectorAll('details[data-cr="g|prk"] details summary .tbn')].map(e=>e.textContent).join()==='Whole table,Alexios'),'perks grouped by recipient (whole table first)');
 ok(await q(()=>!document.querySelector('details.cri').open),'individual creations are closed by default');
 await p.screenshot({path:'cre_cat_390.png',fullPage:true});
 await p.click('[data-crv="pl"]');await p.waitForTimeout(200);
 ok(await q(()=>[...document.querySelectorAll('#app>details>summary .tbn')].map(e=>e.textContent).join()==='Whole table,Alexios,Brienne'),'by player: Whole table, Alexios, Brienne');
 ok(await q(()=>[...document.querySelectorAll('details[data-cr="p|p1"] details summary .tbn')].map(e=>e.textContent).join()==='Powers & abilities,Blessings,Fragments,Items'),'each player lists their categories');
 await p.screenshot({path:'cre_pl_390.png',fullPage:true});
 await p.click('[data-crv="cat"]');await p.waitForTimeout(150);
}
// open Battle Cry and edit
await p.evaluate(()=>{document.querySelectorAll('details.cri').forEach(d=>d.open=true)});await p.waitForTimeout(100);
const bc='[data-ce="p1|0|n"]';
await mod(p,bc);await p.fill(bc,'Mighty Cry');await p.press(bc,'Tab');await p.waitForTimeout(250);
ok(await q(()=>S.ch.p1.ev[0].n==='Mighty Cry'),'rename applied in the edit');
ok(await q(()=>[...document.querySelectorAll('.crn')].some(e=>e.textContent==='Mighty Cry')),'summary title updated live without redrawing');
await p.fill('[data-ce="p1|0|n"]','');await p.press('[data-ce="p1|0|n"]','Tab');await p.waitForTimeout(150);
ok(await q(()=>S.ch.p1.ev[0].n==='Mighty Cry'&&document.querySelector('[data-ce="p1|0|n"]').value==='Mighty Cry'),'empty name is refused');
await p.selectOption('[data-ce="p1|0|f"]','adventure');await p.waitForTimeout(250);
ok(await q(()=>S.ch.p1.ev[0].f==='adventure'),'frequency changed');
await p.fill('[data-ce="p1|0|m"]','1');await p.press('[data-ce="p1|0|m"]','Tab');await p.waitForTimeout(250);
ok(await q(()=>S.ch.p1.ev[0].m===1&&S.ch.p1.ev[0].u===1),'charges lowered, used count clamped');
await p.selectOption('[data-ce="p1|0|v"]','hidden');await p.waitForTimeout(250);
ok(await q(()=>S.ch.p1.ev[0].v==='hidden'),'visibility changed');
await p.click('[data-cp="p1|0"]');await p.waitForTimeout(250);
ok(await q(()=>S.ch.p1.ev[0].u===0),'charges reset');
// open state survived those redraws
ok(await q(()=>document.querySelectorAll('details.cri[open]').length>0),'entries stay open across redraws');
// move power to Brienne
await p.selectOption('[data-ce="p1|0|to"]','p2');await p.waitForTimeout(300);
ok(await q(()=>S.ch.p1.ev.length===0&&S.ch.p2.ev.map(e=>e.n).join()==='Whispers,Mighty Cry'),'power moved to another player');
await sv(p);
ok(await q(()=>S.log.some(l=>/power edited/.test(l[2]))),'edits are logged when Saved');
// delete power
await p.evaluate(()=>{document.querySelectorAll('details.cri').forEach(d=>d.open=true)});await p.waitForTimeout(100);
await p.click('[data-cpd="p2|1"]');await p.waitForTimeout(150);
ok(/Mighty Cry/.test(await p.innerText('#modal')),'delete asks for confirmation naming the power');
await p.click('#cn');await p.waitForTimeout(100);ok(await q(()=>S.ch.p2.ev.length===2),'Cancel keeps it');
await p.click('[data-cpd="p2|1"]');await p.click('#cy');await p.waitForTimeout(300);
ok(await q(()=>S.ch.p2.ev.length===1&&/power deleted/.test(S.log[0][2])),'power deleted + logged');
// fragment
await p.evaluate(()=>{document.querySelectorAll('details.cri').forEach(d=>d.open=true)});await p.waitForTimeout(100);
await mod(p,'[data-gfn="p1|0"]');await p.fill('[data-gfn="p1|0"]','Bright Spark');await p.press('[data-gfn="p1|0"]','Tab');await p.waitForTimeout(250);
ok(await q(()=>S.ch.p1.fr[0].n==='Bright Spark'),'Fragment renamed');
await p.fill('[data-gft="p1|0|2"]','Stage three text');await p.press('[data-gft="p1|0|2"]','Tab');await p.waitForTimeout(200);
ok(await q(()=>S.ch.p1.fr[0].lv[2]==='Stage three text'),'a locked stage can be written in advance');
await p.selectOption('[data-gfs="p1|0"]','3');await p.waitForTimeout(250);
ok(await q(()=>S.ch.p1.fr[0].s===3),'stages unlocked changed');
await p.selectOption('[data-gfo="p1|0"]','artifact');await p.waitForTimeout(250);
ok(await q(()=>S.ch.p1.fr[0].o==='artifact'),'origin changed');
await p.selectOption('[data-gfm="p1|0"]','p2');await p.waitForTimeout(300);
ok(await q(()=>S.ch.p1.fr.length===0&&S.ch.p2.fr.length===1&&!S.ch.p2.fr[0].e),'Fragment moved (unequipped on arrival)');
await sv(p);
await p.evaluate(()=>{document.querySelectorAll('details.cri').forEach(d=>d.open=true)});await p.waitForTimeout(100);
await p.click('[data-gfd="p2|0"]');await p.click('#cy');await p.waitForTimeout(300);
ok(await q(()=>S.ch.p2.fr.length===0),'Fragment deleted');
// items
await p.evaluate(()=>{document.querySelectorAll('details.cri').forEach(d=>d.open=true)});await p.waitForTimeout(100);
await mod(p,'[data-ci="p1|inv|0|n"]');await p.fill('[data-ci="p1|inv|0|n"]','Silver Lamp');await p.press('[data-ci="p1|inv|0|n"]','Tab');await p.waitForTimeout(250);
ok(await q(()=>S.ch.p1.inv[0].n==='Silver Lamp'&&S.ch.p1.inv[0].g===1),'item renamed (stays a GM item)');
await p.selectOption('[data-ci="p1|inv|0|s"]','2');await p.waitForTimeout(250);
ok(await q(()=>S.ch.p1.inv[0].s===2),'item size changed');
await sv(p);
await mod(p,'[data-ci="p2|eq|r|d"]');
await p.fill('[data-ci="p2|eq|r|d"]','Blessed by Athena');await p.press('[data-ci="p2|eq|r|d"]','Tab');await p.waitForTimeout(250);
ok(await q(()=>S.ch.p2.eq.r.d==='Blessed by Athena'),'worn GM item can be edited');
await p.selectOption('[data-ci="p2|eq|r|to"]','p1');await p.waitForTimeout(300);
ok(await q(()=>S.ch.p2.eq.r===null&&S.ch.p1.inv.some(x=>x.n==='Aegis Spear')),'worn item moved to another backpack');
await sv(p);
await p.evaluate(()=>{document.querySelectorAll('details.cri').forEach(d=>d.open=true)});await p.waitForTimeout(100);
await p.click('[data-cid="p1|inv|0"]');await p.click('#cy');await p.waitForTimeout(300);
ok(await q(()=>!S.ch.p1.inv.some(x=>x.n==='Silver Lamp')&&S.ch.p1.inv.some(x=>x.n==='My own rope')),'GM item deleted; the player\'s own item untouched');
// perks
await p.evaluate(()=>{document.querySelectorAll('details.cri').forEach(d=>d.open=true)});await p.waitForTimeout(100);
await mod(p,'[data-gk="k1|n"]');await p.fill('[data-gk="k1|n"]','Grace of Athena');await p.press('[data-gk="k1|n"]','Tab');await p.waitForTimeout(250);
ok(await q(()=>S.cfg.gp[0].n==='Grace of Athena'&&[...document.querySelectorAll('.crn')].some(e=>e.textContent==='Grace of Athena')),'perk renamed, title updated live');
await p.selectOption('[data-gkt="k1"]','p2');await p.waitForTimeout(300);
ok(await q(()=>S.cfg.gp[0].to==='p2'),'perk given to another player');
await sv(p);
await p.evaluate(()=>{document.querySelectorAll('details.cri').forEach(d=>d.open=true)});await p.waitForTimeout(100);
await p.click('[data-gkd="k2"]');await p.click('#cy');await p.waitForTimeout(300);
ok(await q(()=>S.cfg.gp.length===1),'perk deleted');
// collapse / expand all
await p.click('[data-crall="0"]');await p.waitForTimeout(200);
ok(await q(()=>document.querySelectorAll('#app details[open]').length===0),'Collapse all closes every group and entry');
await p.click('[data-crall="1"]');await p.waitForTimeout(200);
ok(await q(()=>document.querySelectorAll('#app details:not([open])').length===0),'Expand all opens everything');
if(W===390)await p.screenshot({path:'cre_open_390.png',fullPage:true});
ok(!(await q(()=>document.documentElement.scrollWidth>innerWidth+1)),'no horizontal overflow at '+W);
// everything deleted → empty message
await p.evaluate(async()=>{for(const i in S.ch){S.ch[i].ev=[];S.ch[i].fr=[];S.ch[i].inv=S.ch[i].inv.filter(x=>!x.g);S.ch[i].eq={r:null,l:null,a:null}}S.cfg.gp=[];await saveGP();await save();draw()});await p.waitForTimeout(200);
ok(/Nothing created yet/.test(await p.innerText('#app')),'empty state when nothing is left');
await ctx.close()}
console.log('errors',errs);await b.close()})();
