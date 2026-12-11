const {chromium}=require('playwright');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const srv=await import(require('./paths.js').url('e2e_server.mjs'));
await srv.start();const B='http://localhost:8787';
const b=await chromium.launch();let errs=0;
const mk=async()=>{const ctx=await b.newContext({viewport:{width:390,height:844}});await ctx.addInitScript(()=>{try{if(window.top===window&&window.name!=='keep')localStorage.removeItem('kleos_session')}catch(e){}});await ctx.addInitScript(()=>{try{localStorage.setItem('kleos_ui_fd',JSON.stringify({cr_pow:1,cr_prk:1,cr_gp:1,cr_fra:1,pwf_0:1,pwf_1:1,pwf_2:1,pwf_3:1,pwf_4:1,pwf_5:1,pwe_0:1,pwe_1:1,pwe_2:1,pwe_3:1,pwe_4:1,pwe_5:1,cr_itm:1,gt_lock:1,gt_fra:1,gt_ab:1,gt_sh:1,sh_name:1,sh_sp:1,sh_story:1,sh_goals:1,sh_bonds:1,sh_looks:1,sh_notes:1,sh_acc:1}))}catch(e){}});const p=await ctx.newPage();p.on('pageerror',e=>{errs++;console.log('PAGEERR',e.message)});return p};

// ---- API surface
let r=await fetch(B+'/api/health');ok(r.status===200&&(await r.json()).ok===true,'health ok');
r=await fetch(B+'/api/store/foo');ok(r.status===404,'unknown key → 404');
r=await fetch(B+'/api/store/_keepalive');ok(r.status===404,'_keepalive not readable through the API');
r=await fetch(B+'/api/health',{headers:{Origin:'https://evil.example'}});ok(r.status===403,'foreign Origin → 403');
r=await fetch(B+'/api/health',{headers:{'Sec-Fetch-Site':'cross-site'}});ok(r.status===403,'cross-site request → 403');
r=await fetch(B+'/api/store/kcfg',{method:'PUT',headers:{'content-type':'application/json'},body:'x'.repeat(1_200_000)});ok(r.status===413,'oversized body → 413');
r=await fetch(B+'/api/store/kcfg',{method:'PUT',headers:{'content-type':'application/json'},body:'{bad'});ok(r.status===400,'bad JSON → 400');
r=await fetch(B+'/api/store/kch',{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify({changed:{'../x':{a:1}},removed:[]})});ok(r.status===400,'bad character id → 400');
r=await fetch(B+'/api/store/kcfg',{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify({value:null})});ok(r.status===400,'null value refused');
r=await fetch(B+'/');ok(r.status===200&&(await r.text()).includes('Kleos')&&r.headers.get('x-content-type-options')==='nosniff','"/" serves the site');
r=await fetch(B+'/api/snapshot');const s0=await r.json();ok(JSON.stringify(s0)==='{"revs":{},"data":{}}','empty database → empty snapshot');

// ---- first launch through the real page (no window.storage → API mode)
const A=await mk();
await A.goto(B+'/');await A.waitForTimeout(600);
ok(/First launch/i.test(await A.innerText('#app')),'empty DB → first launch screen');
await A.fill('#gu','tom');await A.fill('#g1','gmpassword1');await A.fill('#g2','gmpassword1');await A.click('#ggo');await A.waitForTimeout(500);
const keys=()=>[...srv.db.keys()].sort().join(',');
console.log(keys());
ok(srv.db.has('kacc')&&![...srv.db.keys()].some(k=>k.startsWith('kch/')),'first launch: GM account stored, NO sample sheets created');
await A.evaluate(async()=>{S.ch.p1=newChar("Player 1");S.ch.p2=newChar("Player 2");S.ch.p3=newChar("Player 3");await save()});await A.waitForTimeout(400);
ok(srv.db.has('kch/p1')&&srv.db.has('kch/p2')&&srv.db.has('kch/p3'),'3 characters stored (one row per character)');

