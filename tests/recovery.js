const {chromium}=require('playwright');const {mod,sv,cx}=require('./edh.js');
// Recovery types the GM can add in Admin > Rules > Game numbers: frequency lists, state durations, rest buttons, resets, protection, damaged data.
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
const pl=async(tab,me)=>{await p.evaluate(([t,m])=>{S.role="player";S.me=m||"p1";S.spy=null;S.tab=t;draw()},[tab,me]);await p.waitForTimeout(150)};
const openAll=()=>p.evaluate(()=>document.querySelectorAll("#app details").forEach(d=>d.open=true));
const chg=async(sel,v)=>{await p.evaluate(([s,v])=>{const e=document.querySelector(s);e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))},[sel,v]);await p.waitForTimeout(250)};
const tick=async(sel,on)=>{await p.evaluate(([s,on])=>{const e=document.querySelector(s);e.checked=on;e.dispatchEvent(new Event('change',{bubbles:true}))},[sel,on]);await p.waitForTimeout(250)};
const rest=async k=>{await gm("table");await p.click('[data-rtall]');await p.click(`[data-r="${k}"]`);await p.waitForTimeout(300)};
const rcs=()=>p.evaluate(()=>JSON.parse(JSON.stringify(RC)));
const RULES_BOX='[data-edmod="k|rc"]';

// ---- 1. the Rules box
await gm("acc");await p.click('[data-adm="rules"]');await p.waitForTimeout(250);await openAll();
ok(T+"Game numbers now holds 8 boxes, Recovery types among them",await p.evaluate(()=>Object.keys(KG).length===8&&!!KG.rc)&&await p.$$eval(RULES_BOX,x=>x.length)===1);
ok(T+"nothing custom yet: FREQ and SXU are the built-in ones",await p.evaluate(()=>Object.keys(FREQ).join()==="combat,short,day,adventure,none"&&Object.keys(SXU).join()==="rounds,none,combat,short,long,adventure"));
ok(T+"read-only box: no Add button, nothing to edit",await p.$$eval('[data-kra]',x=>x.length)===0);
await mod(p,RULES_BOX);await openAll();
await p.click('[data-kra]');await p.waitForTimeout(250);await openAll();await p.click('[data-kra]');await p.waitForTimeout(250);await openAll();
let r=await rcs();
ok(T+"two types added with distinct default names, reset by a new adventure",r.length===2&&r[0].n==="New recovery"&&r[1].n==="New recovery 2"&&JSON.stringify(r[0].rb)==='["adventure"]'&&/^rc[a-z0-9]{3,10}$/.test(r[0].id)&&r[0].id!==r[1].id,r);
const id1=r[0].id,id2=r[1].id;
await chg(`[data-kr="${id1}|n"]`,"Session");await openAll();
await chg(`[data-kr="${id2}|n"]`,"session");await openAll();
ok(T+"a name already used (any case) is refused",(await rcs())[1].n==="New recovery 2");
await chg(`[data-kr="${id2}|n"]`,"Short Rest");await openAll();
await chg(`[data-kr="${id2}|n"]`,"unlimited");await openAll();
await chg(`[data-kr="${id2}|n"]`,"   ");await openAll();
ok(T+"built-in names, 'unlimited' and an empty name are refused",(await rcs())[1].n==="New recovery 2");
await chg(`[data-kr="${id2}|n"]`,"Dawn");await openAll();
await tick(`[data-kr="${id1}|blong"]`,true);await openAll();
await tick(`[data-kr="${id2}|badventure"]`,false);await openAll();
r=await rcs();
ok(T+"renamed; Session also reset by long rest and adventure; Dawn by nothing but its own button",r[0].n==="Session"&&JSON.stringify(r[0].rb)==='["long","adventure"]'&&r[1].n==="Dawn"&&JSON.stringify(r[1].rb)==='[]',r);
ok(T+"FREQ and SXU follow: /session, /dawn before unlimited; Until session, Until dawn",await p.evaluate(([a,b])=>FREQ[a]==="/session"&&FREQ[b]==="/dawn"&&Object.keys(FREQ).pop()==="none"&&SXU[a]==="Until session"&&SXU[b]==="Until dawn",[id1,id2]));
await sv(p);
ok(T+"saved in cfg.k.rc and the box is marked edited",await p.evaluate(async()=>{const c=await store.get("kcfg");return Array.isArray(c.k.rc)&&c.k.rc.length===2&&kOver("rc")})&&await p.evaluate(()=>!!document.querySelector('[data-krs="rc"]')));
// cancel path
await gm("acc");await p.click('[data-adm="rules"]');await p.waitForTimeout(250);await openAll();
await mod(p,RULES_BOX);await openAll();await p.click('[data-kra]');await p.waitForTimeout(250);
ok(T+"a third type exists while editing",(await rcs()).length===3);
await cx(p);
ok(T+"Cancel brings the list back to two",(await rcs()).length===2&&await p.evaluate(()=>S.ed===null));
if(W===320){await p.evaluate(()=>{const e=document.querySelector('[data-edmod="k|rc"]');e.scrollIntoView()});await p.waitForTimeout(100);await p.screenshot({path:'recovery_rules_320.png'})}
ok(T+"Rules with the box open: no horizontal overflow",!(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)));

