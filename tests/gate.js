const {chromium}=require('playwright');
let pass=0,fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);c?pass++:fail++};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const srv=await import(require('./paths.js').url('e2e_server.mjs'));await srv.start();const B='http://localhost:8787';
const H=(c)=>c===undefined?{}:{'x-table-code':encodeURIComponent(c)};
// ---- gate OFF (no secret): everything open, health says so
delete srv.env.TABLE_CODE;
let r=await fetch(B+'/api/health');let j=await r.json();ok(r.status===200&&j.ok===true&&j.gate===false,'no secret: health ok, gate:false');
r=await fetch(B+'/api/snapshot');ok(r.status===200,'no secret: API open without header');
srv.env.TABLE_CODE='';r=await fetch(B+'/api/snapshot');ok(r.status===200,'empty secret = gate off');
srv.env.TABLE_CODE='   ';r=await fetch(B+'/api/snapshot');ok(r.status===200,'blank secret = gate off');
// ---- gate ON
srv.env.TABLE_CODE='Zephyr-9731';
r=await fetch(B+'/api/health');j=await r.json();ok(r.status===200&&j.gate===true,'health stays reachable without the code and reports gate:true');
r=await fetch(B+'/api/snapshot');j=await r.json();ok(r.status===401&&j.gate===true&&!('data' in j),'no code → 401 {gate:true}, no data');
r=await fetch(B+'/api/snapshot',{headers:H('wrong')});ok(r.status===401,'wrong code → 401');
r=await fetch(B+'/api/snapshot',{headers:H('zephyr-9731')});ok(r.status===401,'code is case sensitive');
r=await fetch(B+'/api/snapshot',{headers:H('Zephyr-973')});ok(r.status===401,'shorter code → 401');
r=await fetch(B+'/api/snapshot',{headers:H('Zephyr-97311')});ok(r.status===401,'longer code → 401');
r=await fetch(B+'/api/snapshot',{headers:{'x-table-code':'%E0%A4%A'}});ok(r.status===401,'malformed percent-encoding → 401, no crash');
r=await fetch(B+'/api/snapshot',{headers:H('Zephyr-9731')});ok(r.status===200,'right code → 200');
r=await fetch(B+'/api/snapshot',{headers:H(' Zephyr-9731 ')});ok(r.status===200,'spaces around the code are ignored');
const dbBefore=JSON.stringify([...srv.db]);
r=await fetch(B+'/api/store/kcfg',{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify({value:{spend:1}})});ok(r.status===401,'write without code → 401');
ok(JSON.stringify([...srv.db])===dbBefore,'write without code changed nothing');
r=await fetch(B+'/api/store/kcfg',{method:'PUT',headers:{'content-type':'application/json',...H('Zephyr-9731')},body:JSON.stringify({value:{spend:1}})});ok(r.status===200,'write with code → 200');
r=await fetch(B+'/api/store/klogarc');ok(r.status===401,'archive read without code → 401');
r=await fetch(B+'/api/nothing');ok(r.status===401,'unknown API path without code → 401 (nothing learned)');
r=await fetch(B+'/api/store/foo',{headers:H('Zephyr-9731')});ok(r.status===404,'unknown key with code → 404 as before');
r=await fetch(B+'/api/health',{headers:{Origin:'https://evil.example'}});ok(r.status===403,'foreign Origin still → 403');
r=await fetch(B+'/');ok(r.status===200,'the page itself is still served without code');
// accents / non-latin code
srv.env.TABLE_CODE='Éphèse-ΚΛΕΟΣ-日本-2026';
r=await fetch(B+'/api/snapshot',{headers:H('Éphèse-ΚΛΕΟΣ-日本-2026')});ok(r.status===200,'accented / Greek / Japanese code works through the header');
r=await fetch(B+'/api/snapshot',{headers:H('Ephese-KLEOS')});ok(r.status===401,'similar ASCII code refused');
srv.env.TABLE_CODE='  padded-code-1  ';r=await fetch(B+'/api/snapshot',{headers:H('padded-code-1')});ok(r.status===200,'secret with surrounding spaces is trimmed');
// cron is not affected by the gate
srv.env.TABLE_CODE='Zephyr-9731';srv.db.delete('_keepalive');await srv.sched();await sleep(100);ok(srv.db.has('_keepalive'),'cron keep-alive works with the gate on');