// ---- two clients, simultaneous saves on different characters
await A.evaluate(async()=>{ACC.u.x={id:'p1',h:'x',must:0,off:0};await saveAcc()});
const Bp=await mk();await Bp.goto(B+'/');await Bp.waitForTimeout(600);
ok(/Login/i.test(await Bp.innerText('#app')),'second client sees the login screen (data read from server)');
for(const [pg,role,me] of [[A,'mj','mj'],[Bp,'player','p1']])await pg.evaluate(async([role,me])=>{S.user='x';S.role=role;S.me=me;S.tab=role==='mj'?'table':'combat';draw()},[role,me]);
await A.waitForTimeout(200);
await Promise.all([
 A.evaluate(async()=>{S.ch.p2.name="Brienne";S.ch.p2.hp=3;await save("GM edit")}),
 Bp.evaluate(async()=>{S.ch.p1.name="Alexios";S.ch.p1.hp=5;await save("player edit")})]);
await A.waitForTimeout(400);
ok(srv.db.get('kch/p1').value.name==='Alexios'&&srv.db.get('kch/p2').value.name==='Brienne','both simultaneous edits persisted (no overwrite)');
ok(srv.db.get('kch/p1').value.hp===5&&srv.db.get('kch/p2').value.hp===3,'values correct');
// each client picks the other's change through the poll (4 s)
await A.waitForTimeout(5200);
const seenA=await A.evaluate(()=>S.ch.p1.name+'/'+S.ch.p1.hp),seenB=await Bp.evaluate(()=>S.ch.p2.name+'/'+S.ch.p2.hp);
ok(seenA==='Alexios/5','GM client sees the player edit after polling: '+seenA);
ok(seenB==='Brienne/3','player client sees the GM edit after polling: '+seenB);
// stale client must not overwrite: B changes only p1 now, p2 stays as GM wrote
await Bp.evaluate(async()=>{S.ch.p1.hp=6;await save()});await Bp.waitForTimeout(300);
ok(srv.db.get('kch/p2').value.hp===3&&srv.db.get('kch/p1').value.hp===6,'saving one character leaves the others untouched');

// ---- snapshot is small when nothing changed
await A.waitForTimeout(5200);srv.st.bytes.snap=[];await A.waitForTimeout(8500);
const sizes=srv.st.bytes.snap;console.log('snapshot sizes during idle',sizes);
ok(sizes.length>=2&&sizes.every(n=>n<400),'idle polls return tiny responses (no data re-sent)');

// ---- shared settings (GM perks) travel through kcfg
await A.evaluate(async()=>{S.cfg.gp=[{id:'g1',n:'Blessing',d:'x',to:'all'}];S.rev=(S.rev||0)+1;await store.set('kcfg',S.cfg)});
await Bp.waitForTimeout(5200);
ok(await Bp.evaluate(()=>(S.cfg.gp||[]).length===1),'cfg change reaches the other client');

// ---- deleting a character
await A.evaluate(async()=>{delete S.ch.p3;await save("remove p3")});await A.waitForTimeout(300);
ok(!srv.db.has('kch/p3')&&srv.db.has('kch/p1'),'deleted character removed from the database only');
await Bp.waitForTimeout(5200);
ok(await Bp.evaluate(()=>!S.ch.p3&&!!S.ch.p1),'deletion reaches the other client');

// ---- keep-alive
const before=srv.db.get('_keepalive');
await srv.sched();await sleep(100);
const ka=srv.db.get('_keepalive');
ok(!before&&ka&&ka.value.at&&Date.now()-Date.parse(ka.value.at)<5000,'cron writes _keepalive: '+(ka&&ka.value.at));
srv.st.log.length=0;await srv.sched();await sleep(100);
ok(srv.st.log.some(l=>l.startsWith('POST'))&&srv.st.log.some(l=>l.startsWith('GET')),'keep-alive does a real write and a real read');
const sn=await (await fetch(B+'/api/snapshot')).json();
ok(!JSON.stringify(sn).includes('_keepalive'),'keep-alive row never exposed to the site');

// ---- Supabase paused / unreachable
srv.st.down=true;
await Bp.evaluate(async()=>{S.ch.p1.hp=2;await save()});await Bp.waitForTimeout(300);
ok((await Bp.innerText('#toast')).includes('Could not save'),'failed save shows a visible message');
ok(srv.db.get('kch/p1').value.hp===6,'server data untouched while down');
srv.st.down=false;
await Bp.evaluate(async()=>{await save()});await Bp.waitForTimeout(300);
ok(srv.db.get('kch/p1').value.hp===2,'next save retries the failed change automatically');
srv.st.down=true;
const C=await mk();await C.goto(B+'/');await C.waitForTimeout(800);
ok(/Cannot reach the server/.test(await C.innerText('#app')),'load failure shows a clear message, never an empty site');
ok(srv.db.has('kacc'),'a failed load never overwrites data');
srv.st.down=false;await C.click('#rtry');await C.waitForTimeout(800);
ok(/Login/i.test(await C.innerText('#app')),'Retry works once the server is back');


