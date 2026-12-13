const {chromium}=require('playwright');const {mod,sv,cx}=require('./edh.js');
// Custom fields (Admin > Catalog > Custom fields): definitions, forms, display, characters, live editing, delete, damaged data.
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
const pl=async(tab,me,sub)=>{await p.evaluate(([t,m,s])=>{S.role="player";S.me=m||"p1";S.spy=null;S.tab=t;S.cd.perks=true;if(s){uiGet("sub")[s[0]]=s[1];uiSet("sub")}draw()},[tab,me,sub]);await p.waitForTimeout(150)};
const openAll=()=>p.evaluate(()=>document.querySelectorAll("#app details").forEach(d=>d.open=true));
const chg=async(sel,v)=>{await p.evaluate(([s,v])=>{const e=document.querySelector(s);e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))},[sel,v]);await p.waitForTimeout(250);await openAll()};
const tick=async(sel,on)=>{await p.evaluate(([s,on])=>{const e=document.querySelector(s);e.checked=on;e.dispatchEvent(new Event('change',{bubbles:true}))},[sel,on]);await p.waitForTimeout(250);await openAll()};
const toast=()=>p.evaluate(()=>document.getElementById('toast').innerText);
const cat=async()=>{await gm("acc");await p.click('[data-adm="cat"]');await p.waitForTimeout(250);await openAll();await p.waitForTimeout(100)};
const def=async(n,k,t,v,ch)=>{await p.fill('#cdn',n);await p.selectOption('#cdk',k);await p.selectOption('#cdt',t);await p.fill('#cdc',ch||'');await p.selectOption('#cdv',v||'pl');await p.click('#cdok');await p.waitForTimeout(300);await openAll()};
const nDef=()=>p.evaluate(()=>S.cfg.cf?S.cfg.cf.length:0);
const yes=async()=>{await p.click('#cy');await p.waitForTimeout(350);await openAll()};
const ID=n=>p.evaluate(n=>(S.cfg.cf.find(f=>f.n===n)||{}).id,n);

// ---- 1. definitions
await cat();
ok(T+"Catalog dropdowns: Perks, Resources, States, Lists, Custom fields",await p.$$eval('#app>details.cdd>summary',x=>x.map(e=>e.childNodes[0].textContent.trim()).join(","))==="Perks,Resources,States,Lists,Custom fields");
ok(T+"nothing defined: no cfg.cf and no extra input in the forms",await p.evaluate(()=>S.cfg.cf===undefined&&CFD().length===0));
await def("","pow","text");
ok(T+"an empty name is refused",await nDef()===0);
await def("Range","pow","text");await def("Weight","itm","num");await def("Rarity","itm","ch","pl","Common, Rare, Legendary");
await def("Lore","prk","text");await def("Cursed","bls","yn");await def("Patron","chr","text");await def("Secret","chr","text","gm");
ok(T+"seven fields stored with their kind, type and visibility",await p.evaluate(()=>S.cfg.cf.map(f=>f.n+":"+f.k+":"+f.t+":"+f.v).join()==="Range:pow:text:pl,Weight:itm:num:pl,Rarity:itm:ch:pl,Lore:prk:text:pl,Cursed:bls:yn:pl,Patron:chr:text:pl,Secret:chr:text:gm"&&JSON.stringify(S.cfg.cf[2].ch)==='["Common","Rare","Legendary"]'));
await def("rarity","itm","text");
ok(T+"a name already used by that kind of element is refused",await nDef()===7);
await def("Grade","itm","ch","pl","Only");
ok(T+"a choice field needs two choices",await nDef()===7);
await def("Grade","itm","ch","pl","A, a, B");
ok(T+"choices are cleaned (case-insensitive duplicates dropped)",await p.evaluate(()=>JSON.stringify(S.cfg.cf[7].ch)==='["A","B"]'));
await p.evaluate(async()=>{while(S.cfg.cf.length<12)S.cfg.cf.push({id:"cfz"+S.cfg.cf.length+"xx",n:"Z"+S.cfg.cf.length,k:"pow",t:"text",v:"pl"});syncAV();await saveGP("test");draw()});await p.waitForTimeout(200);await openAll();
await def("Thirteenth","pow","text");
ok(T+"twelve fields at most",await nDef()===12);
await p.evaluate(async()=>{S.cfg.cf=S.cfg.cf.filter(f=>!/^Z\d+$/.test(f.n));syncAV();await saveGP("test");draw()});await p.waitForTimeout(200);
const id={};for(const n of ["Range","Weight","Rarity","Lore","Cursed","Patron","Secret","Grade"])id[n]=await ID(n);
await p.evaluate(async g=>{S.cfg.cf=S.cfg.cf.filter(f=>f.id!==g);syncAV();await saveGP("test");draw()},id.Grade);

