const {chromium}=require('playwright');const {mod,sv,cx}=require('./edh.js');
// Admin > Catalog > Lists: names of wounds, slots and coins, perk categories, origins (add, rename, hide, delete, reset, protection, damaged data).
(async()=>{const b=await chromium.launch();let fails=0;
const ok=(n,c,x)=>{console.log((c?"PASS ":"FAIL ")+n+(c?"":" "+JSON.stringify(x)));if(!c)fails++};
for(const W of [320,1000]){
const p=await b.newPage({viewport:{width:W,height:900}});
await p.addInitScript(()=>{const m={};window.storage={get:async k=>m[k]?{value:m[k]}:Promise.reject(new Error('none')),set:async(k,v)=>{m[k]=v}}});
p.on('pageerror',e=>{fails++;console.log('PAGEERR',e.message)});
await p.addInitScript(require('./openall.js'));await p.goto(require('./paths.js').HTML_URL);await p.waitForTimeout(300);
await p.fill('#gu','tom');await p.fill('#g1','gmpassword1');await p.fill('#g2','gmpassword1');await p.click('#ggo');await p.waitForTimeout(250);
await p.evaluate(async()=>{ACC.u.x={id:'p1',h:'x',must:0,off:0};await saveAcc()});
const T=W+" ";
await p.evaluate(async()=>{S.ch.p1.name="Alexios";S.ch.p2.name="Brienne";S.user="x";S.role="mj";S.me="mj";S.spy=null;S.tab="acc";await save();draw()});await p.waitForTimeout(150);
const gm=async tab=>{await p.evaluate(t=>{S.role="mj";S.me="mj";S.spy=null;S.tab=t;draw()},tab);await p.waitForTimeout(150)};
const pl=async(tab,me,sub)=>{await p.evaluate(([t,m,s])=>{S.role="player";S.me=m||"p1";S.spy=null;S.tab=t;if(s){uiGet("sub")[s[0]]=s[1];uiSet("sub")}draw()},[tab,me,sub]);await p.waitForTimeout(150)};
const openAll=()=>p.evaluate(()=>document.querySelectorAll("#app details").forEach(d=>d.open=true));
const chg=async(sel,v)=>{await p.evaluate(([s,v])=>{const e=document.querySelector(s);e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))},[sel,v]);await p.waitForTimeout(250);await openAll()};
const tick=async(sel,on)=>{await p.evaluate(([s,on])=>{const e=document.querySelector(s);e.checked=on;e.dispatchEvent(new Event('change',{bubbles:true}))},[sel,on]);await p.waitForTimeout(250);await openAll()};
const toast=()=>p.evaluate(()=>document.getElementById('toast').innerText);
const lists=async()=>{await gm("acc");await p.click('[data-adm="cat"]');await p.waitForTimeout(250);await openAll();await p.waitForTimeout(100)};
const yes=async()=>{await p.click('#cy');await p.waitForTimeout(350);await openAll()};
const edit=async k=>{await mod(p,`[data-edmod="${k}"]`);await openAll()};

// ---- 1. structure
await lists();
ok(T+"Catalog dropdowns: Perks, Resources, States, Lists, Custom fields",await p.$$eval('#app>details.cdd>summary',x=>x.map(e=>e.childNodes[0].textContent.trim()).join(","))==="Perks,Resources,States,Lists,Custom fields");
ok(T+"Lists holds Wounds and slots, Coins, Perk categories, Origins",await p.evaluate(()=>["ls_ws","ls_co","ls_pc","ls_or"].every(k=>!!document.querySelector(`details[data-fold="${k}"]`))));
ok(T+"eight built-in origins listed, each in its own box",await p.$$eval('details[data-fold^="ls_or_"]',x=>x.length)===8);
ok(T+"nothing edited yet: no cfg.ls",await p.evaluate(()=>S.cfg.ls===undefined&&WN.join()==="Hindered,Serious,Critical"&&EQN.r==="Right hand"&&COIN.g[0]==="Talent"&&PCL.length===4&&Object.keys(ORI).length===8));

// ---- 2. wounds and slots
await edit("ls|ws");
await chg('[data-lse="wn|0"]',"Shaken");await chg('[data-lse="eq|r"]',"Main droite");
await chg('[data-lse="wn|1"]',"   ");
ok(T+"an empty name is refused",WN_ok(await p.evaluate(()=>WN.join())));
function WN_ok(v){return v==="Shaken,Serious,Critical"}
await sv(p);
ok(T+"names applied and only the differences are stored",await p.evaluate(()=>JSON.stringify(S.cfg.ls)===JSON.stringify({wn:["Shaken","Serious","Critical"],eq:{r:"Main droite"}})&&WN[0]==="Shaken"&&EQN.r==="Main droite"&&EQN.l==="Left hand"));
await gm("create");await p.click('[data-sub="crt|itm"]');await p.waitForTimeout(100);await p.fill('#gn','Stick');await p.selectOption('#gp','p1');await p.click('#gok');await p.waitForTimeout(300);
await pl("combat");
ok(T+"player sheet: the wound button carries the new name",await p.evaluate(()=>(document.querySelector('[data-wi="0"]')||{title:""}).title.startsWith("Shaken")));
await pl("inv");await openAll();
ok(T+"player inventory: Equip menu uses the new slot name",await p.evaluate(()=>{const o=[...document.querySelectorAll('select[data-ie] option')].map(x=>x.textContent);return o.some(t=>t.startsWith("Main droite"))&&!o.some(t=>t.startsWith("Right hand"))}));
await lists();
await p.click('[data-lsr="ws"]');await p.waitForTimeout(200);await yes();
ok(T+"Reset to default: names and cfg.ls back",await p.evaluate(()=>S.cfg.ls===undefined&&WN[0]==="Hindered"&&EQN.r==="Right hand"));

// ---- 3. coins
await edit("ls|co");await chg('[data-lse="co|g"]',"Obol");await sv(p);
ok(T+"coin renamed: COIN, the drawing and cfg.ls",await p.evaluate(()=>COIN.g[0]==="Obol"&&coin("g").includes('aria-label="Obol"')&&JSON.stringify(S.cfg.ls)==='{"co":{"g":"Obol"}}'));
await lists();await p.click('[data-lsr="co"]');await p.waitForTimeout(200);await yes();
ok(T+"coins reset",await p.evaluate(()=>COIN.g[0]==="Talent"&&S.cfg.ls===undefined));

// ---- 4. perk categories
await lists();await edit("ls|pc");
await chg('[data-lsp="1"]',"Common");await chg('[data-lsp="0"]',"Always");
await p.click('[data-lspa]');await p.waitForTimeout(250);await openAll();
ok(T+"a fifth category (id 4) appears with a default name",await p.evaluate(()=>PCL.length===5&&PCL[4].id===4&&PCL[4].n==="New category"));
await chg('[data-lsp="4"]',"common");
ok(T+"a name already used (any case) is refused",await p.evaluate(()=>PCL[4].n==="New category"));
await chg('[data-lsp="4"]',"Legendary");
await sv(p);
ok(T+"categories saved with their names",await p.evaluate(()=>PCL.map(x=>x.n).join()==="Always,Common,Category 2,Category 3,Legendary"&&Array.isArray(S.cfg.ls.pc)));
await lists();
ok(T+"Catalog › Perks shows the five categories by name",await p.evaluate(()=>[...document.querySelectorAll('[data-fold^="pk_c"]>summary')].map(e=>e.childNodes[0].textContent.trim()).join()==="Always,Common,Category 2,Category 3,Legendary"));
await gm("create");await p.click('[data-sub="crt|prk"]');await p.waitForTimeout(100);
ok(T+"Create a perk offers the new categories",await p.evaluate(()=>[...document.querySelectorAll('#spc option')].map(o=>o.textContent).join()==="Always,Common,Category 2,Category 3,Legendary"));
await p.fill('#spn','Crown');await p.fill('#spd','Rules.');await p.selectOption('#spc','4');await p.fill('#spk','9');await p.click('#spok');await p.waitForTimeout(300);
ok(T+"a perk in category 4 exists",await p.evaluate(()=>pkList().some(x=>x.n==="Crown"&&x.cat===4)));
await pl("skills","p1",["apt","pk"]);await openAll();
ok(T+"player shop: categories by name, with the new one",await p.evaluate(()=>[...document.querySelectorAll('details.pkc>summary')].map(e=>e.childNodes[0].textContent.trim()).join()==="Always,Common,Category 2,Category 3,Legendary"&&!!document.querySelector('[data-b]')));
await lists();await edit("ls|pc");
ok(T+"the category in use cannot be removed (button disabled)",await p.$eval('[data-lspd="4"]',e=>e.disabled));
await cx(p);
await p.click('[data-lsr="pc"]');await p.waitForTimeout(250);
ok(T+"Reset refused while a perk uses the added category",await toast().then(t=>/still use categories/.test(t))&&await p.evaluate(()=>PCL.length===5));
await p.evaluate(async()=>{pkList().find(x=>x.n==="Crown").cat=1;syncAV();await saveGP("test")});
await lists();await edit("ls|pc");await p.click('[data-lspd="4"]');await p.waitForTimeout(250);await openAll();
ok(T+"removed once it holds no perk",await p.evaluate(()=>PCL.length===4));
await sv(p);
ok(T+"only the renamed ones are kept",await p.evaluate(()=>JSON.stringify(S.cfg.ls.pc)===JSON.stringify([{id:0,n:"Always"},{id:1,n:"Common"},{id:2,n:"Category 2"},{id:3,n:"Category 3"}])));
await lists();await p.click('[data-lsr="pc"]');await p.waitForTimeout(250);await yes();
ok(T+"categories reset",await p.evaluate(()=>S.cfg.ls===undefined&&PCL.map(x=>x.n).join()==="Repeatable,Category 1,Category 2,Category 3"));

// ---- 5. origins
await lists();
await p.click('[data-lsoa]');await p.waitForTimeout(250);await openAll();
const og=await p.evaluate(()=>Object.keys(ORI).find(k=>!LD0.or[k]));
ok(T+"an origin of your own is added with default fields",!!og&&/^og[a-z0-9]{3,10}$/.test(og)&&await p.evaluate(o=>JSON.stringify(ORI[o])==='["New origin","Talent","Mark","",""]'&&OLT[o]==="N",og));
await edit(`ls|or|${og}`);
await chg(`[data-lso="${og}|n"]`,"athens");
ok(T+"an origin name already used is refused",await p.evaluate(o=>ORI[o][0]==="New origin",og));
await chg(`[data-lso="${og}|s"]`,"   ");
ok(T+"an empty Talent is refused",await p.evaluate(o=>ORI[o][1]==="Talent",og));
await chg(`[data-lso="${og}|n"]`,"Lydia");await chg(`[data-lso="${og}|l"]`,"Λ");await chg(`[data-lso="${og}|s"]`,"Metallurgy");await chg(`[data-lso="${og}|m"]`,"Greedy");
await chg(`[data-lso="${og}|u"]`,"Judge ore and coin.");await chg(`[data-lso="${og}|d"]`,"Cannot refuse a bribe.");
await sv(p);
ok(T+"custom origin saved with all its fields",await p.evaluate(o=>JSON.stringify(ORI[o])==='["Lydia","Metallurgy","Greedy","Judge ore and coin.","Cannot refuse a bribe."]'&&OLT[o]==="Λ",og));
await lists();await edit("ls|or|athens");await chg('[data-lso="athens|s"]',"Jurisprudence");await sv(p);
await lists();await edit("ls|or|egypt");await tick('[data-lso="egypt|h"]',true);await sv(p);
ok(T+"a built-in origin edited and another hidden; only the differences are stored",await p.evaluate(()=>ORI.athens[1]==="Jurisprudence"&&ORI.athens[0]==="Athens"&&ORH.has("egypt")&&Object.keys(S.cfg.ls.or).sort().join()==="athens,egypt,"+Object.keys(ORI).find(k=>!LD0.or[k])));
await p.evaluate(async()=>{S.ch.p2.origin.o="egypt";await save()});
await pl("sheet","p1",["sh","id"]);await openAll();
ok(T+"player choice: Lydia and renamed Athens offered, hidden Egypt not",await p.evaluate(()=>{const o=[...document.querySelectorAll('[data-og] option')].map(x=>x.textContent);return o.includes("Lydia — Metallurgy")&&o.includes("Athens — Jurisprudence")&&!o.some(t=>/^Egypt/.test(t))}));
await p.selectOption('[data-og]',og);await p.waitForTimeout(300);
ok(T+"choosing Lydia shows its Talent and Mark",await p.evaluate(()=>/Lydia/.test(document.querySelector('.orc').innerText)&&/Talent Metallurgy · Mark Greedy/.test(document.querySelector('.orc').innerText)&&/Judge ore and coin\./.test(document.querySelector('.orc').innerText)));
await pl("sheet","p2",["sh","id"]);await openAll();
ok(T+"a sheet that already has the hidden origin keeps seeing it",await p.evaluate(()=>[...document.querySelectorAll('[data-og] option')].some(x=>/^Egypt/.test(x.textContent))||/Egypt/.test(document.querySelector('.orc').innerText)));
await lists();
await p.evaluate(o=>document.querySelector(`[data-lsod="${o}"]`).click(),og);await p.waitForTimeout(250);
ok(T+"an origin in use cannot be deleted",await toast().then(t=>/still use/.test(t))&&await p.evaluate(o=>!!ORI[o],og));
ok(T+"a built-in origin has no Delete button",await p.$$eval('[data-lsod]',x=>x.length)===1);
await p.evaluate(async()=>{S.ch.p1.origin.o="";await save()});
await lists();await p.click(`[data-lsod="${og}"]`);await p.waitForTimeout(250);await yes();
ok(T+"deleted once nobody uses it",await p.evaluate(o=>!ORI[o]&&!(S.cfg.ls.or||{})[o],og));
await p.click('[data-lsr="or"]');await p.waitForTimeout(250);await yes();
ok(T+"origins reset: Athens back, Egypt shown again, nothing stored",await p.evaluate(()=>ORI.athens[1]==="Law"&&!ORH.size&&S.cfg.ls===undefined));

// ---- 6. damaged data
await p.evaluate(()=>{S.cfg.ls={wn:"x",eq:[1],co:{g:5,s:" "},pc:[{id:9,n:"x"},{id:4,n:""},{id:5,n:"Ok"},{id:5,n:"Dup"},null],or:{athens:{s:" ",n:7},"bad id":{n:"X",s:"Y",m:"Z"},og12345:{n:"A"},ogabcd:{n:"Good",s:"S",m:"M",l:"  ",h:1}}};lsApply()});
ok(T+"damaged lists fall back to the defaults",await p.evaluate(()=>WN.join()==="Hindered,Serious,Critical"&&EQN.r==="Right hand"&&COIN.g[0]==="Talent"&&COIN.s[0]==="Mina"&&PCL.map(x=>x.id+":"+x.n).join()==="0:Repeatable,1:Category 1,2:Category 2,3:Category 3,5:Ok"&&ORI.athens[1]==="Law"&&!ORI["bad id"]&&!ORI.og12345&&JSON.stringify(ORI.ogabcd)==='["Good","S","M","",""]'&&OLT.ogabcd==="G"&&ORH.has("ogabcd")));
await p.evaluate(()=>{S.cfg.ls={or:{}};lsApply();S.ch.p1.origin.o="ghost";S.ch.p1.origin.l=0;draw()});
await pl("sheet","p1",["sh","id"]);await openAll();
ok(T+"a sheet on an unknown origin draws (no page error) and asks to choose",await p.evaluate(()=>/Choose your Origin/.test(document.querySelector('.orc').innerText)));
await pl("skills","p1",["apt","sk"]);await openAll();
ok(T+"Aptitude draws with an unknown origin",await p.evaluate(()=>/Strength/.test(document.querySelector('#app').innerText)));
await pl("combat");await openAll();
ok(T+"Primary draws with an unknown origin (Talent row shows a dash)",await p.evaluate(()=>{const t=document.querySelector('#app').innerText;return /Talent[\s\S]{0,80}—/.test(t)}));
await gm("table");await openAll();
ok(T+"Table draws with an unknown origin",await p.evaluate(()=>document.querySelectorAll('#app details').length>0));
await p.evaluate(()=>{S.ch.p1.origin.o="";delete S.cfg.ls;lsApply()});

// ---- 7. layout
await lists();await openAll();
await p.evaluate(()=>{const e=document.querySelector('details[data-fold="ls_ws"]');e.scrollIntoView()});await p.waitForTimeout(100);
if(W===320)await p.screenshot({path:'lists_320.png'});
ok(T+"Lists fully open: no horizontal overflow",!(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)));
await edit("ls|pc");await p.click('[data-lspa]');await p.waitForTimeout(250);await openAll();
ok(T+"perk categories in edit mode: no horizontal overflow",!(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)));
if(W===320){await p.evaluate(()=>document.querySelector('details[data-fold="ls_pc"]').scrollIntoView());await p.waitForTimeout(100);await p.screenshot({path:'lists_pc_320.png'})}
await cx(p);
await p.close();
}
await b.close();console.log(fails?`\n${fails} FAILED`:'\nALL PASS');process.exit(fails?1:0)})();