// ---- login screen always reads fresh accounts (player account created after the page was opened)
const L=await mk();await L.goto(B+'/');await L.waitForTimeout(600);
await A.evaluate(async()=>{ACC.u.bob={id:"p1",h:await hashPw("bob","bobpassword1"),must:0,off:0};await saveAcc()});
await L.fill('#lu','bob');await L.fill('#lp','bobpassword1');await L.click('#lgo');await L.waitForTimeout(700);
ok(await L.evaluate(()=>S.role==="player"&&S.me==="p1"&&!!S.ch.p1),'player created after page load can log in without refreshing');
// ---- GM manages accounts and sheets on an empty site
srv.db.clear();
const G=await mk();await G.goto(B+'/');await G.waitForTimeout(500);
await G.fill('#gu','tom');await G.fill('#g1','gmpassword1');await G.fill('#g2','gmpassword1');await G.click('#ggo');await G.waitForTimeout(600);
ok(![...srv.db.keys()].some(k=>k.startsWith('kch/')),'new site has no sample sheets');
const login=async(pg,u,p)=>{await pg.fill('#lu',u);await pg.fill('#lp',p);await pg.click('#lgo');await pg.waitForTimeout(600)};
if(!(await G.$('#lu')))await G.evaluate(()=>{S.me=null;S.role=null;draw()});
await login(G,'tom','gmpassword1');
ok(await G.evaluate(()=>S.role==='mj'),'GM logs in on a site with no sheets');
ok(!/local test/i.test(await G.innerText('header'))&&!/local test/i.test(await G.title()),'header and title no longer say "local test"');
const e0=errs;
for(const t of ['table','quests','map','create','pks','acc']){await G.click('[data-t="'+t+'"]');await G.waitForTimeout(150)}
ok(errs===e0,'every GM tab opens with zero sheets without errors');
await G.click('[data-t="table"]');ok(/No player sheets yet/.test(await G.innerText('#app')),'Table tab explains there are no sheets yet');
await G.click('[data-t="create"]');await G.fill('#cn','Test');await G.click('#cok');await G.waitForTimeout(200);
ok(/No player sheet yet/.test(await G.innerText('#toast'))&&errs===e0,'creating something with no sheet gives a message, not an error');
await G.click('[data-t="acc"]');
await G.fill('#nu','alice');await G.fill('#nn','Alice');await G.click('#nok');await G.waitForTimeout(500);
const rowsKch=()=>[...srv.db.keys()].filter(k=>k.startsWith('kch/'));
ok(rowsKch().length===1&&srv.db.get('kacc').value.alice,'account + new sheet created: '+rowsKch());
await G.evaluate(async()=>{S.ch.o1=newChar("Orphan 1");S.ch.o2=newChar("Orphan 2");await save()});await G.waitForTimeout(400);
await G.click('[data-t="table"]');await G.click('[data-t="acc"]');
ok(/sheets without an account/i.test(await G.innerText('#app'))&&(await G.$$('[data-fd]')).length===2,'sheets without an account are listed (2) and Alice\'s sheet is not');
// a second GM screen, to check that deletions propagate
const G2=await mk();await G2.goto(B+'/');await G2.waitForTimeout(500);await login(G2,'tom','gmpassword1');
await G.click('[data-fd="o1"]');await G.waitForTimeout(150);ok(/Delete the character sheet of/.test(await G.innerText('#modal')),'deleting a sheet asks for confirmation');
await G.click('#cn');await G.waitForTimeout(150);ok(srv.db.has('kch/o1'),'Cancel keeps the sheet');
await G.click('[data-fd="o1"]');await G.click('#cy');await G.waitForTimeout(500);
ok(!srv.db.has('kch/o1')&&srv.db.has('kch/o2')&&rowsKch().length===2,'orphan sheet deleted from the database only');
ok((await G.$$('[data-fd]')).length===1&&/sheet deleted: Orphan 1/.test(await G.evaluate(()=>S.log[0])),'list updated and action logged');
// account deletion removes its sheet too
const aliceId=srv.db.get('kacc').value.alice.id;
await G.click('[data-ad="alice"]');await G.click('#cy');await G.waitForTimeout(500);
ok(!srv.db.get('kacc').value.alice&&!srv.db.has('kch/'+aliceId),'deleting an account removes the account and its sheet');
await G.click('[data-fd="o2"]');await G.click('#cy');await G.waitForTimeout(500);
ok(rowsKch().length===0,'last sheet deleted: no character rows left');
await G2.waitForTimeout(5000);
ok(await G2.evaluate(()=>Object.keys(S.ch).length===0),'other GM screen sees the sheets disappear (empty list handled by the poll)');
await G.evaluate(async()=>{S.ch.n1=newChar("After empty");await save()});await G.waitForTimeout(400);
ok(rowsKch().join()==='kch/n1','saving works again after the site was emptied');
// account whose sheet is missing cannot log in
await G.evaluate(async()=>{ACC.u.ghost={id:"zz",h:await hashPw("ghost","ghostpass1"),must:0,off:0};await saveAcc()});
const H=await mk();await H.goto(B+'/');await H.waitForTimeout(500);await login(H,'ghost','ghostpass1');
ok(/No character sheet is linked/.test(await H.innerText('#app'))&&errs===e0,'account without a sheet gets a clear message at login');
ok(errs===e0,'no page error during the whole block');