// ---- 2. the forms and creation
await gm("create");await p.click('[data-sub="crt|pow"]');await p.waitForTimeout(100);
ok(T+"power form shows only the power field",await p.$$eval('#cfp [data-cfv]',x=>x.length)===1);
await p.fill('#cn','Beam');await p.fill('#cd','Light.');await p.selectOption('#cp','p1');await p.fill(`#cfp [data-cfv="${id.Range}"]`,'  30 m ');await p.click('#cok');await p.waitForTimeout(300);
ok(T+"power created with its field value (trimmed)",await p.evaluate(([i])=>{const e=S.ch.p1.ev.find(x=>x.n==="Beam");return !!e&&JSON.stringify(e.cf)===JSON.stringify({[i]:"30 m"})},[id.Range]));
ok(T+"the form is emptied after creating",await p.$eval(`#cfp [data-cfv="${id.Range}"]`,e=>e.value===""));
await p.fill('#cn','Plain');await p.selectOption('#cp','p1');await p.click('#cok');await p.waitForTimeout(300);
ok(T+"a power left empty has no cf at all",await p.evaluate(()=>{const e=S.ch.p1.ev.find(x=>x.n==="Plain");return !!e&&e.cf===undefined}));
await p.click('[data-sub="crt|itm"]');await p.waitForTimeout(100);
ok(T+"item form shows Weight and Rarity",await p.$$eval('#cfi [data-cfv]',x=>x.length)===2);
await p.fill('#gn','Lamp');await p.selectOption('#gp','p1');await p.fill(`#cfi [data-cfv="${id.Weight}"]`,'2.555');await p.selectOption(`#cfi [data-cfv="${id.Rarity}"]`,'Rare');await p.click('#gok');await p.waitForTimeout(300);
await p.fill('#gn','Feather');await p.selectOption('#gp','p1');await p.fill(`#cfi [data-cfv="${id.Weight}"]`,'0');await p.click('#gok');await p.waitForTimeout(300);
ok(T+"item values: number rounded to 2 decimals, a zero kept, a choice stored",await p.evaluate(([w,r])=>{const a=S.ch.p1.inv.find(x=>x.n==="Lamp"),f=S.ch.p1.inv.find(x=>x.n==="Feather");return a.cf[w]===2.56&&a.cf[r]==="Rare"&&f.cf[w]===0&&f.cf[r]===undefined},[id.Weight,id.Rarity]));
await p.click('[data-sub="crt|prk"]');await p.waitForTimeout(100);
await p.fill('#spn','Gift');await p.fill('#spd','Ok.');await p.fill('#spk','2');await p.fill(`#cfs [data-cfv="${id.Lore}"]`,'Old');await p.click('#spok');await p.waitForTimeout(300);
ok(T+"perk created with its field",await p.evaluate(([l])=>{const q=pkList().find(x=>x.n==="Gift");return !!q&&q.cf[l]==="Old"},[id.Lore]));
await p.click('[data-sub="crt|bls"]');await p.waitForTimeout(100);
await p.fill('#gkn','Omen');await p.fill('#gkd','Bad.');await p.selectOption('#gkt','p1');await tick(`#cfb [data-cfv="${id.Cursed}"]`,true);await p.click('#gkok');await p.waitForTimeout(300);
ok(T+"blessing created with its yes/no field",await p.evaluate(([c])=>{const g=(S.cfg.gp||[]).find(x=>x.n==="Omen");return !!g&&g.cf[c]===1},[id.Cursed]));