// ---- 2. use them: power with two uses, item
await gm("create");await p.click('[data-sub="crt|pow"]');await p.waitForTimeout(100);
ok(T+"frequency lists offer the new types, unlimited stays last",await p.evaluate(()=>{const o=[...document.querySelectorAll('#cf option')].map(x=>x.textContent);return o.join("|")==="/combat|/short rest|/long rest|/adventure|/session|/dawn|unlimited"}));
await p.fill('#cn','Oath');await p.fill('#cd','Sworn.');await p.selectOption('#cf',id1);await p.fill('#cm','2');await p.selectOption('#cp','p1');
await p.click('#cxu .xua');await p.waitForTimeout(80);
await p.fill('#cxu .xn0','Pledge');await p.fill('#cxu [data-xur] .xn','Vigil');
await p.evaluate(id=>{document.querySelector('#cxu [data-xur] .xf').value=id;document.querySelector('#cxu [data-xur] .xm').value="3"},id2);
await p.click('#cok');await p.waitForTimeout(300);
ok(T+"power stored with its uses on the custom types",await p.evaluate(([a,b])=>{const e=S.ch.p1.ev.find(x=>x.n==="Oath");return e&&e.f===a&&e.m===2&&e.fn==="Pledge"&&e.xu.length===1&&e.xu[0].f===b&&e.xu[0].m===3},[id1,id2]));
await gm("create");await p.click('[data-sub="crt|itm"]');await p.waitForTimeout(100);
await p.fill('#gn','Lamp');await p.selectOption('#gp','p1');
await p.evaluate(id=>{const f=document.querySelector('#gf');if(f)f.value=id},id2);
await p.click('#gok');await p.waitForTimeout(300);
await p.evaluate(async id=>{const it=S.ch.p1.inv.find(x=>x.n==="Lamp");if(it){it.f=id;it.m=2;it.u=0}await save()},id2);
ok(T+"item on the Dawn type",await p.evaluate(id=>{const it=S.ch.p1.inv.find(x=>x.n==="Lamp");return it&&it.f===id&&it.m===2},id2));
await pl("powers");await openAll();await p.waitForTimeout(100);
const fi=await p.evaluate(()=>S.ch.p1.ev.findIndex(x=>x.n==="Oath"));
ok(T+"the player sees /session and /dawn on the power card",await p.evaluate(()=>{const t=document.body.innerText;return /\/session/.test(t)&&/\/dawn/.test(t)}));
ok(T+"the power has tick rows for both uses (2 + 3)",await p.$$eval(`[data-u^="${fi}|"]`,x=>x.length)===5);