// ---- the page
const b=await chromium.launch();let errs=0;
const openTC=async(pg)=>{await pg.evaluate(()=>{const d=document.querySelector('[data-fold="ac_tc"]');if(d)d.open=true});await pg.waitForTimeout(250)};
const mk=async(keep)=>{const ctx=await b.newContext({viewport:{width:390,height:844}});if(!keep)await ctx.addInitScript(()=>{try{if(window.top===window&&window.name!=='keep'){localStorage.removeItem('kleos_session')}}catch(e){}});const p=await ctx.newPage();p.on('pageerror',e=>{errs++;console.log('PAGEERROR',e.message)});return p};
srv.db.clear();srv.env.TABLE_CODE='Zephyr-9731';
const A=await mk();
await A.goto(B+'/');await A.waitForSelector('#gate',{timeout:5000});
ok(await A.isVisible('#gate')&&/Table code/.test(await A.innerText('#gate')),'fresh device: the table code screen appears');
ok(!/First launch|Login/i.test(await A.innerText('#app')),'nothing of the app is shown behind it');
ok((await A.innerText('#gmsg')).trim()==='','no error message before the first attempt');
await A.fill('#gc','nope');await A.click('#gok');await A.waitForTimeout(500);
ok(await A.isVisible('#gate')&&/Wrong table code/.test(await A.innerText('#gate')),'wrong code → screen stays with "Wrong table code."');
await A.fill('#gc','');await A.click('#gok');await A.waitForTimeout(150);
ok(/Enter the table code/.test(await A.innerText('#gate')),'empty field → asks for a code');
await A.fill('#gc','  Zephyr-9731 ');await A.press('#gc','Enter');await A.waitForTimeout(800);
ok(!(await A.$('#gate')),'right code → screen closes');
ok(/First launch/i.test(await A.innerText('#app')),'the app continues normally (first launch screen on an empty database)');
ok(await A.evaluate(()=>localStorage.getItem('kleos-gate'))==='Zephyr-9731','code stored on the device (trimmed)');
await A.reload();await A.waitForTimeout(800);
ok(!(await A.$('#gate')),'after a reload no code is asked again');
// GM setup then GM sheet
await A.fill('#gu','tom');await A.fill('#g1','gmpassword1');await A.fill('#g2','gmpassword1');await A.click('#ggo');await A.waitForTimeout(600);
await A.fill('#lu','tom');await A.fill('#lp','gmpassword1');await A.click('#lgo');await A.waitForTimeout(900);
await A.evaluate(()=>{uiGet('adm').t='srv';uiSet('adm');S.tab='acc';draw()});await A.waitForTimeout(500);await openTC(A);
let tx=await A.innerText('#tcb');
ok(/Code used on this device/.test(tx)&&!/Zephyr/.test(tx)&&/•/.test(tx),'GM sheet: code shown masked by default');
ok(/table code/i.test(await A.innerText('#app')),'GM sheet has a "Table code" section');
await A.click('#tcs');await A.waitForTimeout(300);
ok(/Zephyr-9731/.test(await A.innerText('#tcb'))&&(await A.innerText('#tcs'))==='Hide','Show reveals the code, button becomes Hide');
await A.click('#tcs');await A.waitForTimeout(200);ok(!/Zephyr/.test(await A.innerText('#tcb')),'Hide masks it again');
ok(/TABLE_CODE/.test(await A.innerText('#tcb')),'change instructions mention the TABLE_CODE secret');
ok(/Short code/.test(await A.innerText('#tcb'))===false,'11-character code: no weak-code warning');
// account creation message carries the code
await A.evaluate(()=>{uiGet('adm').t='srv';uiSet('adm');S.tab='acc';draw()});await A.waitForTimeout(300);await openTC(A);
await A.evaluate(()=>{uiGet('adm').t='acc';uiSet('adm');draw()});await A.waitForTimeout(300);await A.fill('#nu','alice');await A.fill('#nn','Alice');await A.click('#nok');await A.waitForTimeout(700);
const am=await A.innerText('#app');ok(/Account created/.test(am)&&/Table code: Zephyr-9731/.test(am),'"Account created" message includes the table code');
await A.click('[data-ar="alice"]');await A.waitForTimeout(700);
ok(/Password reset for/.test(await A.innerText('#app'))&&/Table code: Zephyr-9731/.test(await A.innerText('#app')),'"Password reset" message includes the table code');
// server code changed while the GM is connected: the next save asks for the new code and still lands
srv.env.TABLE_CODE='Nouveau-Code-77';
const savep=A.evaluate(()=>{S.cfg.zz=42;S.rev=(S.rev||0)+1;return store.set('kcfg',S.cfg)});
await A.waitForSelector('#gate',{timeout:6000});
ok(/Wrong table code/.test(await A.innerText('#gate')),'stored code no longer accepted → screen reappears with a message');
ok((await A.evaluate(()=>S.me))==='mj','the user stays logged in underneath');
await A.fill('#gc','Nouveau-Code-77');await A.click('#gok');
const saved=await Promise.race([savep,sleep(6000).then(()=>'timeout')]);
ok(saved===true,'the pending save completes after the new code is entered (no lost save)');
ok(srv.db.get('kcfg')&&srv.db.get('kcfg').value.zz===42,'and it reached the database');
// polls while the screen is open do not pile up
srv.env.TABLE_CODE='Troisieme-Code-3';
await A.waitForSelector('#gate',{timeout:9000});
srv.st.log.length=0;await A.waitForTimeout(9000);
ok(srv.st.log.length===0,'while the code screen is open, no request reaches the database (no flood): '+srv.st.log.length);
ok((await A.$$('#gate')).length===1,'only one code screen at a time');
await A.fill('#gc','Troisieme-Code-3');await A.click('#gok');await A.waitForTimeout(1500);
ok(!(await A.$('#gate')),'back to normal after the third code');
// gate switched off again → the app keeps working, the sheet says no code set
srv.env.TABLE_CODE='';await A.evaluate(()=>{uiGet('adm').t='srv';uiSet('adm');S.tab='acc';draw()});await A.waitForTimeout(400);await openTC(A);
await A.evaluate(()=>{return store.fresh&&store.fresh()});
// (ginfo is cached 60 s: force a fresh read by reloading)
await A.reload();await A.waitForTimeout(900);
ok(!(await A.$('#gate')),'gate off: no screen even with a stored code');
// login as GM again after reload (session not kept) → open accounts tab
await A.fill('#lu','tom');await A.fill('#lp','gmpassword1');await A.click('#lgo');await A.waitForTimeout(900);
await A.evaluate(()=>{uiGet('adm').t='srv';uiSet('adm');S.tab='acc';draw()});await A.waitForTimeout(500);await openTC(A);
ok(/No table code is set/.test(await A.innerText('#tcb')),'gate off: GM sheet explains how to set one');
await A.evaluate(()=>{uiGet('adm').t='acc';uiSet('adm');draw()});await A.waitForTimeout(300);await A.fill('#nu','bob');await A.fill('#nn','Bob');await A.click('#nok');await A.waitForTimeout(700);
ok(!/Table code:/.test(await A.innerText('#app')),'gate off: no table code line in the account message');
// weak code warning
srv.env.TABLE_CODE='abc123';await A.evaluate(()=>localStorage.setItem('kleos-gate','abc123'));await A.reload();await A.waitForTimeout(900);
await A.fill('#lu','tom');await A.fill('#lp','gmpassword1');await A.click('#lgo');await A.waitForTimeout(900);
await A.evaluate(()=>{uiGet('adm').t='srv';uiSet('adm');S.tab='acc';draw()});await A.waitForTimeout(500);await openTC(A);
ok(/Short code/.test(await A.innerText('#tcb')),'6-character code → weak-code warning');
ok(errs===0,'no page errors ('+errs+')');
console.log(`\nPASS ${pass} FAIL ${fail}`);
await b.close();srv.stop();process.exit(fail?1:0)})();