// ---- 3. what the player sees
const pi=await p.evaluate(()=>S.ch.p1.ev.findIndex(x=>x.n==="Beam"));
await pl("skills","p1",["apt","pw"]);await openAll();
ok(T+"Powers tab: the power card shows Range: 30 m",await p.evaluate(()=>/Range: 30 m/.test(document.querySelector('#app').innerText)));
await pl("combat");await p.click(`[data-pw="${pi}"]`);await p.waitForTimeout(250);
ok(T+"power window carries the field",await p.evaluate(()=>/Range: 30 m/.test(document.getElementById('modal').innerText)));
await p.click('#mc');await p.waitForTimeout(150);
await pl("inv");await openAll();
ok(T+"Inventory: Weight, a zero Weight and Rarity are shown",await p.evaluate(()=>{const t=document.querySelector('#app').innerText;return /Weight: 2\.56/.test(t)&&/Rarity: Rare/.test(t)&&/Weight: 0/.test(t)}));
await pl("skills","p1",["apt","pk"]);await openAll();
ok(T+"perk shop row shows Lore: Old",await p.evaluate(()=>/Lore: Old/.test(document.querySelector('#app').innerText)));
ok(T+"yes/no shows its name only; empty values show nothing",await p.evaluate(()=>{const g=(S.cfg.gp||[]).find(x=>x.n==="Omen");return cfTxP("bls",g)==="Cursed"&&cfTxP("pow",S.ch.p1.ev.find(x=>x.n==="Plain"))===""}));

// ---- 4. characters
await pl("sheet","p1",["sh","id"]);await openAll();
ok(T+"Identity: a Details fold with the player-visible field only",await p.$$eval('[data-cfx^="ch|"] [data-cfc]',x=>x.length)===1&&await p.evaluate(()=>/Details/i.test(document.querySelector('#app').innerText)));
if(W===320)await p.evaluate(()=>document.querySelector('[data-cfx^="ch|"]').scrollIntoView());
await chg(`[data-cfc="${id.Patron}"]`,"Athena");
ok(T+"the player's text is saved on the sheet",await p.evaluate(([i])=>S.ch.p1.cf[i]==="Athena",[id.Patron]));
if(W===320){await p.evaluate(()=>document.querySelector('[data-cfx^="ch|"]').scrollIntoView());await p.waitForTimeout(100);await p.screenshot({path:'cfields_player_320.png'})}
await gm("table");await openAll();
ok(T+"Table: the sheet has a Details section with both fields",await p.$$eval('[data-cfx="ch|p1"] [data-cfc]',x=>x.length)===2);
await chg(`[data-cfx="ch|p1"] [data-cfc="${id.Secret}"]`,"Traitor");
ok(T+"the GM-only field is saved and logged",await p.evaluate(([i])=>S.ch.p1.cf[i]==="Traitor"&&S.log.some(l=>/details edited: “Secret”/.test(JSON.stringify(l))),[id.Secret]));
await pl("sheet","p1",["sh","id"]);await openAll();
ok(T+"the player still sees only his field",await p.$$eval('[data-cfx^="ch|"] [data-cfc]',x=>x.length)===1&&!(await p.evaluate(()=>/Traitor/.test(document.body.innerText))));
await p.evaluate(async([i])=>{const e=document.querySelector(`[data-cfc="${i}"]`);S.me="p2";e.value="Hacked";e.dispatchEvent(new Event('change',{bubbles:true}))},[id.Patron]);await p.waitForTimeout(250);
ok(T+"a player cannot write on another sheet",await p.evaluate(([i])=>S.ch.p1.cf[i]==="Athena"&&!(S.ch.p2.cf&&S.ch.p2.cf[i]),[id.Patron]));