// ---- session log archive through the real API (own key, never in the poll snapshot)
const e1=errs;
await G.click('[data-t="acc"]');await G.click('[data-adm="log"]');await G.waitForTimeout(700);
ok(/Previous sessions/.test(await G.innerText('#app')),'archive section loads from the server');
await G.evaluate(async()=>{await save("first note","GM");await save("second note","GM")});await G.waitForTimeout(300);
await G.fill('#sln','Test session');await G.click('#slnew');await G.click('#cy');await G.waitForTimeout(800);
ok(srv.db.has('klogarc')&&srv.db.get('klogarc').value.length===1&&srv.db.get('klogarc').value[0].n==='Test session','archive stored in its own row (klogarc)');
ok(srv.db.get('klog').value.length===1,'live log restarted with a single entry');
const snapA=await (await fetch(B+'/api/snapshot')).json();ok(!('klogarc' in snapA.data)&&!('klogarc' in snapA.revs),'archive never part of the poll snapshot');
r=await fetch(B+'/api/store/klogarc');ok(r.status===200&&(await r.json()).value.length===1,'archive readable on request');
r=await fetch(B+'/api/store/klogarcx');ok(r.status===404,'other keys still refused');
await G.reload();await G.waitForTimeout(600);await login(G,'tom','gmpassword1');await G.click('[data-t="acc"]');await G.click('[data-adm="log"]');await G.waitForTimeout(800);
ok(await G.evaluate(()=>S.arc&&S.arc.length===1&&S.arc[0].n==='Test session'&&/Previous sessions\s*1/.test(document.querySelector('details[data-lg="arc"]').innerText)),'archive survives a page reload');
await G.evaluate(async()=>{S.log=[];await save();draw()});await G.waitForTimeout(300);
ok(errs===e1,'no page error during the archive checks');

// ---- two visitors on an empty site: second one cannot become a second GM
srv.db.clear();
const V1=await mk(),V2=await mk();await V1.goto(B+'/');await V2.goto(B+'/');await V1.waitForTimeout(500);
for(const [pg,u] of [[V1,'gm1'],[V2,'gm2']]){await pg.fill('#gu',u);await pg.fill('#g1','password123');await pg.fill('#g2','password123')}
await V1.click('#ggo');await V1.waitForTimeout(700);await V2.click('#ggo');await V2.waitForTimeout(700);
const acc=srv.db.get('kacc').value;ok(Object.keys(acc).join()==='gm1'&&!acc.gm2,'second first-launch visitor cannot create a second GM: '+Object.keys(acc));
ok(/Login/i.test(await V2.innerText('#app')),'second visitor is sent to the login screen');


