const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();let fails=0,pass=0;
const ok=(n,c,x)=>{console.log((c?"PASS ":"FAIL ")+n+(c?"":" "+JSON.stringify(x)));c?pass++:fails++};
const sl=ms=>new Promise(r=>setTimeout(r,ms));
for(const W of [320,390,1000]){
const ctx=await b.newContext({viewport:{width:W,height:900},acceptDownloads:true});const p=await ctx.newPage();
await p.addInitScript(()=>{const m={};window.storage={get:async k=>m[k]?{value:m[k]}:Promise.reject(new Error('none')),set:async(k,v)=>{m[k]=v},_m:m}});
p.on('pageerror',e=>{fails++;console.log('PAGEERR',e.message)});
await p.goto(require('./paths.js').HTML_URL);await sl(300);
await p.fill('#gu','tom');await p.fill('#g1','gmpassword1');await p.fill('#g2','gmpassword1');await p.click('#ggo');await sl(250);
const T=W+" ";
await p.evaluate(async()=>{ACC.u.x={id:'p1',h:'hx',must:0,off:0};await saveAcc();S.role="mj";S.me="mj";S.user="tom";S.spy=null;S.tab="rules";S.ed=null;draw()});await sl(250);
ok(T+"Rules tab has the export button",await p.evaluate(()=>!!document.querySelector('[data-rlx]')));
await p.evaluate(()=>document.querySelector('[data-rlx]').click());await sl(250);
ok(T+"clicking it opens the export window",await p.evaluate(()=>getComputedStyle(document.querySelector('#modal')).display==='flex'&&!!document.querySelector('#rlx')));
const txt=await p.evaluate(()=>document.querySelector('#rlx').value);
const info=await p.evaluate(()=>({titles:Object.keys(RULES).map(k=>RULES[k][0]),n:Object.keys(RULES).length}));
ok(T+"starts with a header and the date",/^KLEOS RULES\nExported /.test(txt));
ok(T+"all 26 rules are in the export, in order",info.n===26&&info.titles.every(t=>txt.includes("# "+t+"\n")),info.titles.filter(t=>!txt.includes("# "+t+"\n")));
let last=-1,ord=true;for(const t of info.titles){const i=txt.indexOf("# "+t+"\n");if(i<last)ord=false;last=i}ok(T+"same order as the Rules tab",ord);
ok(T+"no number token left ({hp0}, {bag}, …)",!/\{(hp0|hpcap|bag|sizes|bl|bd|bt|mf|mcost|mr|eu|ecost|er)\}/.test(txt));
ok(T+"no coin token left ({g} {s} {c})",!/\{[gsc]\}/.test(txt));
ok(T+"Endurance rule shows the numbers filled in",/Start\*\* 10 HP, cap 30\./.test(txt),txt.slice(txt.indexOf("# Endurance"),txt.indexOf("# Endurance")+160));
ok(T+"markup kept (## headings, - bullets, **bold**)",/\n## Resting\n/.test(txt)&&/\n- \*\*Start\*\*/.test(txt));
ok(T+"game numbers section lists every number",await p.evaluate(t=>Object.keys(KF).every(f=>t.includes("- "+KF[f][0]+": "+K[f])),txt));
ok(T+"sizes, armor and weapons are listed",/## Item sizes\n- Small: 0\.5 slots\n- Standard: 1 slot\n/.test(txt)&&/## Armor\n- Level 1: Light, maximum Durability 8; Durability 6\+ absorbs 2, Durability 3\+ absorbs 1, Durability 0\+ absorbs 0\n/.test(txt)&&/## Weapons\n- Sword \(Slashing · melee\): Bonus: Opening: .*? Penalty: /.test(txt),txt.slice(-700));
ok(T+"nothing is marked edited by default",!/\(edited\)/.test(txt));
// the window fits the screen
const box=await p.evaluate(()=>{const r=document.querySelector('#modal .card').getBoundingClientRect();return{l:r.left,r:r.right,w:innerWidth,sw:document.documentElement.scrollWidth}});
ok(T+"window fits the screen width",box.l>=0&&box.r<=box.w&&box.sw<=box.w,box);
// download
const [dl]=await Promise.all([p.waitForEvent('download'),p.evaluate(()=>document.querySelector('#rlxd').click())]);
const saved=fs.readFileSync(await dl.path(),'utf8');
ok(T+"download file name",/^kleos-rules-\d{4}-\d\d-\d\d-\d{4}\.txt$/.test(dl.suggestedFilename()),dl.suggestedFilename());
ok(T+"downloaded text equals the window text",saved===txt);
// copy (clipboard or fallback must not raise an error toast)
await p.evaluate(()=>document.querySelector('#rlxc').click());await sl(300);
const tst=await p.innerText('#toast');ok(T+"Copy gives a clear message ("+tst.trim().slice(0,40)+")",/Copied/.test(tst)||await p.evaluate(()=>!!document.querySelector('#cpt')));
await p.evaluate(()=>document.querySelector('#cn').click());await sl(150);
ok(T+"Close closes the window",await p.evaluate(()=>getComputedStyle(document.querySelector('#modal')).display==='none'));
// edited rule + changed number show up
await p.evaluate(async()=>{S.cfg.rl={hp:"## Custom Endurance\n- Start {hp0} HP, cap {hpcap}.\n- Pay {mcost} or {ecost}."};S.cfg.k={hp0:12,hpcap:33,mc:2,ec:3};applyK(S.cfg);await saveGP();draw()});await sl(250);
await p.evaluate(()=>document.querySelector('[data-rlx]').click());await sl(250);
const t2=await p.evaluate(()=>document.querySelector('#rlx').value);
ok(T+"an edited rule is exported, marked (edited), numbers filled in",/# Endurance \(edited\)\n\n## Custom Endurance\n- Start 12 HP, cap 33\.\n- Pay 2 Shards or 3 Shards\./.test(t2),t2.slice(t2.indexOf("# Endurance"),t2.indexOf("# Endurance")+200));
ok(T+"changed game numbers appear in the numbers section",/- Starting Endurance: 12\n- Endurance cap: 33\n/.test(t2),t2.slice(t2.indexOf("# Game numbers"),t2.indexOf("# Game numbers")+300));
ok(T+"the default text of that rule is gone from the export",!/Extra action/.test(t2.slice(t2.indexOf("# Endurance"),t2.indexOf("# Endurance")+400)));
await p.evaluate(()=>document.querySelector('#cn').click());
// still available in edit mode (read-only action)
await p.evaluate(()=>{S.tab="rules";draw()});await sl(200);
await p.evaluate(()=>{const b=document.querySelector('[data-edit],[data-edb]');if(b)b.click()});await sl(150);
ok(T+"button still there while an edit is open",await p.evaluate(()=>!!document.querySelector('[data-rlx]')));
// players have no Rules tab export
await p.evaluate(()=>{S.ed=null;S.role="player";S.me="p1";S.user="x";S.tab="combat";draw()});await sl(200);
ok(T+"players do not get the export button",await p.evaluate(()=>!document.querySelector('[data-rlx]')));
await ctx.close()}
console.log(`\nPASS ${pass} FAIL ${fails}`);await b.close();process.exit(fails?1:0)})();