// ---- 5. live editing in Creations
await gm("cre");await openAll();await p.waitForTimeout(100);
const ii=await p.evaluate(()=>S.ch.p1.inv.findIndex(x=>x.n==="Lamp"));const spec=`it|p1|inv|${ii}`;
ok(T+"edit forms are locked until Modify",await p.$eval(`[data-cfx="${spec}"] [data-cfe="${id.Weight}"]`,e=>e.disabled));
await mod(p,`[data-cfx="${spec}"] [data-cfe="${id.Weight}"]`);await openAll();
await chg(`[data-cfx="${spec}"] [data-cfe="${id.Weight}"]`,"4");await chg(`[data-cfx="${spec}"] [data-cfe="${id.Rarity}"]`,"");
await sv(p);
ok(T+"item edited live: Weight changed, Rarity cleared",await p.evaluate(([w,r,i])=>{const a=S.ch.p1.inv[i];return a.cf[w]===4&&a.cf[r]===undefined},[id.Weight,id.Rarity,ii]));
await gm("cre");await openAll();
await mod(p,`[data-cfx="pw|p1|${pi}"] [data-cfe]`);await openAll();
await chg(`[data-cfx="pw|p1|${pi}"] [data-cfe="${id.Range}"]`,"");await sv(p);
ok(T+"clearing the only value removes cf from the power",await p.evaluate(i=>S.ch.p1.ev[i].cf===undefined,pi));
const gid=await p.evaluate(()=>S.cfg.gp.find(x=>x.n==="Omen").id);
await gm("cre");await openAll();
await mod(p,`[data-cfx="gb|${gid}"] [data-cfe]`);await openAll();await tick(`[data-cfx="gb|${gid}"] [data-cfe="${id.Cursed}"]`,false);await sv(p);
ok(T+"blessing yes/no turned off",await p.evaluate(()=>S.cfg.gp.find(x=>x.n==="Omen").cf===undefined));
await p.evaluate(async([i])=>{S.ch.p1.ev[S.ch.p1.ev.findIndex(x=>x.n==="Beam")].cf={[i]:"30 m"};await save()},[id.Range]);

// ---- 6. editing a definition
await cat();
await mod(p,`[data-cfq="${id.Range}|n"]`);await openAll();
await chg(`[data-cfq="${id.Range}|n"]`,"Reach");await sv(p);
await pl("skills","p1",["apt","pw"]);await openAll();
ok(T+"renamed: the value follows (stored by id)",await p.evaluate(()=>/Reach: 30 m/.test(document.querySelector('#app').innerText)));
await cat();await mod(p,`[data-cfq="${id.Range}|v"]`);await openAll();await chg(`[data-cfq="${id.Range}|v"]`,"gm");await sv(p);
await pl("skills","p1",["apt","pw"]);await openAll();
ok(T+"made GM-only: the player no longer sees it",await p.evaluate(()=>!/Reach/.test(document.querySelector('#app').innerText)));
await gm("cre");await openAll();
ok(T+"the GM still sees it in the edit form, marked GM only",await p.evaluate(()=>/Reach \(GM only\)/.test(document.querySelector('#app').innerText)));
await p.evaluate(async([w,r,i])=>{S.ch.p1.inv[i].cf[r]="Rare";await save()},[id.Weight,id.Rarity,ii]);
await cat();await mod(p,`[data-cfq="${id.Rarity}|ch"]`);await openAll();
await chg(`[data-cfq="${id.Rarity}|ch"]`,"Only");
ok(T+"one choice is refused",await p.evaluate(()=>cfChoices(cfDef(S.cfg.cf.find(f=>f.n==="Rarity").id)).join()==="Common,Rare,Legendary"));
await chg(`[data-cfq="${id.Rarity}|ch"]`,"Common, Epic");await sv(p);
ok(T+"removed choices clear the values that used them",await p.evaluate(([r,i])=>S.ch.p1.inv[i].cf[r]===undefined&&JSON.stringify(S.cfg.cf.find(f=>f.n==="Rarity").ch)==='["Common","Epic"]',[id.Rarity,ii]));
ok(T+"the box says the kind and type are fixed",await p.evaluate(()=>/cannot change once the field exists/.test(document.querySelector('#app').innerText)));

