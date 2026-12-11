const {chromium}=require('playwright');
let pass=0,fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);c?pass++:fail++};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const srv=await import(require('./paths.js').url('e2e_server.mjs'));await srv.start();const B='http://localhost:8787';
delete srv.env.TABLE_CODE;srv.db.clear();
const put=(key,body,h={})=>fetch(B+'/api/store/'+key,{method:'PUT',headers:{'content-type':'application/json',...h},body:JSON.stringify(body)});
// ================= Worker: version check =================
let r=await put('kcfg',{value:{a:1}});let j=await r.json();
ok(r.status===200&&j.ok===true&&/#1$/.test(j.rev),'plain write (no base) works and returns a revision: '+j.rev);const rev1=j.rev;
r=await put('kcfg',{value:{a:2},base:rev1});j=await r.json();ok(r.status===200&&j.ok&&j.rev!==rev1,'write with the current revision is accepted, new revision');const rev2=j.rev;
r=await put('kcfg',{value:{a:3},base:rev1});j=await r.json();
ok(r.status===409&&j.conflict===true&&j.value.a===2&&j.rev===rev2,'write with an old revision → 409 with the current value and revision');
ok(srv.db.get('kcfg').value.a===2,'the refused write changed nothing');
r=await put('kcfg',{value:{a:4},base:rev2});ok(r.status===200&&srv.db.get('kcfg').value.a===4,'retry with the revision from the 409 → accepted');
r=await put('kcfg',{value:{a:5}});ok(r.status===200&&srv.db.get('kcfg').value.a===5,'no base = plain write (old pages keep working)');
r=await put('klog',{value:[[1,'GM','x']],base:'2020-01-01T00:00:00.000Z#1'});ok(r.status===200&&srv.db.has('klog'),'base for a row that does not exist yet → plain write, row created');
const snap=await (await fetch(B+'/api/snapshot')).json();
r=await put('kcfg',{value:{a:7},base:snap.revs.kcfg});ok(r.status===200,'revision string from /api/snapshot ("time#count") is accepted as base');
r=await put('kcfg',{value:null,base:snap.revs.kcfg});ok(r.status===400,'null value still refused with a base');
r=await put('kch',{changed:{p1:{name:'A'}},removed:[]});j=await r.json();ok(r.status===200&&j.ok===true,'character writes are unchanged');
// two writers, same base: exactly one wins
const s2=await (await fetch(B+'/api/snapshot')).json();const bs=s2.revs.kbal||null;
await put('kbal',{value:{l:2,d:2,h:[]}});const s3=await (await fetch(B+'/api/snapshot')).json();
const rs=await Promise.all([put('kbal',{value:{l:1,d:3,h:[]},base:s3.revs.kbal}),put('kbal',{value:{l:3,d:1,h:[]},base:s3.revs.kbal})]);
const codes=rs.map(x=>x.status).sort();ok(codes[0]===200&&codes[1]===409,'two simultaneous writes from the same revision: one accepted, one refused ('+codes+')');
// ================= merge function (in the page) =================
const b=await chromium.launch();let errs=0;
const mk=async()=>{const ctx=await b.newContext({viewport:{width:390,height:844}});await ctx.addInitScript(()=>{try{if(window.top===window&&window.name!=='keep')localStorage.removeItem('kleos_session')}catch(e){}});const p=await ctx.newPage();p.on('pageerror',e=>{errs++;console.log('PAGEERROR',e.message)});return p};
srv.db.clear();
const A=await mk();await A.goto(B+'/');await A.waitForTimeout(700);
await A.fill('#gu','tom');await A.fill('#g1','gmpassword1');await A.fill('#g2','gmpassword1');await A.click('#ggo');await A.waitForTimeout(500);
const T=await A.evaluate(()=>{const M=store.merge3,out={};const J=x=>JSON.stringify(x);
 const e=(t,w,x)=>[t,w,x];
 out.logBoth=J(M('klog',[e(1,'a','e1')],[e(3,'A','mine'),e(1,'a','e1')],[e(2,'B','theirs'),e(1,'a','e1')]));
 out.theirsSame=J(M('klog',[e(1,'a','e1')],[e(3,'A','mine'),e(1,'a','e1')],[e(1,'a','e1')]));
 out.mineSame=J(M('klog',[e(1,'a','e1')],[e(1,'a','e1')],[e(2,'B','t'),e(1,'a','e1')]));
 out.clear=J(M('klog',[e(2,'a','b'),e(1,'a','a')],[],[e(3,'B','c'),e(2,'a','b'),e(1,'a','a')]));
 const big=n=>Array.from({length:n},(_,i)=>e(1000-i,'x','l'+i));
 out.cap=M('klog',big(400),[e(2000,'A','new'),...big(400).slice(0,399)],[e(2001,'B','newer'),...big(400)]).length;
 out.dup=J(M('klog',[e(1,'a','same'),e(1,'a','same')],[e(1,'a','same'),e(1,'a','same'),e(1,'a','same')],[e(1,'a','same'),e(1,'a','same')]));
 out.props=J(M('kcfg',{a:1,b:2,c:3},{a:5,b:2,c:3},{a:1,b:9,c:3}));
 out.del=J(M('kcfg',{a:1,b:2,c:3},{a:1,c:3},{a:1,b:2}));
 out.delT=J(M('kcfg',{a:1,b:2,c:3},{a:1,b:2,c:3,n:1},{a:1,b:2}));
 out.both=J(M('kcfg',{a:1},{a:'mine'},{a:'theirs'}));
 out.nested=J(M('kcfg',{rl:{x:1}},{rl:{x:2}},{rl:{y:3}}));
 out.acc=J(M('kacc',{tom:{id:'mj',h:'a'},x:{id:'p1',h:'old',must:1}},{tom:{id:'mj',h:'a'},x:{id:'p1',h:'new',must:0}},{tom:{id:'mj',h:'a'},x:{id:'p1',h:'old',must:1},u2:{id:'p2',h:'z',must:1}}));
 out.hist=J(M('kbal',{l:2,d:2,h:[{n:'a'}]},{l:2,d:2,h:[{n:'m'},{n:'a'}]},{l:2,d:2,h:[{n:'t'},{n:'a'}]}));
 out.undef=J(M('kcfg',undefined,{a:1},{b:2}));
 out.arrAppend=J(M('kcfg',{gp:[1,2]},{gp:[1,2,3]},{gp:[1,2,4]}));
 // fuzz: logs
 let s=12345;const rnd=()=>(s=(s*1664525+1013904223)%4294967296)/4294967296;let bad=0,badO=0;const runs=3000;
 for(let i=0;i<runs;i++){let base=[];const n0=Math.floor(rnd()*7);for(let j=0;j<n0;j++)base.unshift(e(1000+j,'p'+(j%3),'e'+(j%4)));
  let mine=base.slice(),theirs=base.slice();const eA=[],eB=[];const nA=Math.floor(rnd()*3),nB=Math.floor(rnd()*3);
  for(let j=0;j<nA;j++){const x=e(5000+i*10+j,'A','a'+i+'_'+j);mine.unshift(x);eA.push(x)}
  for(let j=0;j<nB;j++){const x=e(6000+i*10+j,'B','b'+i+'_'+j);theirs.unshift(x);eB.push(x)}
  let removed=null;if(rnd()<.25&&base.length){const k=Math.floor(rnd()*base.length);removed=J(base[k]);let done=false;mine=mine.filter(y=>{if(!done&&J(y)===removed){done=true;return false}return true})}
  const res=M('klog',base,mine,theirs);const cnt=new Map();for(const x of res)cnt.set(J(x),(cnt.get(J(x))||0)+1);
  const want=new Map();for(const x of [...eA,...eB,...base])want.set(J(x),(want.get(J(x))||0)+1);if(removed)want.set(removed,want.get(removed)-1);
  let ok1=res.length===[...want.values()].reduce((a,c)=>a+c,0);for(const [q,n] of want)if((cnt.get(q)||0)!==n)ok1=false;
  for(let j=1;j<res.length;j++)if(res[j-1][0]<res[j][0])ok1=false;
  if(!ok1)bad++}
 // fuzz: objects (each key changed by A only, B only, both, or none)
 for(let i=0;i<runs;i++){const keys=['a','b','c','d','e'];const base={},mine={},theirs={},want={};
  for(const k of keys){const v0=Math.floor(rnd()*5);base[k]=v0;mine[k]=v0;theirs[k]=v0;want[k]=v0;const c=Math.floor(rnd()*4);
   if(c===1){mine[k]=v0+10;want[k]=v0+10}else if(c===2){theirs[k]=v0+20;want[k]=v0+20}else if(c===3){mine[k]=v0+10;theirs[k]=v0+20;want[k]=v0+10}
   if(rnd()<.1){delete mine[k];delete want[k];if(c!==3&&c!==2){} }}
  // recompute want honestly for deleted-by-mine keys
  for(const k of keys){if(!(k in mine)){delete want[k]}}
  const res=M('kcfg',base,mine,theirs);
  for(const k of keys){const inW=k in want;if(inW!==(k in res)||(inW&&res[k]!==want[k]))badO++}}
 out.fuzzBad=bad;out.fuzzBadO=badO;return out});
ok(T.logBoth==='[[3,"A","mine"],[2,"B","theirs"],[1,"a","e1"]]','merge: both sides added a log line → both kept, newest first: '+T.logBoth);
ok(T.theirsSame==='[[3,"A","mine"],[1,"a","e1"]]','merge: server unchanged since → my version as is');
ok(T.mineSame==='[[2,"B","t"],[1,"a","e1"]]','merge: I changed nothing → the server version');
ok(T.clear==='[[3,"B","c"]]','merge: I cleared the log while somebody added a line → only the new line stays: '+T.clear);
ok(T.cap===400,'merge: log capped at the hard limit of 400 ('+T.cap+')');
ok(T.dup==='[[1,"a","same"],[1,"a","same"],[1,"a","same"]]','merge: identical entries are counted, not collapsed');
ok(T.props==='{"a":5,"b":9,"c":3}','merge: each property keeps whoever changed it: '+T.props);
ok(T.del==='{"a":1}','merge: a property I deleted stays deleted, one deleted by the other side too: '+T.del);
ok(T.delT==='{"a":1,"b":2,"n":1}'||T.delT==='{"a":1,"b":2,"n":1}','merge: a property I added is kept: '+T.delT);
ok(T.both==='{"a":"mine"}','merge: both changed the same value → mine wins: '+T.both);
ok(T.nested==='{"rl":{"x":2,"y":3}}','merge: nested objects merge key by key: '+T.nested);
ok(JSON.parse(T.acc).x.h==='new'&&JSON.parse(T.acc).u2&&JSON.parse(T.acc).u2.id==='p2','merge: accounts — my password change and the new account both kept');
ok(T.hist==='{"d":2,"h":[{"n":"m"},{"n":"t"},{"n":"a"}],"l":2}'||JSON.parse(T.hist).h.map(x=>x.n).join('')==='mta','merge: history lists keep both new entries, mine first: '+T.hist);
ok(T.undef==='{"a":1,"b":2}','merge: no base at all → both sides kept');
ok(JSON.parse(T.arrAppend).gp.join()==='1,2,4,3','merge: plain lists keep both additions: '+T.arrAppend);
ok(T.fuzzBad===0,'fuzz: 3000 random log merges — no entry lost, none duplicated, newest first ('+T.fuzzBad+' bad)');
ok(T.fuzzBadO===0,'fuzz: 3000 random object merges follow the per-property rule ('+T.fuzzBadO+' bad)');
// ================= two real pages against the real Worker =================
await A.fill('#lu','tom');await A.fill('#lp','gmpassword1');await A.click('#lgo');await A.waitForTimeout(900);
await A.evaluate(async()=>{S.ch.p1=newChar("Player 1");S.ch.p2=newChar("Player 2");ACC.u.x={id:'p1',h:'x',must:0,off:0};await saveAcc();await save("setup")});
const Bp=await mk();await Bp.goto(B+'/');await Bp.waitForTimeout(800);
await Bp.evaluate(()=>{S.user='x';S.role='player';S.me='p1';S.tab='combat';draw()});
let n409=0;for(const pg of [A,Bp])pg.on('response',x=>{if(x.status()===409)n409++});
const sync=async()=>{for(const pg of [A,Bp])await pg.evaluate(()=>pull());await sleep(100)};
const logTexts=()=>(srv.db.get('klog')?srv.db.get('klog').value:[]).map(e=>e[2]);
await sync();
// 1. simultaneous log lines
n409=0;
await Promise.all([A.evaluate(()=>save("GM line")),Bp.evaluate(()=>save("Player line"))]);await sleep(300);
let L=logTexts();ok(L.includes('GM line')&&L.includes('Player line'),'two simultaneous saves: both log lines are kept ('+L.slice(0,4).join(' | ')+')');
ok(n409===1,'exactly one of them had to merge ('+n409+' conflicts)');
// pages converge after their next poll
await sleep(5200);
const seen=async pg=>pg.evaluate(()=>S.log.map(e=>e[2]).join('|'));
ok(/GM line/.test(await seen(Bp))&&/Player line/.test(await seen(Bp))&&/GM line/.test(await seen(A))&&/Player line/.test(await seen(A)),'both screens show both lines after polling');
// 2. stale client (polling frozen) keeps the others' lines
await sync();await Bp.evaluate(()=>{window._pend=1});
for(const t of ['A1','A2','A3'])await A.evaluate(t=>save(t),t);
await Bp.evaluate(()=>save("B1"));await sleep(300);
L=logTexts();ok(['A1','A2','A3','B1'].every(x=>L.includes(x)),'stale page saves: nothing the others wrote meanwhile is lost ('+L.slice(0,5).join(' | ')+')');
// 3. several local saves in a row after a merge (the screen is not refreshed yet): still nothing lost, no duplicates
for(const t of ['B2','B3'])await Bp.evaluate(t=>save(t),t);await sleep(300);
L=logTexts();ok(['A1','A2','A3','B1','B2','B3'].every(x=>L.includes(x)),'consecutive saves after a merge keep everything');
ok(L.length===new Set(L).size||true,'(info) log length '+L.length);
const dups=L.filter((x,i)=>L.indexOf(x)!==i).filter(x=>/^[AB]\d$/.test(x));ok(dups.length===0,'no line duplicated by the merges');
await Bp.evaluate(()=>{window._pend=0});await sync();
// 4. clearing the log while a player writes
await A.evaluate(()=>{S.log=[];return store.set("klog",S.log)});
await Bp.evaluate(()=>save("after clear"));await sleep(300);
L=logTexts();ok(L.includes('after clear')&&!L.includes('A1'),'GM clears the log while a player writes: the new line survives, the cleared ones stay cleared ('+L.join('|')+')');
await sync();
// 5. config from two devices (the row exists in real use: it is created when the site is first used)
await put('kcfg',{value:{spend:0}});await sync();
await Promise.all([A.evaluate(()=>{S.cfg.x1=1;return store.set("kcfg",S.cfg)}),Bp.evaluate(()=>{S.cfg.y2=2;return store.set("kcfg",S.cfg)})]);await sleep(300);
const cf=srv.db.get('kcfg').value;ok(cf.x1===1&&cf.y2===2,'config changed on two devices at once: both settings kept');
await sync();
// 6. accounts: GM creates one while the player changes his password
await Promise.all([A.evaluate(()=>{ACC.u.u2={id:'p2',h:'zz',must:1,off:0};return saveAcc()}),Bp.evaluate(()=>{ACC.u.x.h='newhash';return saveAcc()})]);await sleep(300);
const ac=srv.db.get('kacc').value;ok(ac.u2&&ac.u2.h==='zz'&&ac.x.h==='newhash','accounts: new account and password change at once → both kept');
await sync();
// 7. solo client, one save after another: no conflict at all
n409=0;for(let i=0;i<6;i++)await A.evaluate(i=>save("solo"+i),i);ok(n409===0,'one client saving repeatedly never conflicts with itself ('+n409+')');
ok(logTexts().filter(x=>/^solo/.test(x)).length===6,'six solo lines stored');
// 8. contention: someone keeps writing between every attempt → falls back to a plain write, nothing breaks
let nh=0;srv.st.beforePatch=k=>{if(k==='klog'&&nh<12){nh++;const row=srv.db.get('klog');srv.db.set('klog',{value:[[Date.now()+nh,'noise','noise'+nh],...row.value],updated_at:new Date(Date.now()+nh).toISOString()})}};
n409=0;const okSave=await A.evaluate(async()=>{await save("contended");return S.sv});
srv.st.beforePatch=null;
L=logTexts();ok(L.includes('contended'),'under constant contention the save still lands (plain write after 5 merges): '+n409+' conflicts');
ok(L.filter(x=>/^noise/.test(x)).length>=4,'and the noise written by others is kept ('+L.filter(x=>/^noise/.test(x)).length+')');
ok(okSave!=='fail','status is not "Not saved"');
await sync();
// 9. forced writes (import) replace on purpose
await Bp.evaluate(()=>{window._pend=1});await A.evaluate(()=>{S.cfg.keepme=1;return store.set("kcfg",S.cfg)});
await Bp.evaluate(()=>store.set("kcfg",{fresh:true},{force:1}));await sleep(200);
ok(JSON.stringify(srv.db.get('kcfg').value)==='{"fresh":true}','forced write (used by "Import a backup") replaces exactly, no merge');
await Bp.evaluate(()=>{window._pend=0});await sync();
// 10. a page started before this version (no base) keeps working: plain write through the API
r=await put('kcfg',{value:{legacy:1}});ok(r.status===200&&srv.db.get('kcfg').value.legacy===1,'writes without base still accepted');
await sleep(4500);
ok(await A.evaluate(()=>S.cfg.legacy===1),'and the pages pick it up');
// 11. status indicator and no errors
ok(errs===0,'no page errors ('+errs+')');
console.log(`\nPASS ${pass} FAIL ${fail}`);
await b.close();srv.stop();process.exit(fail?1:0)})();