// ---- API worker unconfigured
const w=(await import(require('./paths.js').rootUrl('worker/index.js'))).default;
const res=await w.fetch(new Request('http://localhost:8787/api/health'),{});ok(res.status===500,'missing secrets → clear 500');

// ---- purse over the real API + legacy sheets (no `cash` field) are not rewritten
srv.db.clear();
const M=await mk();await M.goto(B+'/');await M.waitForTimeout(500);
await M.fill('#gu','tom');await M.fill('#g1','gmpassword1');await M.fill('#g2','gmpassword1');await M.click('#ggo');await M.waitForTimeout(600);
const nowIso=new Date().toISOString();
srv.db.set('kch/L1',{value:{name:'Legacy 1',hp:7,max:10},updated_at:nowIso});
srv.db.set('kch/L2',{value:{name:'Legacy 2',hp:9,max:10},updated_at:nowIso});
const M2=await mk();await M2.goto(B+'/');await M2.waitForTimeout(700);await login(M2,'tom','gmpassword1');
ok(await M2.evaluate(()=>S.ch.L1.cash===0&&S.ch.L2.cash===0),'legacy sheets load with an empty purse');
await M2.evaluate(()=>{S.role="mj";S.me="L1";S.spy="L1";S.tab="inv";draw()});await M2.waitForTimeout(200);
await M2.click('[data-purse="L1"]');await M2.waitForTimeout(100);await M2.fill('#cash_L1','3');await M2.selectOption('#cu_L1','100');await M2.click('[data-cc="L1|1"]');await M2.waitForTimeout(700);
ok(srv.db.get('kch/L1').value.cash===300,'purse saved to the database through the API: '+srv.db.get('kch/L1').value.cash);
ok(!('cash' in srv.db.get('kch/L2').value),'the other legacy sheet was NOT rewritten by that save');
await M2.click('[data-purse="L1"]');await M2.waitForTimeout(100);await M2.fill('#cash_L1','5');await M2.selectOption('#cu_L1','100');await M2.click('[data-cc="L1|-1"]');await M2.waitForTimeout(400);
ok(srv.db.get('kch/L1').value.cash===300&&/Not enough money/.test(await M2.innerText('#pmerr')),'removing more than the purse holds is refused (nothing sent)');
await M2.fill('#cash_L1','1');await M2.selectOption('#cu_L1','100');await M2.click('[data-cc="L1|-1"]');await M2.waitForTimeout(700);
ok(srv.db.get('kch/L1').value.cash===200,'GM removes 1 mina from the live view: '+srv.db.get('kch/L1').value.cash);
await M.evaluate(()=>{S.me=null;S.role=null;draw()});
await M.waitForTimeout(100);
await M.goto(B+'/');await M.waitForTimeout(600);await login(M,'tom','gmpassword1');
await M.evaluate(()=>{S.role="mj";S.me="L1";S.spy="L1";S.tab="inv";draw()});await M.waitForTimeout(200);
ok(await M.getAttribute('#app .pc','aria-label')==='2 minas','a second screen shows the new purse after reload');
ok(errs===e0,'no page error during the purse block');

