const {chromium}=require('playwright');
// Dialog accessibility (role, label, Escape, focus in and back, Tab kept inside, page behind inert) and prefers-reduced-motion.
(async()=>{const b=await chromium.launch();let fails=0;
const ok=(n,c,x)=>{console.log((c?"PASS ":"FAIL ")+n+(c?"":" "+JSON.stringify(x)));if(!c)fails++};
const boot=async(W,opts)=>{const ctx=await b.newContext(Object.assign({viewport:{width:W,height:900}},opts||{}));const p=await ctx.newPage();
 await p.addInitScript(()=>{const m={};window.storage={get:async k=>m[k]?{value:m[k]}:Promise.reject(new Error('none')),set:async(k,v)=>{m[k]=v}}});
 p.on('pageerror',e=>{fails++;console.log('PAGEERR',e.message)});
 await p.addInitScript(require('./openall.js'));await p.goto(require('./paths.js').HTML_URL);await p.waitForTimeout(300);
 await p.fill('#gu','tom');await p.fill('#g1','gmpassword1');await p.fill('#g2','gmpassword1');await p.click('#ggo');await p.waitForTimeout(250);
 await p.evaluate(async()=>{S.ch.p1.name="Alexios";S.role="mj";S.me="mj";S.spy=null;S.tab="table";await save();draw()});await p.waitForTimeout(150);return p};
for(const W of [320,1000]){
const T=W+" ";const p=await boot(W);
const st=()=>p.evaluate(()=>{const m=document.getElementById("modal"),a=document.activeElement;return{open:m.style.display==="flex",inApp:document.getElementById("app").inert,inNav:document.getElementById("nav").inert,inMap:document.getElementById("mapf").inert,inside:!!a&&m.contains(a),isCard:!!a&&a.classList.contains("card"),lab:m.getAttribute("aria-labelledby"),al:m.getAttribute("aria-label"),ran:window.__ran||0,tag:a&&a.tagName,id:a&&a.id}});

// ---- 1. static markup
ok(T+"#modal is a dialog marked modal",await p.evaluate(()=>{const m=document.getElementById("modal");return m.getAttribute("role")==="dialog"&&m.getAttribute("aria-modal")==="true"}));
ok(T+"the toast is a polite live region",await p.evaluate(()=>{const t=document.getElementById("toast");return t.getAttribute("role")==="status"&&t.getAttribute("aria-live")==="polite"}));
ok(T+"closed: nothing inert, no label left",await st().then(s=>!s.open&&!s.inApp&&!s.inNav&&!s.inMap&&!s.lab));

// ---- 2. a confirmation: label, focus in, page inert, Tab kept inside
await p.evaluate(()=>{window.__opener=document.querySelector('#app button');window.__opener.focus()});
await p.evaluate(()=>confirmBox("Delete it?","Sure?","Delete",()=>{window.__ran=1}));await p.waitForTimeout(150);
let s=await st();
ok(T+"opens: labelled by its title",s.open&&await p.evaluate(()=>{const e=document.getElementById(document.getElementById("modal").getAttribute("aria-labelledby"));return !!e&&e.textContent==="Delete it?"}),s);
ok(T+"focus moves into the dialog (on the card, so the title is read first)",s.inside&&s.isCard,s);
ok(T+"the page behind is inert (app, nav, map)",s.inApp&&s.inNav&&s.inMap,s);
let stay=true;for(let i=0;i<6;i++){await p.keyboard.press('Tab');stay=stay&&(await st()).inside}
ok(T+"Tab never leaves the dialog",stay);
stay=true;for(let i=0;i<6;i++){await p.keyboard.press('Shift+Tab');stay=stay&&(await st()).inside}
ok(T+"Shift+Tab never leaves the dialog",stay);
await p.evaluate(()=>document.activeElement.blur());await p.keyboard.press('Tab');
ok(T+"after focus was lost, Tab brings it back inside",(await st()).inside);

// ---- 3. Escape closes without confirming; focus goes back; page usable again
await p.keyboard.press('Escape');await p.waitForTimeout(150);s=await st();
ok(T+"Escape closes the dialog without running the action",!s.open&&s.ran===0,s);
ok(T+"the page is no longer inert and the label is gone",!s.inApp&&!s.inNav&&!s.inMap&&!s.lab,s);
ok(T+"focus returns to the button that opened it",await p.evaluate(()=>document.activeElement===window.__opener));

// ---- 4. confirming still works
await p.evaluate(()=>confirmBox("Delete it?","Sure?","Delete",()=>{window.__ran=1}));await p.waitForTimeout(100);
await p.click('#cy');await p.waitForTimeout(150);s=await st();
ok(T+"Confirm runs the action and closes",!s.open&&s.ran===1&&!s.inApp,s);
await p.evaluate(()=>{window.__ran=0;document.querySelector('#app button').focus();choiceBox("Pick one","Which?",[{t:"First",f(){window.__ran=2}},{t:"Second",alt:1,f(){window.__ran=3}}])});await p.waitForTimeout(100);
ok(T+"a choice box is labelled and gets focus",await st().then(x=>x.open&&x.inside&&!!x.lab));
await p.click('[data-ch="1"]');await p.waitForTimeout(150);
ok(T+"a choice runs its action and closes",await st().then(x=>!x.open&&x.ran===3&&!x.inApp));
await p.evaluate(()=>{window.__ran=0;document.querySelector('#app button').focus();choiceBox("Pick one","Which?",[{t:"First",f(){window.__ran=2}}])});await p.waitForTimeout(100);
await p.keyboard.press('Escape');await p.waitForTimeout(120);
ok(T+"Escape on a choice box runs nothing",await st().then(x=>!x.open&&x.ran===0));

// ---- 5. other dialogs of the app
await p.evaluate(()=>openRule("Rule title","<p>Body</p>"));await p.waitForTimeout(150);
ok(T+"a rule window is labelled by its heading",await p.evaluate(()=>{const m=document.getElementById("modal"),e=document.getElementById(m.getAttribute("aria-labelledby")||"x");return m.style.display==="flex"&&!!e&&e.textContent==="Rule title"&&e.tagName==="H3"}));
await p.keyboard.press('Escape');await p.waitForTimeout(120);
ok(T+"Escape closes it",await st().then(x=>!x.open&&!x.inApp));
await p.evaluate(()=>{S.role="player";S.me="p1";S.spy=null;S.tab="inv";draw()});await p.waitForTimeout(150);
await p.evaluate(()=>purseWin("p1"));await p.waitForTimeout(150);
ok(T+"the purse window is a labelled dialog with focus inside",await st().then(x=>x.open&&x.inside&&(!!x.lab||!!x.al)&&x.inApp));
await p.keyboard.press('Escape');await p.waitForTimeout(120);
ok(T+"Escape closes the purse window",await st().then(x=>!x.open&&!x.inApp));
await p.evaluate(()=>{S.role="mj";S.me="mj";S.tab="table";draw()});await p.waitForTimeout(150);
await p.evaluate(()=>shardWin());await p.waitForTimeout(150);
ok(T+"the shards window is a dialog with focus inside",await st().then(x=>x.open&&x.inside&&x.inApp));
await p.keyboard.press('Escape');await p.waitForTimeout(120);
ok(T+"Escape closes the shards window",await st().then(x=>!x.open&&!x.inApp));
ok(T+"Escape with no dialog open does nothing",await p.evaluate(()=>{document.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape"}));return document.getElementById("modal").style.display!=="flex"}));

// ---- 6. kicked while a dialog is open: the page must not stay inert
await p.evaluate(()=>confirmBox("x","y","z",()=>{}));await p.waitForTimeout(100);
await p.evaluate(()=>{document.getElementById("modal").style.display="none"});await p.waitForTimeout(100);
ok(T+"closing from code (style) also releases the page",await st().then(x=>!x.inApp&&!x.inNav&&!x.inMap&&!x.lab));
ok(T+"no horizontal overflow",!(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)));
await p.context().close();

// ---- 7. reduced motion
const q=await boot(W,{reducedMotion:'reduce'}),n=await boot(W,{reducedMotion:'no-preference'});
const anim=pg=>pg.evaluate(()=>{const r=document.getElementById("rf");r.classList.add("spin");const a=r.querySelector("svg");const c=getComputedStyle(a);return{d:parseFloat(c.animationDuration),it:c.animationIterationCount,t:parseFloat(getComputedStyle(document.querySelector("button")).transitionDuration)}});
const a1=await anim(q),a0=await anim(n);
ok(T+"normal motion: the refresh spinner turns for 0.7 s",a0.d>0.5,a0);
ok(T+"reduced motion: animations and transitions are cut to nothing",a1.d<0.001&&a1.t<0.001&&a1.it==="1",a1);
await q.context().close();await n.context().close();
}
await b.close();console.log(fails?`\n${fails} FAILED`:'\nALL PASS');process.exit(fails?1:0)})();
