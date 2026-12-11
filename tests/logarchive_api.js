// Automatic log archive against the real Worker (fake database): an unreadable archive must never be overwritten.
const {chromium}=require('playwright');
let pass=0,fail=0;const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c?'':' '+JSON.stringify(x)));c?pass++:fail++};
(async()=>{
const srv=await import(require('./paths.js').url('e2e_server.mjs'));await srv.start();const B='http://localhost:8787';
delete srv.env.TABLE_CODE;srv.db.clear();
const b=await chromium.launch();let errs=0;
const ctx=await b.newContext({viewport:{width:390,height:844}});const A=await ctx.newPage();A.on('pageerror',e=>{errs++;console.log('PAGEERROR',e.message)});
await A.goto(B+'/');await A.waitForTimeout(700);
await A.fill('#gu','tom');await A.fill('#g1','gmpassword1');await A.fill('#g2','gmpassword1');await A.click('#ggo');await A.waitForTimeout(500);
await A.fill('#lu','tom');await A.fill('#lp','gmpassword1');await A.click('#lgo');await A.waitForTimeout(900);
ok(await A.evaluate(()=>S.role==='mj'&&!S.dead),'GM logged in');
await A.evaluate(()=>{S.tab='log'});
const precious=[{id:'sold',t0:1,t1:2,n:'Night 0',e:[[1500,'GM','PRECIOUS entry']]}];
srv.db.set('klogarc',{value:precious,updated_at:new Date().toISOString()});
const arcNow=async()=>srv.db.get('klogarc').value;
const mk=(n,base)=>Array.from({length:n},(_,i)=>[base+(n-i)*1000,'GM','e'+(n-i)]);
// 1. archive cannot be read → the log is NOT cut, the archive is NOT overwritten
srv.st.failGetKey='klogarc';
await A.evaluate(async b=>{S.log=b;await save('x')},mk(305,1e12));
ok(await A.evaluate(()=>S.log.length===306),'archive unreadable: nothing is cut (log has 306)');
let a=await arcNow();
ok(Array.isArray(a)&&a.length===1&&a[0].id==='sold'&&a[0].e[0][2]==='PRECIOUS entry','…and the existing archive is untouched',a);
const gets1=srv.st.log.filter(x=>x.includes('/rest/v1/kv')&&x.includes('klogarc')).length;
await A.evaluate(async()=>{await save('y')});
const gets2=srv.st.log.filter(x=>x.includes('/rest/v1/kv')&&x.includes('klogarc')).length;
ok(gets2===gets1,'…and the page waits before trying again (no retry on the next save)',[gets1,gets2]);
// 2. archive readable again → the overflow is added, the old session is kept
delete srv.st.failGetKey;
await A.evaluate(async()=>{arcAutoWait=0;await save('z')});await A.waitForTimeout(300);
a=await arcNow();
ok(await A.evaluate(()=>S.log.length===250),'archive readable again: log cut back to 250');
ok(a.length===2&&a[0].auto===1&&a[1].id==='sold'&&a[1].e[0][2]==='PRECIOUS entry','the automatic session is added in front, the old session is kept',a.map(s=>[s.n,s.e.length]));
ok(a[0].e.length===308-250,'the automatic session holds exactly the entries that left the log ('+a[0].e.length+')');
const klog=await fetch(B+'/api/store/klog').then(r=>r.json()).then(j=>j.value);
ok(klog.length===250&&klog[0][2]==='z','the server log is the 250 newest',[klog.length,klog[0]]);
// 3. a second device keeps writing while the GM trims: nothing is lost
const C=await ctx.newPage();C.on('pageerror',e=>{errs++;console.log('PAGEERROR',e.message)});
await C.goto(B+'/');await C.waitForTimeout(700);
if(await C.$('#lu')){await C.fill('#lu','tom');await C.fill('#lp','gmpassword1');await C.click('#lgo');await C.waitForTimeout(900)}
await C.evaluate(()=>{S.tab='log'});
await C.evaluate(async()=>{S.log=S.log.slice();});
await Promise.all([
 A.evaluate(async b=>{S.log=b.concat(S.log);await save('from A')},mk(60,2e12)),
 C.evaluate(async()=>{await save('from C')})]);
await A.waitForTimeout(600);
const k2=await fetch(B+'/api/store/klog').then(r=>r.json()).then(j=>j.value);
ok(k2.some(x=>x[2]==='from A')&&k2.some(x=>x[2]==='from C'),'two devices saving at once: both lines are in the log');
ok(errs===0,'no page errors');
console.log(`\nPASS ${pass} FAIL ${fail}`);await b.close();srv.stop();process.exit(fail?1:0)})();