// ---- 3. rest buttons and what each resets
await gm("table");
ok(T+"Rests card: a button per custom type, after the built-in ones",await p.$$eval('[data-r]',x=>x.map(b=>b.dataset.r).join()).then(v=>v.split(",").slice(0,5).join()==="combat,short,long,inter,adventure"&&v.split(",").slice(5).join()===[id1,id2].join())&&await p.evaluate(([a,b])=>document.querySelector(`[data-r="${a}"]`).textContent==="Session"&&document.querySelector(`[data-r="${b}"]`).textContent==="Dawn",[id1,id2]));
const usedAll=async()=>{await p.evaluate(async()=>{const c=S.ch.p1,e=c.ev.find(x=>x.n==="Oath");e.u=2;e.xu[0].u=3;c.inv.find(x=>x.n==="Lamp").u=2;await save()})};
const U=()=>p.evaluate(()=>{const c=S.ch.p1,e=c.ev.find(x=>x.n==="Oath");return [e.u,e.xu[0].u,c.inv.find(x=>x.n==="Lamp").u].join()});
await usedAll();await rest("short");
ok(T+"short rest leaves both custom types alone",await U()==="2,3,2",await U());
await rest("combat");
ok(T+"end of combat leaves them alone too",await U()==="2,3,2",await U());
await rest(id2);
ok(T+"the Dawn button resets only Dawn uses",await U()==="2,0,0",await U());
await usedAll();await rest(id1);
ok(T+"the Session button resets only Session uses",await U()==="0,3,2",await U());
await usedAll();await rest("long");
ok(T+"long rest resets Session (ticked) but not Dawn",await U()==="0,3,2",await U());
await usedAll();await rest("inter");
ok(T+"interrupted long rest gives back half of a long-rest type",await U()==="1,3,2",await U());
await usedAll();await rest("adventure");
ok(T+"new adventure resets Session (ticked) and still not Dawn",await U()==="0,3,2",await U());
ok(T+"the rests are in the log by name",await p.evaluate(()=>S.log.some(l=>/recovery: Dawn/.test(JSON.stringify(l)))&&S.log.some(l=>/recovery: Session/.test(JSON.stringify(l)))));

// ---- 4. states that last until a recovery type
await gm("acc");await p.click('[data-adm="cat"]');await p.waitForTimeout(250);await openAll();
ok(T+"state durations offer Until session and Until dawn",await p.evaluate(()=>[...document.querySelectorAll('#sxu option')].map(o=>o.textContent).join("|").endsWith("Until end of adventure|Until session|Until dawn")));
await p.fill('#sxn','Haunted');await p.selectOption('#sxu',id2);await p.selectOption('#sxv','pl');await p.click('#sxok');await p.waitForTimeout(300);await openAll();
await p.fill('#sxn','Bound');await p.selectOption('#sxu',id1);await p.selectOption('#sxv','pl');await p.click('#sxok');await p.waitForTimeout(300);await openAll();
await p.fill('#sxn','Dazed');await p.selectOption('#sxu','short');await p.selectOption('#sxv','pl');await p.click('#sxok');await p.waitForTimeout(300);
const sxs=async()=>p.evaluate(()=>(S.ch.p1.sx||[]).map(x=>sxDef(x.i).n).sort().join());
const give=async()=>{await p.evaluate(async()=>{S.ch.p1.sx=SXD().map(d=>({i:d.id,r:d.r||3,s:"pl"}));await save()})};
await give();
ok(T+"three states on the sheet",await sxs()==="Bound,Dazed,Haunted");
await rest("short");ok(T+"short rest removes Dazed only",await sxs()==="Bound,Haunted",await sxs());
await rest(id1);ok(T+"the Session button removes Bound",await sxs()==="Haunted",await sxs());
await give();await rest("long");ok(T+"long rest removes Dazed and Bound (ticked), not Haunted",await sxs()==="Haunted",await sxs());
await give();await rest(id2);ok(T+"the Dawn button removes Haunted only",await sxs()==="Bound,Dazed",await sxs());
await give();await rest("adventure");ok(T+"new adventure removes Dazed and Bound, not Haunted",await sxs()==="Haunted",await sxs());
await give();await rest("inter");ok(T+"interrupted long rest removes what a short rest would",await sxs()==="Bound,Haunted",await sxs());
await gm("acc");await p.click('[data-adm="cat"]');await p.waitForTimeout(250);await openAll();
ok(T+"Catalog lists the durations by their names",await p.evaluate(()=>/until dawn/.test(document.body.innerText)&&/until session/.test(document.body.innerText)));

