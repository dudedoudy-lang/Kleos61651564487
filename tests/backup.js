const {chromium}=require('playwright');
const fs=require('fs');
let pass=0,fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);c?pass++:fail++};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const srv=await import(require('./paths.js').url('e2e_server.mjs'));await srv.start();const B='http://localhost:8787';
const bk=srv.bk;const H=c=>c===undefined?{}:{'x-table-code':encodeURIComponent(c)};
delete srv.env.TABLE_CODE;
srv.db.clear();
const put=(k,v)=>srv.db.set(k,{value:v,updated_at:new Date().toISOString()});
put('kch/p1',{name:'Alexios',hp:5});put('kch/p2',{name:'Brienne'});put('klog',[[1,'GM','hello']]);put('kbal',{l:2,d:2,h:[]});put('kacc',{tom:{id:'mj',h:'x'}});put('kcfg',{spend:1});put('kq',{v:1,cats:[{id:'main',n:'Main'}],q:[{id:'a1',n:'Open quest',st:0,to:'all',o:[]}]});put('kqm',{v:1,cats:[{id:'main',n:'Main'}],q:[{id:'a1',n:'Open quest',st:0,to:'all',o:[]},{id:'a2',n:'Hidden quest',st:0,h:1,to:'all',o:[]}]});
// ---- cron makes the daily copy
await srv.schedP();
const today=new Date().toISOString().slice(0,10);
ok(bk.map.has('snap:'+today),'cron wrote snap:'+today);
let snap=JSON.parse(bk.map.get('snap:'+today).v);
ok(snap.id===today&&snap.rows.length===8,'daily copy holds the 8 data rows ('+snap.rows.length+')');
ok(!snap.rows.some(r=>r.key.startsWith('_')),'_keepalive is not part of the copy');
ok(snap.rows.find(r=>r.key==='kch/p1').value.name==='Alexios'&&snap.rows.find(r=>r.key==='kcfg').value.spend===1,'values are intact');
const meta=bk.puts[bk.puts.length-1];
ok(meta.o.expirationTtl===14*86400,'kept 14 days (expirationTtl)');
ok(meta.o.metadata.n===8&&meta.o.metadata.manual===false&&meta.o.metadata.bytes>50,'metadata: row count, size, automatic');
ok(srv.db.has('_keepalive'),'keep-alive still runs in the same cron');
// run twice the same day → same key (no accumulation)
await srv.schedP();ok([...bk.map.keys()].filter(k=>k.startsWith('snap:')).length===1,'two runs the same day keep one daily copy');
// ---- API
let r=await fetch(B+'/api/backups');let j=await r.json();
ok(r.status===200&&j.enabled===true&&j.keepDays===14&&j.list.length===1&&j.list[0].id===today,'GET /api/backups lists the copy');
r=await fetch(B+'/api/backups',{method:'POST'});j=await r.json();
ok(r.status===200&&j.ok&&/^\d{4}-\d\d-\d\dT\d\d-\d\d-\d\dZ$/.test(j.id)&&j.manual===true&&j.n===8,'POST /api/backups makes a manual copy: '+j.id);
const manualId=j.id;
r=await fetch(B+'/api/backups');j=await r.json();
ok(j.list.length===2&&j.list[0].id===manualId&&j.list[1].id===today,'list is newest first, manual flagged: '+j.list.map(x=>x.id).join(' | '));
r=await fetch(B+'/api/backups/'+manualId);const txt=await r.text();
ok(r.status===200&&/attachment; filename="kleos-backup-/.test(r.headers.get('content-disposition')||'')&&JSON.parse(txt).rows.length===8,'download returns the whole copy as JSON');
r=await fetch(B+'/api/backups/2020-01-01');ok(r.status===404,'unknown copy → 404');
r=await fetch(B+'/api/backups/..%2f..%2fstore');ok(r.status===404,'path tricks → 404');
r=await fetch(B+'/api/backups/abc');ok(r.status===404,'malformed id → 404');
r=await fetch(B+'/api/backups',{method:'DELETE'});ok(r.status===404,'DELETE is not an operation');
// a copy never leaks _ rows or other prefixes
ok(!JSON.stringify(JSON.parse(txt)).includes('_keepalive'),'copy has no _keepalive');
// ---- gate protects the endpoints
srv.env.TABLE_CODE='Zephyr-9731';
for(const [m,p] of [['GET','/api/backups'],['POST','/api/backups'],['GET','/api/backups/'+manualId]]){r=await fetch(B+p,{method:m});ok(r.status===401,'with the gate on, '+m+' '+p.slice(0,22)+' without code → 401')}
r=await fetch(B+'/api/backups/'+manualId,{headers:H('Zephyr-9731')});ok(r.status===200,'with the code → 200');
delete srv.env.TABLE_CODE;
// ---- without the binding
srv.setBackup(false);
r=await fetch(B+'/api/backups');j=await r.json();ok(r.status===200&&j.enabled===false&&j.list.length===0,'no binding: list says enabled:false');
r=await fetch(B+'/api/backups',{method:'POST'});ok(r.status===501,'no binding: POST → 501');
r=await fetch(B+'/api/backups/'+today);ok(r.status===404,'no binding: download → 404');
srv.db.delete('_keepalive');await srv.schedP();ok(srv.db.has('_keepalive'),'no binding: cron still does the keep-alive');
srv.setBackup(true);
// ---- failure handling: Supabase down → cron reports failure, error logged, nothing half written
const k0=bk.map.size;srv.st.down=true;
let threw=false;try{await srv.schedP()}catch(e){threw=true}
ok(threw,'cron run is reported as failed when the database is unreachable');
ok(bk.map.size===k0,'a failed run writes no partial copy');
srv.st.down=false;
// backup fails but keep-alive works: still reported
const origPut=srv.env.BACKUP.put;srv.env.BACKUP.put=async()=>{throw new Error('kv down')};
srv.db.delete('_keepalive');threw=false;try{await srv.schedP()}catch(e){threw=true}
ok(threw&&srv.db.has('_keepalive'),'KV failure: keep-alive still done, run reported failed');
srv.env.BACKUP.put=origPut;
// ---- restore tool
const tool=await import(require('./paths.js').rootUrl('tools/restore-backup.mjs'));
const f='/tmp/kleos-backup-test.json';fs.writeFileSync(f,txt);
const lines=[];let res=await tool.run([f],{}, l=>lines.push(l));
ok(res.applied===false&&lines.some(l=>/dry run/.test(l))&&lines.some(l=>/kch\/p1/.test(l)),'restore tool: dry run lists rows and writes nothing');
// wreck the database, then restore
srv.db.clear();put('kch/p1',{name:'WRECKED'});put('kch/p9',{name:'Late'});put('kcfg',{spend:0});
res=await tool.run([f,'--apply'],{SUPABASE_URL:'https://fake.supabase.co',SUPABASE_SERVICE_KEY:'sb_secret_test'},()=>{});
ok(res.applied&&srv.db.get('kch/p1').value.name==='Alexios'&&srv.db.get('kcfg').value.spend===1&&srv.db.has('klog'),'restore --apply brings every row back');
ok(srv.db.has('kch/p9'),'without --prune, rows created later are kept');
res=await tool.run([f,'--apply','--prune'],{SUPABASE_URL:'https://fake.supabase.co',SUPABASE_SERVICE_KEY:'sb_secret_test'},()=>{});
ok(!srv.db.has('kch/p9')&&srv.db.has('kch/p2')&&res.removed===1,'--prune removes rows that are not in the backup');
let bad=null;try{await tool.run(['/tmp/nonexistent.json'],{},()=>{})}catch(e){bad=e}ok(!!bad,'restore tool: missing file → error');
fs.writeFileSync('/tmp/notabackup.json','{"a":1}');bad=null;try{await tool.run(['/tmp/notabackup.json'],{},()=>{})}catch(e){bad=e}ok(bad&&/not a Kleos backup/.test(bad.message),'restore tool: refuses a file that is not a backup');
bad=null;try{await tool.run([f,'--apply'],{},()=>{})}catch(e){bad=e}ok(bad&&/SUPABASE_URL/.test(bad.message),'restore tool: --apply needs the credentials');
// ---- the page
srv.db.clear();bk.map.clear();bk.lists=0;
put('kch/p1',{name:'Alexios'});put('kacc',{});put('kcfg',{spend:1});put('kq',{v:1,cats:[{id:'main',n:'Main'}],q:[{id:'a1',n:'Open quest',st:0,to:'all',o:[]}]});put('kqm',{v:1,cats:[{id:'main',n:'Main'}],q:[{id:'a1',n:'Open quest',st:0,to:'all',o:[]},{id:'a2',n:'Hidden quest',st:0,h:1,to:'all',o:[]}]});
const b=await chromium.launch();let errs=0;
const ctx=await b.newContext({viewport:{width:390,height:844},acceptDownloads:true});const A=await ctx.newPage();A.on('pageerror',e=>{errs++;console.log('PAGEERROR',e.message)});
await A.goto(B+'/');await A.waitForTimeout(700);
await A.fill('#gu','tom');await A.fill('#g1','gmpassword1');await A.fill('#g2','gmpassword1');await A.click('#ggo');await A.waitForTimeout(600);
await A.fill('#lu','tom');await A.fill('#lp','gmpassword1');await A.click('#lgo');await A.waitForTimeout(900);
await A.evaluate(()=>{S.tab='table';draw()});await A.waitForTimeout(400);
ok(!/automatic copies/i.test(await A.innerText('#app'))&&await A.evaluate(()=>!document.querySelector('[data-bkx]')&&!document.querySelector('[data-fpull]')),'the Table tab no longer has the Server or Automatic copies sections');
await A.evaluate(()=>{uiGet('adm').t='srv';uiSet('adm');S.tab='acc';draw()});await A.waitForTimeout(600);
ok(/automatic copies/i.test(await A.innerText('#app')),'GM Accounts tab has an "Automatic copies" section next to the Backup card');
ok(await A.evaluate(()=>!!document.querySelector('[data-bki]')&&!!document.querySelector('[data-bkx]')),'the manual Backup card (Export / Import) is still there');
ok(bk.lists===0,'closed section: nothing requested (no KV reads while it is folded): '+bk.lists);
await A.evaluate(()=>{document.querySelector('[data-fold="tb_bka"]').open=true});await A.waitForTimeout(700);
ok(bk.lists===1,'opening it loads the list once: '+bk.lists);
let tx=await A.innerText('#bkb');
ok(/No copy yet/.test(tx)&&/Back up now/.test(tx)&&/kept 14 days/.test(tx),'empty list explains itself');
await A.click('#bkn');await A.waitForTimeout(900);
tx=await A.innerText('#bkb');
ok(/Manual/.test(tx)&&/rows/.test(tx)&&/KB/.test(tx),'"Back up now" adds a manual copy to the list');
ok(bk.map.size===1,'one copy stored');
await A.evaluate(async()=>{await store.af('/api/backups',{method:'POST'})});
const [dl]=await Promise.all([A.waitForEvent('download'),A.click('[data-bd]')]);
const path=await dl.path();const saved=JSON.parse(fs.readFileSync(path,'utf8'));
ok(/^kleos-backup-\d{4}-\d\d-\d\dT\d\d-\d\d-\d\dZ\.json$/.test(dl.suggestedFilename()),'download file name: '+dl.suggestedFilename());
ok(saved.app==='kleos'&&saved.format===1&&saved.data&&saved.data.kch&&saved.data.kch.p1&&saved.data.kch.p1.name==='Alexios','downloaded file is in the standard backup format with the sheets');
ok(Object.keys(saved.data).sort().join()==='kacc,kbal,kcfg,kch,klog,klogarc,kq,kqm'.split(',').sort().join(),'same eight data sets as "Export backup"');
ok(saved.data.kqm&&saved.data.kqm.q.length===2&&saved.data.kq.q.length===1,'the quests are in the backup (hidden ones in the master list only)');
const parsed=await A.evaluate(t=>{try{const o=bkParse(t);return{ok:true,n:Object.keys(o.data.kch).length}}catch(e){return{ok:false,e:e.message}}},fs.readFileSync(path,'utf8'));
ok(parsed.ok&&parsed.n===1,'the page\'s own "Import a backup…" parser accepts it');
const l2=[];const r2=await tool.run([path],{},l=>l2.push(l));
ok(r2.applied===false&&l2.some(l=>/kch\/p1/.test(l))&&l2.some(l=>/kcfg/.test(l)),'the restore tool also reads this page-format file');
// no binding in the page
srv.setBackup(false);await A.reload();await A.waitForTimeout(900);
if(await A.$('#lu')){await A.fill('#lu','tom');await A.fill('#lp','gmpassword1');await A.click('#lgo');await A.waitForTimeout(900)}
await A.evaluate(()=>{uiGet('adm').t='srv';uiSet('adm');S.tab='acc';draw();document.querySelector('[data-fold="tb_bka"]').open=true});await A.waitForTimeout(700);
ok(/not set up/.test(await A.innerText('#bkb')),'no binding: the section says backups are not set up');
srv.setBackup(true);
// ---- manual copies count as writes for the rate limit
// (limit is 120/min per visitor: 130 POSTs → some 429)
let n429=0;for(let i=0;i<130;i++){const x=await fetch(B+'/api/backups',{method:'POST'});if(x.status===429)n429++}
ok(n429>0,'POST backups are rate limited like writes ('+n429+' refused of 130)');
await sleep(100);
ok(errs===0,'no page errors ('+errs+')');
console.log(`\nPASS ${pass} FAIL ${fail}`);
await b.close();srv.stop();process.exit(fail?1:0)})();