// ---- 7. delete
await p.evaluate(async([l])=>{pkList().find(x=>x.n==="Gift").cf={[l]:"Old"};await saveGP("test")},[id.Lore]);
await cat();await p.click(`[data-cfdd="${id.Lore}"]`);await p.waitForTimeout(250);
ok(T+"delete asks first and counts the elements",await p.evaluate(()=>/disappears from the catalog and from 1 element/.test(document.getElementById('modal').innerText)));
await yes();
ok(T+"deleted: the definition and every value are gone",await p.evaluate(([l])=>!S.cfg.cf.some(f=>f.id===l)&&pkList().find(x=>x.n==="Gift").cf===undefined,[id.Lore]));

// ---- 8. persistence and damaged data
ok(T+"saved in kcfg",await p.evaluate(async()=>{const c=await store.get("kcfg");return Array.isArray(c.cf)&&c.cf.length===6}));
await p.evaluate(()=>{const cf=JSON.parse(JSON.stringify(S.cfg));syncAV(cf);Object.values(S.ch).forEach(norm)});
ok(T+"a reload (sync + normalisation) keeps every value",await p.evaluate(([w,pa,i])=>S.ch.p1.inv[i].cf[w]===4&&S.ch.p1.cf[pa]==="Athena",[id.Weight,id.Patron,ii]));
await p.evaluate(()=>{S.cfg.cf=[null,{id:"bad",n:"x",k:"pow",t:"text"},{id:"cfdup1",n:"A",k:"pow",t:"text"},{id:"cfdup1",n:"B",k:"pow",t:"text"},{id:"cfok12",n:"Num",k:"itm",t:"num"},{id:"cfbad2",n:"Bad kind",k:"zzz",t:"text"},{id:"cfbad3",n:"  ",k:"pow",t:"text"}];syncAV();
 const c=S.ch.p1;c.ev[0].cf={cfdup1:{x:1},cfunknown:"keep"};c.ev[1].cf="oops";c.inv[0].cf={cfok12:"abc"};c.inv[1].cf={cfok12:1e9};norm(c);draw()});
ok(T+"damaged definitions are dropped",await p.evaluate(()=>CFD().map(f=>f.id).join()==="cfdup1,cfok12"));
ok(T+"damaged values are cleaned, unknown ids are left alone",await p.evaluate(()=>{const c=S.ch.p1;return JSON.stringify(c.ev[0].cf)==='{"cfunknown":"keep"}'&&c.ev[1].cf===undefined&&c.inv[0].cf===undefined&&c.inv[1].cf.cfok12===999999}));
await gm("create");await p.click('[data-sub="crt|pow"]');await p.waitForTimeout(100);
ok(T+"forms still draw",await p.$$eval('#cfp [data-cfv]',x=>x.length)===1);
await p.evaluate(()=>{delete S.cfg.cf;syncAV()});

// ---- 9. layout
await cat();await openAll();
await p.evaluate(()=>{const d=document.querySelector('[data-fold="cat_cf"]');d.scrollIntoView()});await p.waitForTimeout(100);
await p.evaluate(()=>{S.cfg.cf=[{id:"cfaaa1",n:"Range",k:"pow",t:"text",v:"pl"},{id:"cfaaa2",n:"Rarity",k:"itm",t:"ch",ch:["Common","Rare"],v:"gm"}];syncAV();draw()});await p.waitForTimeout(200);await openAll();
await p.evaluate(()=>document.querySelector('[data-fold="cat_cf"]').scrollIntoView());await p.waitForTimeout(100);
if(W===320)await p.screenshot({path:'cfields_320.png'});
ok(T+"Custom fields open: no horizontal overflow",!(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)));
await p.close();
}
await b.close();console.log(fails?`\n${fails} FAILED`:'\nALL PASS');process.exit(fails?1:0)})();