// ---- 5. protection: a type in use cannot be removed or reset
await gm("acc");await p.click('[data-adm="rules"]');await p.waitForTimeout(250);await openAll();
ok(T+"uses are counted (Session: power + state, Dawn: power use + item + state)",await p.evaluate(([a,b])=>rcUse(a)===2&&rcUse(b)===3,[id1,id2]));
await mod(p,RULES_BOX);await openAll();
ok(T+"remove buttons are disabled while a type is in use",await p.$$eval('[data-krd]',x=>x.every(b=>b.disabled))&&await p.$$eval('[data-krd]',x=>x.length)===2);
await p.evaluate(()=>document.querySelector('[data-krd]').removeAttribute('disabled'));await p.evaluate(()=>document.querySelector('[data-krd]').click());await p.waitForTimeout(200);
ok(T+"forcing the click does not remove it",(await rcs()).length===2);
await cx(p);
await p.evaluate(()=>document.querySelector('[data-krs="rc"]').click());await p.waitForTimeout(250);
ok(T+"Reset to default is refused while types are in use (no confirmation box)",!(await p.evaluate(()=>/Reset to default\?/.test(document.getElementById('modal').innerText))));

// ---- 6. rules export
ok(T+"export lists the recovery types",await p.evaluate(()=>{const t=rlExport();return /## Recovery types\n- Session: its own rest button, also reset by long rest, new adventure\n- Dawn: its own rest button$/m.test(t)}));

// ---- 7. clear usage, then remove both
await p.evaluate(async()=>{const c=S.ch.p1;c.ev=c.ev.filter(x=>x.n!=="Oath");c.inv=c.inv.filter(x=>x.n!=="Lamp");S.cfg.sx=S.cfg.sx.filter(d=>!RC.some(r=>r.id===d.un));c.sx=[];await saveGP("test");await save()});
await gm("acc");await p.click('[data-adm="rules"]');await p.waitForTimeout(250);await openAll();
await mod(p,RULES_BOX);await openAll();
await p.evaluate(()=>document.querySelector('[data-krd]').click());await p.waitForTimeout(250);await openAll();
await p.evaluate(()=>document.querySelector('[data-krd]').click());await p.waitForTimeout(250);
ok(T+"both removed once unused",(await rcs()).length===0);
await sv(p);
ok(T+"the empty list is not kept: no cfg.k.rc, box not marked edited, built-in lists back",await p.evaluate(async()=>{const c=await store.get("kcfg");return (!c.k||c.k.rc===undefined)&&!kOver("rc")&&Object.keys(FREQ).join()==="combat,short,day,adventure,none"&&Object.keys(SXU).join()==="rounds,none,combat,short,long,adventure"}));
await gm("table");
ok(T+"no extra rest buttons left",await p.$$eval('[data-r]',x=>x.length)===5);

// ---- 8. damaged data
await p.evaluate(()=>{S.cfg.k={rc:[{id:"bad id",n:"x"},{id:"rcabc",n:"  "},{id:"rcdup1",n:"Alpha",rb:["xx","long","long"]},{id:"rcdup1",n:"Beta"},7,null,{id:"rcgood",n:"A very long name indeed for a type",rb:"no"}]};applyK()});
r=await rcs();
ok(T+"damaged list cleaned: only valid, unique entries, names cut, rb filtered",r.length===2&&r[0].id==="rcdup1"&&r[0].n==="Alpha"&&JSON.stringify(r[0].rb)==='["long"]'&&r[1].id==="rcgood"&&r[1].n.length===20&&JSON.stringify(r[1].rb)==='[]',r);
await p.evaluate(()=>{S.cfg.k={rc:Array.from({length:9},(_,i)=>({id:"rcx"+i+"a",n:"T"+i,rb:[]}))};applyK()});
ok(T+"no more than six types are kept",(await rcs()).length===6);
await p.evaluate(()=>{S.cfg.k={};applyK();const e=S.ch.p1.ev[0]||{};S.ch.p1.ev.push({n:"Orphan",d:"",f:"rcgone1",m:2,u:1,v:"private"});draw()});await p.waitForTimeout(200);
ok(T+"an element on a missing type still draws (no page error), just without ticks",await p.evaluate(()=>!hasF({f:"rcgone1"})));
await pl("combat");
ok(T+"player view of that sheet draws",await p.evaluate(()=>document.querySelectorAll('#app .card').length>0));
ok(T+"no horizontal overflow on the player sheet",!(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)));
await p.close();
}
await b.close();console.log(fails?`\n${fails} FAILED`:'\nALL PASS');process.exit(fails?1:0)})();