// ---- session of 24 h, forced logout on disable, force server update
srv.db.clear();
const GA=await mk();await GA.goto(B+'/');await GA.waitForTimeout(500);
await GA.fill('#gu','tom');await GA.fill('#g1','gmpassword1');await GA.fill('#g2','gmpassword1');await GA.click('#ggo');await GA.waitForTimeout(600);
await login(GA,'tom','gmpassword1');
ok(await GA.evaluate(()=>S.role==="mj"&&!!localStorage.getItem("kleos_session")),'GM login stores the session');
await GA.evaluate(()=>{window.name="keep"});await GA.goto(B+'/');await GA.waitForTimeout(800);
ok(await GA.evaluate(()=>S.role==="mj"&&S.me==="mj")&&!(await GA.$('#lu')),'page refresh: still logged in, no new login');
await GA.evaluate(async()=>{S.ch.zc=newChar("Zoe");ACC.u.zoe={id:"zc",h:await hashPw("zoe","zoepassword1"),must:0,off:0};await saveAcc();await save()});
const PZ=await mk();await PZ.goto(B+'/');await PZ.waitForTimeout(600);await login(PZ,'zoe','zoepassword1');
ok(await PZ.evaluate(()=>S.role==="player"&&S.me==="zc"&&!!localStorage.getItem("kleos_session")),'player logs in, session stored');
await PZ.evaluate(()=>{window.name="keep"});await PZ.reload();await PZ.waitForTimeout(800);
ok(await PZ.evaluate(()=>S.me==="zc"&&S.role==="player"&&S.tab==="combat"),'player refresh: still logged in');
await PZ.evaluate(()=>{const o=JSON.parse(localStorage.getItem("kleos_session"));o.t=Date.now()-23*3600e3;localStorage.setItem("kleos_session",JSON.stringify(o))});await PZ.reload();await PZ.waitForTimeout(800);
ok(await PZ.evaluate(()=>S.me==="zc"),'session at 23 h still valid');
await PZ.evaluate(()=>{const o=JSON.parse(localStorage.getItem("kleos_session"));o.t=Date.now()-25*3600e3;localStorage.setItem("kleos_session",JSON.stringify(o))});await PZ.reload();await PZ.waitForTimeout(800);
ok(await PZ.evaluate(()=>!S.me&&localStorage.getItem("kleos_session")===null)&&!!(await PZ.$('#lu')),'session older than 24 h: login required, session dropped');
await login(PZ,'zoe','zoepassword1');
await PZ.click('#exit');await PZ.waitForTimeout(200);
ok(await PZ.evaluate(()=>localStorage.getItem("kleos_session")===null),'Exit forgets the session');
await PZ.reload();await PZ.waitForTimeout(700);ok(!!(await PZ.$('#lu')),'after Exit and a refresh: login screen');
await login(PZ,'zoe','zoepassword1');
const goodH=await GA.evaluate(()=>ACC.u.zoe.h);
await GA.evaluate(async()=>{ACC.u.zoe.h=await hashPw("zoe","another-password-9");await saveAcc()});
await PZ.reload();await PZ.waitForTimeout(800);
ok(await PZ.evaluate(()=>!S.me)&&!!(await PZ.$('#lu')),'password changed elsewhere: old session refused');
await GA.evaluate(async h=>{ACC.u.zoe.h=h;await saveAcc()},goodH);
await login(PZ,'zoe','zoepassword1');
// disable
await GA.evaluate(()=>{S.tab="acc";draw()});await GA.waitForTimeout(200);
await GA.click('[data-ao="zoe"]');await GA.waitForTimeout(600);
ok(srv.db.get('kacc').value.zoe.off===1,'GM disables the account');
await PZ.evaluate(()=>{store.fresh();return poll()});await PZ.waitForTimeout(300);
ok(await PZ.evaluate(()=>!S.me&&localStorage.getItem("kleos_session")===null)&&/disabled by the GM/.test(await PZ.innerText('#app')),'disabled player is logged out at the next refresh, with a message');
const hpK=srv.db.get('kch/zc').value.hp;await PZ.evaluate(async()=>{S.ch.zc.hp=2;await save("write after the forced logout")});await PZ.waitForTimeout(400);
ok(srv.db.get('kch/zc').value.hp===hpK&&!JSON.stringify(srv.db.get('klog')?.value||[]).includes('after the forced logout'),'once logged out, nothing is written any more (even by a pending action)');
await PZ.reload();await PZ.waitForTimeout(700);ok(!!(await PZ.$('#lu')),'a refresh does not bring a disabled player back');
await GA.click('[data-ao="zoe"]');await GA.waitForTimeout(600);
ok(srv.db.get('kacc').value.zoe.off===0,'GM enables the account again');
await login(PZ,'zoe','zoepassword1');
ok(await PZ.evaluate(()=>S.me==="zc"),'re-enabled player can log in');
const hp0=srv.db.get('kch/zc').value.hp;
await PZ.waitForTimeout(1800);
await GA.click('[data-ao="zoe"]');await GA.waitForTimeout(600);
await PZ.evaluate(async()=>{S.ch.zc.hp=1;await save("late edit after disable")});await PZ.waitForTimeout(500);
ok(srv.db.get('kch/zc').value.hp===hp0,'a disabled player cannot write anything more (GM version kept)');
ok(await PZ.evaluate(()=>!S.me)&&/disabled by the GM/.test(await PZ.innerText('#app')),'and is logged out on the spot');
ok(!JSON.stringify(srv.db.get('klog')?.value||[]).includes('late edit'),'no log line from the blocked edit');
await GA.click('[data-ao="zoe"]');await GA.waitForTimeout(600);
await login(PZ,'zoe','zoepassword1');
// deleted account
await GA.waitForTimeout(100);
// reload from server (the GM screen takes the server version; nothing is written)
await GA.evaluate(()=>{uiGet("adm").t="srv";S.tab="acc";draw()});await GA.waitForTimeout(250);
await GA.evaluate(()=>{document.querySelector('details[data-fold="tb_srv"]').open=true});
ok(!(await GA.evaluate(()=>!!document.querySelector('[data-fpush]'))),'no push-to-server button any more');
const srvHp=srv.db.get('kch/zc').value.hp,srvName=srv.db.get('kch/zc').value.name,logBefore=JSON.stringify(srv.db.get('klog').value),putsBefore=JSON.stringify([...srv.db.entries()].map(([k,v])=>[k,v.updated_at]));
await GA.evaluate(()=>{S.ch.zc.hp=4;S.ch.zc.name="Local only edit"});
srv.db.set('kch/ghost',{value:{name:'Ghost',hp:1,max:1},updated_at:new Date().toISOString()});
const putsMid=JSON.stringify([...srv.db.entries()].map(([k,v])=>[k,v.updated_at]));
await GA.evaluate(()=>document.querySelector('[data-fpull]').click());await GA.waitForTimeout(1200);
ok(await GA.evaluate(([h,n])=>S.ch.zc.hp===h&&S.ch.zc.name===n,[srvHp,srvName]),'reload: the GM screen takes the server version of a sheet (local edit dropped)');
ok(await GA.evaluate(()=>!!S.ch.ghost),'reload: a sheet that exists only on the server appears');
ok(/Reloaded from the server at/.test(await GA.innerText('#app')),'reload: confirmation shown');
ok(JSON.stringify(srv.db.get('klog').value)===logBefore,'reload: the log on the server is untouched');
ok(JSON.stringify([...srv.db.entries()].map(([k,v])=>[k,v.updated_at]))===putsMid,'reload: nothing was written to the server');
ok(srv.db.get('kch/zc').value.hp===srvHp&&srv.db.get('kch/zc').value.name===srvName,'reload: the server sheet is unchanged');
ok(!!srv.db.get('kacc').value.zoe&&!!srv.db.get('kacc').value.tom,'reload: accounts kept');
await GA.evaluate(()=>{window._pend=1;document.querySelector('[data-fpull]').click()});await GA.waitForTimeout(300);
ok(/save is in progress/i.test(await GA.innerText('#toast')),'reload refuses while a save is running');
await GA.evaluate(()=>{window._pend=0;$("#toast").innerHTML=""});
srv.db.delete('kch/ghost');
await GA.evaluate(()=>{store.fresh();return poll()});await GA.waitForTimeout(500);
// header refresh button (GM live view + player)
const setSrv=(id,fn)=>{const r=srv.db.get('kch/'+id);fn(r.value);r.updated_at=new Date(Date.now()+1000*(++rfN)).toISOString();srv.db.set('kch/'+id,r)};let rfN=0;
await GA.evaluate(()=>{window._poll0=window.poll;window.poll=async()=>{}});await PZ.evaluate(()=>{window._poll0=window.poll;window.poll=async()=>{}});
ok(await GA.evaluate(()=>getComputedStyle(document.querySelector('#rf')).display!=='none')&&await PZ.evaluate(()=>getComputedStyle(document.querySelector('#rf')).display!=='none'),'refresh button visible for the GM and for the player');
await GA.evaluate(()=>{S.spy="zc";S.me="zc";S.tab="combat";draw()});await GA.waitForTimeout(250);
setSrv('zc',v=>{v.hp=7});
const t0=Date.now();await GA.click('#rf');await GA.waitForTimeout(500);
ok(await GA.evaluate(()=>S.ch.zc.hp===7),'GM live view: one click shows the server change ('+(Date.now()-t0)+' ms)');
ok(await GA.evaluate(()=>S.spy==="zc"&&S.tab==="combat"),'GM stays on the same live sheet and tab');
ok(/Up to date/.test(await GA.innerText('#toast')),'GM sees a short "Up to date" note');
setSrv('zc',v=>{v.hp=5});
await PZ.click('#rf');await PZ.waitForTimeout(500);
ok(await PZ.evaluate(()=>S.ch.zc.hp===5),'player: one click shows the server change');
ok(await PZ.evaluate(()=>!!S.me&&S.role==="player"),'player stays logged in');
await GA.evaluate(()=>{$("#toast").innerHTML='<div class="toast"><span>x</span><button id="un">Undo</button></div>'});
setSrv('zc',v=>{v.hp=6});await GA.click('#rf');await GA.waitForTimeout(500);
ok(await GA.evaluate(()=>S.ch.zc.hp===6&&!!document.querySelector('#un')),'refresh does not hide a pending Undo');
await GA.evaluate(()=>{$("#toast").innerHTML="";S.spy=null;S.me="mj";S.tab="table";draw()});
// disabled player pressing refresh is logged out
{const r=srv.db.get('kacc');r.value.zoe.off=1;r.updated_at=new Date(Date.now()+1000*(++rfN)).toISOString();srv.db.set('kacc',r)}
await PZ.click('#rf');await PZ.waitForTimeout(500);
ok(await PZ.evaluate(()=>!S.me)&&/disabled by the GM/.test(await PZ.innerText('#app')),'a disabled player who refreshes is logged out');
ok(await PZ.evaluate(()=>getComputedStyle(document.querySelector('#rf')).display==='none'),'refresh button hidden on the login screen');
{const r=srv.db.get('kacc');r.value.zoe.off=0;r.updated_at=new Date(Date.now()+1000*(++rfN)).toISOString();srv.db.set('kacc',r)}
await GA.evaluate(()=>{window.poll=window._poll0});await PZ.evaluate(()=>{window.poll=window._poll0});
await login(PZ,'zoe','zoepassword1');
ok(errs===e0,'no page error during the session block');

// ---- request limits (placed last: counters live for the current minute)
const call=(ip,path='/api/store/foo',method='GET')=>fetch(B+path,{method,headers:{'cf-connecting-ip':ip,'content-type':'application/json'},body:method==='PUT'?JSON.stringify({value:{a:1}}):undefined}).then(r=>r.status);
let codes=[];for(let i=0;i<320;i++)codes.push(await call('9.9.9.9'));
ok(codes.slice(0,300).every(c=>c===404)&&codes.slice(300).every(c=>c===429),'one visitor: first 300 requests/min served, then 429 ('+codes.filter(c=>c===429).length+' blocked)');
ok(await call('8.8.8.8')===404,'another visitor is unaffected');
const r429=await fetch(B+'/api/health',{headers:{'cf-connecting-ip':'9.9.9.9'}});ok(r429.status===429&&r429.headers.get('retry-after')==='30','429 carries Retry-After');
ok((await call('2001:db8:1:2::5'))===404&&(await call('2001:db8:1:2:aaaa::9'))===404,'IPv6 visitor served');
let v6=[];for(let i=0;i<300;i++)v6.push(await call('2001:db8:1:2:'+i.toString(16)+'::1'));
ok(v6.slice(-2).every(c=>c===429)&&v6.filter(c=>c===429).length===2,'rotating inside one IPv6 /64 does not escape the limit');
let wc=[];for(let i=0;i<130;i++)wc.push(await call('7.7.7.7','/api/store/kcfg','PUT'));
ok(wc.slice(0,120).every(c=>c===200)&&wc.slice(120).every(c=>c===429),'saves limited to 120/min per visitor ('+wc.filter(c=>c===429).length+' blocked)');
ok((await call('7.7.7.8'))===404&&(await call('7.7.7.8','/api/snapshot'))===200,'other visitors still read and the site still works');
let g=[];for(let i=0;i<1300;i++)g.push(await call('10.'+(i>>8)+'.'+(i&255)+'.1'));
ok(g.filter(c=>c===429).length>0&&g.slice(-5).every(c=>c===429),'whole-site cap kicks in under a distributed flood ('+g.filter(c=>c===429).length+' blocked)');
// The page side of the flood (toast "Too many requests", back-off while on hold) is checked by ratelimit_page.js:
// here it depended on which other pages were still polling and on the state of page Bp, so it was not repeatable.
console.log('errors',errs);await b.close();srv.stop();process.exit(0)})();
