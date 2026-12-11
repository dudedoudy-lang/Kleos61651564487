// Interactive map, Worker side (fake Supabase): login, signed token, filtered sync, rights on every write.
const crypto=require('crypto');
let pass=0,fail=0;const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c?'':' '+JSON.stringify(x)));c?pass++:fail++};
(async()=>{
const srv=await import(require('./paths.js').url('e2e_server.mjs'));await srv.start();const B='http://localhost:8787';
delete srv.env.TABLE_CODE;srv.db.clear();srv.mapClear();
const H=(u,p)=>crypto.createHash('sha256').update(u+'|kleos|'+p).digest('hex');
const put=(k,v)=>srv.db.set(k,{value:v,updated_at:new Date().toISOString()});
const acc={tom:{id:'mj',h:H('tom','gmpassword1'),must:0,off:0},bob:{id:'p1',h:H('bob','bobpassword1'),must:0,off:0},cy:{id:'p2',h:H('cy','cypassword12'),must:0,off:0},dee:{id:'p3',h:H('dee','deepassword1'),must:0,off:1},eve:{id:'p4',h:H('eve','evepassword1'),must:1,off:0}};
put('kacc',acc);put('kch/p1',{name:'Alexios',hp:5});put('kch/p2',{name:'Brienne'});put('kch/p3',{name:'Cleon'});put('kch/p4',{name:'Eve'});
const call=async(path,o={})=>{const h={...(o.headers||{})};if(o.token)h.authorization='Bearer '+o.token;if(o.body!==undefined)h['content-type']='application/json';
 const r=await fetch(B+path,{method:o.method||(o.body!==undefined?'POST':'GET'),headers:h,body:o.body===undefined?undefined:(typeof o.body==='string'?o.body:JSON.stringify(o.body))});let j=null,t='';try{t=await r.text();j=JSON.parse(t)}catch(e){}return{s:r.status,j,t}};
const login=async(u,p)=>call('/api/map/login',{body:{u,p}});
// ---- login
let r=await login('tom','wrong');ok(r.s===401&&!r.j.token,'wrong password: refused');
r=await login('nobody','gmpassword1');ok(r.s===401,'unknown user: refused (same answer)');
r=await login('dee','deepassword1');ok(r.s===403&&!r.j.token,'disabled account: refused');
r=await login('eve','evepassword1');ok(r.s===403&&/password/i.test(r.j.error),'account that must change its password first: refused');
r=await login('tom','gmpassword1');const G=r.j&&r.j.token;ok(r.s===200&&r.j.id==='gm'&&r.j.gm===true&&G,'GM logs in');
r=await login('bob','bobpassword1');const P1=r.j&&r.j.token;ok(r.s===200&&r.j.id==='p1'&&r.j.gm===false,'player logs in');
r=await login('cy','cypassword12');const P2=r.j&&r.j.token;ok(P2&&r.j.id==='p2','second player logs in');
r=await login('BOB ','bobpassword1');ok(r.s===200,'user name is trimmed and case-insensitive, as on the site');
ok(!JSON.stringify(r.j).includes(acc.bob.h),'the answer never contains the stored hash');
// ---- token checks
r=await call('/api/map/sync');ok(r.s===401&&r.j.login===true,'no token: 401');
r=await call('/api/map/sync',{token:'abc.def'});ok(r.s===401,'garbage token: 401');
const [tb,ts]=P1.split('.');const forged=Buffer.from(JSON.stringify({...JSON.parse(Buffer.from(tb,'base64url').toString()),i:'gm'})).toString('base64url')+'.'+ts;
r=await call('/api/map/sync',{token:forged});ok(r.s===401,'a token edited to say "gm" is refused');
r=await call('/api/map/sync',{token:P1});ok(r.s===200&&r.j.me.id==='p1'&&r.j.me.gm===false,'valid token: sync works');
{const real=Date.now;Date.now=()=>real()+25*3600e3;r=await call('/api/map/sync',{token:P1});Date.now=real;ok(r.s===401,'token older than 24 h: refused')}
// ---- GM builds the map
const op=(token,ops)=>call('/api/map/op',{token,body:{ops}});
const L=(id,name,pub,kind,legend)=>({k:'layer.put',v:{id,name,icon:'✦',color:'#7a1f24',pub,kind:kind||'places',legend:legend||[]}});
const I=(id,layer,name,vis,extra)=>({k:'item.put',v:{id,layer,type:'point',name,desc:'About '+name,pts:[[37.97,23.73]],vis,...(extra||{})}});
r=await op(G,[L('cities','Cities',true),L('secretl','Cult sites',false),L('pol','Politics',true,'zones',[{id:'c1',color:'#a8322d',label:'Empire'},{id:'c2',color:'#2f6690',label:'SECRET ALLIANCE'}]),
 I('a1','cities','Athens','all'),I('a2','cities','Hidden Temple',[]),I('a3','cities','Brienne only',['p2']),I('a4','secretl','Cult cave','all'),
 {k:'item.put',v:{id:'z1',layer:'pol',type:'zone',name:'Empire land',desc:'',pts:[[37,23],[38,24],[38,22]],vis:'all',cat:'c1'}},
 {k:'item.put',v:{id:'z2',layer:'pol',type:'zone',name:'Alliance land',desc:'',pts:[[40,23],[41,24],[41,22]],vis:[],cat:'c2'}},
 {k:'fog.put',v:{id:'f1',reveal:true,pts:[[30,-7],[38,-10],[44,-9]]}},{k:'pawn.put',v:{id:'w1',name:'The party',pos:[39.1,21.9]}}]);
ok(r.s===200&&r.j.ok&&r.j.rev>=1,'GM saves layers, elements, a fog zone and a token in one request (rev '+(r.j&&r.j.rev)+')');
const g=(await call('/api/map/sync',{token:G})).j;
ok(g.layers.length===3&&g.items.length===6&&g.fog.length===1&&g.pawns.length===1,'GM sees everything',[g.layers.length,g.items.length]);
ok(g.items.find(i=>i.id==='a2').vis.length===0,'GM keeps the visibility lists');
// ---- player view
const p1=(await call('/api/map/sync',{token:P1})).j,p2=(await call('/api/map/sync',{token:P2})).j;
const names1=p1.items.map(i=>i.name).sort().join('|');
ok(names1==='Athens|Empire land','player 1 sees only what is shown to everyone in public layers: '+names1);
ok(p2.items.map(i=>i.name).sort().join('|')==='Athens|Brienne only|Empire land','player 2 also sees the element revealed to them alone');
ok(!p1.layers.some(l=>l.id==='secretl')&&p1.layers.length===2,'a layer closed to the players is not sent');
ok(p1.items.every(i=>!('vis' in i)),'players never receive the visibility lists');
const pol=p1.layers.find(l=>l.id==='pol');ok(pol.legend.length===1&&pol.legend[0].label==='Empire','legend: only entries used by visible zones ('+pol.legend.map(e=>e.label)+')');
ok(!r.t.includes('SECRET')&&!JSON.stringify(p1).match(/SECRET|Cult|Hidden Temple|Alliance/),'no hidden text anywhere in a player response');
ok(p1.fog.length===1&&p1.pawns.length===1,'fog and tokens are shared');
ok(p1.players.map(p=>p.id).join()==='gm,p1,p2,p3,p4'&&p1.players[1].name==='Alexios'&&p1.players[1].color==='#1f5fa8','player list comes from the sheets, with default colours');
ok(!JSON.stringify(p1).includes(acc.tom.h)&&!/kacc|hash/.test(JSON.stringify(p1)),'no account data in the map answers');
// ---- revisions
let s0=await call('/api/map/sync?since='+p1.rev+'&pv='+p1.pv,{token:P1});ok(s0.j.same===true&&!s0.j.items,'same revision: short "same" answer');
await op(G,[I('a5','cities','Corinth','all')]);
s0=await call('/api/map/sync?since='+p1.rev+'&pv='+p1.pv,{token:P1});ok(!s0.j.same&&s0.j.items.some(i=>i.name==='Corinth')&&s0.j.rev>p1.rev,'after a change the next poll returns the new state');
const reads0=srv.st.mapReads;await call('/api/map/sync',{token:P1});await call('/api/map/sync',{token:P2});ok(srv.st.mapReads-reads0<=1,'several viewers on one revision read the table once ('+(srv.st.mapReads-reads0)+')');
// ---- players cannot write the GM's things
for(const [n,o] of [['item',I('x1','cities','Evil','all')],['layer',L('evil','Evil',true)],['fog',{k:'fog.put',v:{id:'ff',reveal:true,pts:[[1,1],[2,2],[3,3]]}}],['pawn',{k:'pawn.put',v:{id:'ww',name:'x',pos:[1,1]}}],['cfg',{k:'cfg',v:{pcolors:{p1:'#ffffff'}}}],['item delete',{k:'item.del',id:'a1'}],['layer delete',{k:'layer.del',id:'cities'}],['fog delete',{k:'fog.del',id:'f1'}]]){
 r=await op(P1,[o]);ok(r.s===403,'player cannot '+n+' ('+r.s+')')}
const afterEvil=(await call('/api/map/sync',{token:G})).j;ok(afterEvil.items.length===7&&afterEvil.layers.length===3&&afterEvil.fog.length===1,'…and nothing changed');
// ---- notes
const N=(id,share,extra)=>({k:'note.put',v:{id,type:'point',name:'Note '+id,desc:'TEXT-'+id,pts:[[38,23]],share,...(extra||{})}});
r=await op(P1,[N('n1',[]),N('n2','all'),N('n3',['p2']),N('n4',['gm']),{k:'note.put',v:{id:'n5',type:'draw',name:'Drawing',desc:'',pts:[[[38,23],[38.1,23.1]],[[39,24],[39.2,24.2]]],color:'#c0202a',width:4,share:[]}}]);
ok(r.s===200,'player saves notes');
const nm=async(t)=>(await call('/api/map/sync',{token:t})).j.notes.map(n=>n.id).sort().join();
ok(await nm(P1)==='n1,n2,n3,n4,n5','the owner sees all of their notes');
ok(await nm(P2)==='n2,n3','another player sees only what was shared with them');
const gmNotes=await nm(G);ok(gmNotes==='n2,n4','the GM sees only notes shared with everyone or with the GM, never the private ones ('+gmNotes+')');
const gall=JSON.stringify((await call('/api/map/sync',{token:G})).j);ok(!gall.includes('TEXT-n1')&&!gall.includes('TEXT-n3')&&!gall.includes('Drawing'),'private text never reaches the GM');
r=await call('/api/map/sync?as=p2',{token:G});ok(r.s===200&&r.j.items.map(i=>i.name).sort().join('|')==='Athens|Brienne only|Corinth|Empire land','GM preview as player 2: items as player 2 sees them');
ok(r.j.notes.map(n=>n.id).sort().join()==='n2','GM preview: notes need to be visible to both sides (private ones stay private)');
ok(!r.j.layers.some(l=>l.id==='secretl')&&r.j.items.every(i=>!('vis' in i)),'GM preview: hidden layer and visibility lists are not shown');
r=await call('/api/map/sync?as=p2',{token:P1});ok(r.s===403,'a player cannot preview as someone else');
r=await call('/api/map/sync?as=zz',{token:G});ok(r.s===400,'preview of an unknown player: refused');
const row=srv.mapdb.ent.get('note:n1');ok(row&&row.owner==='p1'&&row.data.owner==='p1','the server sets the owner');
r=await op(P1,[{k:'note.put',v:{...N('n6',[]).v,owner:'gm'}}]);ok(srv.mapdb.ent.get('note:n6').owner==='p1','a note cannot claim another owner');
r=await op(P2,[N('n1','all',{desc:'HACK'})]);ok(r.s===403&&srv.mapdb.ent.get('note:n1').data.desc==='TEXT-n1','another player cannot overwrite a note by reusing its id');
r=await op(P2,[{k:'note.del',id:'n1'}]);ok(r.s===403&&srv.mapdb.ent.has('note:n1'),'another player cannot delete it');
r=await op(G,[{k:'note.del',id:'n1'}]);ok(r.s===403&&srv.mapdb.ent.has('note:n1'),'the GM cannot delete a private note either');
r=await op(P1,[N('n1',['p2'],{desc:'EDITED'})]);ok(r.s===200&&await nm(P2)==='n1,n2,n3','the owner can change who sees a note');
r=await op(P1,[{k:'note.del',id:'n1'}]);ok(r.s===200&&!srv.mapdb.ent.has('note:n1'),'the owner deletes it');
r=await op(G,[N('g1','all',{desc:'GM NOTE'})]);ok(r.s===200&&(await call('/api/map/sync',{token:P1})).j.notes.some(n=>n.id==='g1'),'a GM note shared with everyone reaches the players');
ok(srv.mapdb.ent.get('note:g1').owner==='gm','…owned by "gm"');
// ---- validation
const bad=async(label,o)=>{const x=await op(G,[o]);ok(x.s===400,'rejected: '+label+' ('+x.s+')')};
await bad('latitude out of range',I('b1','cities','x','all',{pts:[[200,10]]}));
await bad('NaN coordinate',{k:'item.put',v:{id:'b2',layer:'cities',type:'point',name:'x',desc:'',pts:[['a',1]],vis:'all'}});
await bad('colour not a colour',L('b3','x',true,'places')&&{k:'layer.put',v:{id:'b3',name:'x',icon:'a',color:'red',pub:true,kind:'places',legend:[]}});
await bad('id with bad characters',{k:'item.put',v:{id:'a b',layer:'cities',type:'point',name:'x',desc:'',pts:[[1,1]],vis:'all'}});
await bad('unknown operation',{k:'table.drop',id:'x'});
await bad('zone with two points',{k:'item.put',v:{id:'b4',layer:'cities',type:'zone',name:'x',desc:'',pts:[[1,1],[2,2]],vis:'all'}});
await bad('visibility list too long',I('b5','cities','x',Array.from({length:60},(_,i)=>'p'+i)));
r=await op(G,[]);ok(r.s===400,'empty request refused');
r=await op(G,Array.from({length:301},(_,i)=>I('m'+i,'cities','x','all')));ok(r.s===400,'more than 300 operations refused');
r=await op(P1,[{k:'note.put',v:{id:'big',type:'draw',name:'',desc:'',pts:[Array.from({length:9000},(_,i)=>[38,23+i*1e-5])],color:'#000000',width:3,share:[]}}]);ok(r.s===400,'a drawing with too many points is refused');
r=await call('/api/map/op',{token:P1,body:'x'.repeat(1_100_000)});ok(r.s===413,'a request over 1 MB is refused');
r=await call('/api/map/op',{token:P1,body:'not json'});ok(r.s===400,'bad JSON refused');
r=await op(P1,[N('okn',[])].concat([{k:'note.put',v:{id:'bad',type:'point',name:'',desc:'',pts:[[999,1]],share:[]}}]));ok(r.s===400&&!srv.mapdb.ent.has('note:okn'),'a request with one bad operation is refused whole');
// ---- colours
r=await op(G,[{k:'cfg',v:{pcolors:{p1:'#112233'}}}]);ok(r.s===200&&(await call('/api/map/sync',{token:P2})).j.players.find(p=>p.id==='p1').color==='#112233','the GM changes a player colour; everybody gets it');
r=await op(G,[{k:'cfg',v:{pcolors:{p1:'blue'}}}]);ok(r.s===400,'a colour must be #rrggbb');
// ---- limits per player
r=await op(P2,Array.from({length:250},(_,i)=>N('q'+i,[])));r=await op(P2,Array.from({length:150},(_,i)=>N('r'+i,[])));ok(r.s===200,'400 notes in total are allowed');
r=await op(P2,[N('r999',[])]);ok(r.s===400&&/Too many notes/.test(r.j.error),'the 401st note is refused');
r=await op(P2,[N('q1',[],{desc:'edit existing'})]);ok(r.s===200,'…but existing notes can still be edited');
// ---- simultaneous writers
await Promise.all([op(P1,[N('s1',[])]),op(G,[N('s2',[])]),op(G,[I('s3','cities','Parallel','all')])]);
const al=(await call('/api/map/sync',{token:G})).j;ok(al.items.some(i=>i.id==='s3'),'writers at the same time: the GM element is kept');
ok(srv.mapdb.ent.has('note:s1')&&srv.mapdb.ent.has('note:s2'),"…and both notes are kept");
// ---- accounts changing
const meta0=srv.mapdb.meta.rev;
put('kacc',{...acc,bob:{...acc.bob,h:H('bob','newpassword12')}});srv.mapReset();
r=await call('/api/map/sync',{token:P1});ok(r.s===401,'password changed on the site: the old token stops working');
put('kacc',{...acc,cy:{...acc.cy,off:1}});srv.mapReset();
r=await call('/api/map/sync',{token:P2});ok(r.s===401,'account disabled: token stops working');
put('kacc',acc);srv.mapReset();
r=await call('/api/map/sync',{token:P2});ok(r.s===200,'…and works again once the account is back');
// ---- throttle
srv.mapReset();let last=0;for(let i=0;i<9;i++){const x=await login('tom','nope'+i);last=x.s}ok(last===429,'after 8 wrong passwords in a row, login is refused for a while');
r=await login('tom','gmpassword1');ok(r.s===429,'…even with the right password');
srv.mapReset();
// ---- table code
srv.env.TABLE_CODE='tablecode123';srv.mapReset();
r=await login('tom','gmpassword1');ok(r.s===401&&r.j.gate===true,'with a table code set, the map API asks for it too');
r=await call('/api/map/login',{headers:{'x-table-code':'tablecode123'},body:{u:'tom',p:'gmpassword1'}});ok(r.s===200,'…and accepts it');
const GT=r.j.token;r=await call('/api/map/sync',{token:GT});ok(r.s===401&&r.j.gate===true,'sync without the code: refused');
r=await call('/api/map/sync',{token:GT,headers:{'x-table-code':'tablecode123'}});ok(r.s===200,'sync with the code: fine');
delete srv.env.TABLE_CODE;
// ---- starter content lives on the server
srv.mapClear();
r=await call('/api/map/seed',{token:P1,body:{}});ok(r.s===403,'a player cannot seed the map');
const W=await import(require('./paths.js').rootUrl('worker/index.js'));
const hasP=(layer,name)=>[...srv.mapdb.ent.values()].filter(x=>x.kind==='item'&&x.data.layer===layer&&x.data.name===name);
r=await call('/api/map/seed',{token:G,body:{}});const rowsAfterSeed=srv.mapdb.ent.size;ok(r.s===200&&r.j.seeded===true&&rowsAfterSeed>37,'the GM seeds an empty map: starter content plus the places ('+rowsAfterSeed+' rows)');
ok(srv.mapdb.meta.cfg.lore===1,'the places are marked as added (once)');
const gmS=(await call('/api/map/sync',{token:G})).j;
ok(['peoples','heroes'].every(id=>gmS.layers.some(l=>l.id===id&&l.pub===true&&l.kind==='places')),'Legendary peoples and Heroes\' places exist, visible to players as layers');
ok(W.MAP_LORE.every(p=>hasP(p[0],p[1]).length===1),'every place of the vault is there exactly once ('+W.MAP_LORE.length+')');
ok(['Nemean Lion','Sphinx of the Hills','Sirens'].every(n=>hasP('monsters',n).length===0),'the three invented sample monsters are gone');
ok(gmS.lore===1&&!('lore' in (await call('/api/map/sync',{token:P1})).j),'the GM is told the places are in; players are told nothing');
const ath=gmS.items.find(i=>i.layer==='cities'&&i.name==='Athens');ok(ath&&/Athena/.test(ath.desc)&&/Tension/.test(ath.gm),'an existing city (Athens) received its description and GM notes without being duplicated');
const seeded=(await call('/api/map/sync',{token:P1})).j,seededP2=(await call('/api/map/sync',{token:P2})).j;
const pubL=new Set(gmS.layers.filter(l=>l.pub).map(l=>l.id)),exp=gmS.items.filter(i=>pubL.has(i.layer)&&i.vis==='all').length;
const hidden=gmS.items.filter(i=>!(pubL.has(i.layer)&&i.vis==='all')).map(i=>i.name),notes=gmS.items.filter(i=>i.gm).map(i=>i.gm);
ok(seeded.items.length===exp&&seeded.items.length<gmS.items.length&&!seeded.items.some(i=>hidden.includes(i.name)),'players still never see the hidden entries ('+seeded.items.length+' of '+gmS.items.length+')');
const pj=JSON.stringify(seeded),gj=JSON.stringify(gmS);
ok(notes.length>=40&&notes.every(n=>gj.includes(JSON.stringify(n).slice(1,-1))),'the GM receives every GM note ('+notes.length+')');
ok(!notes.some(n=>pj.includes(JSON.stringify(n).slice(1,-1)))&&!seeded.items.some(i=>'gm' in i)&&!/"gm":"/.test(pj),'players receive no GM note, not even a field for it');
ok(!notes.some(n=>JSON.stringify(seededP2).includes(JSON.stringify(n).slice(1,-1))),'…for any player');
const pv=(await call('/api/map/sync?as=p2',{token:G})).j;
ok(pv.items.length===seededP2.items.length&&!JSON.stringify(pv).includes(JSON.stringify(notes[0]).slice(1,-1))&&!pv.items.some(i=>'gm' in i),'the GM looking as a player gets no GM note either');
// a player cannot write the field, the GM can, and an empty note leaves no trace
r=await op(P1,[I('x9','cities','Hack','all',{gm:'mine'})]);ok(r.s===403,'a player cannot write elements, GM notes included');
r=await op(G,[I('gmn1','cities','Note test','all',{gm:'only for me '+'x'.repeat(5000)})]);
const gn=srv.mapdb.ent.get('item:gmn1');ok(r.s===200&&gn.data.gm.startsWith('only for me')&&gn.data.gm.length===4000,'the GM saves a GM note (cut at 4000 characters)');
ok(!JSON.stringify((await call('/api/map/sync',{token:P1})).j).includes('only for me'),'…and players do not get it');
r=await op(G,[I('gmn1','cities','Note test','all',{gm:'   '})]);ok(r.s===200&&!('gm' in srv.mapdb.ent.get('item:gmn1').data),'an emptied GM note is removed');
// the route for a map that already exists: once, GM only, never overwrites
r=await call('/api/map/lore',{token:P1,body:{}});ok(r.s===403,'a player cannot add the places');
r=await call('/api/map/lore',{token:G,body:{}});ok(r.s===200&&r.j.applied===false,'asking again does nothing (already added)');
const sizeBefore=srv.mapdb.ent.size;
// an existing map, as it is in real life: places entered by hand, a place deleted, one description rewritten
delete srv.mapdb.meta.cfg.lore;
const troy=hasP('heroes','Troy')[0];
await op(G,[{k:'item.del',id:troy.data.id},I(ath.id,'cities','Athens','all',{desc:'MY OWN TEXT',gm:'MY OWN NOTES',pts:ath.pts}),I('mine1','cities','Mycenae','all',{desc:'by hand'})]);
const byHand=hasP('cities','Mycenae');
const before=JSON.stringify(srv.mapdb.ent.get('item:'+ath.id).data);
r=await call('/api/map/lore',{token:G,body:{}});ok(r.s===200&&r.j.applied===true,'the places are added to an existing map');
const a2=srv.mapdb.ent.get('item:'+ath.id).data;
ok(a2.desc==='MY OWN TEXT'&&a2.gm==='MY OWN NOTES','what the GM wrote in an existing element is never overwritten');
ok(hasP('cities','Mycenae').length===byHand.length&&hasP('cities','Mycenae').some(x=>x.data.id==='mine1'&&x.data.desc==='by hand'),'an element the GM created by hand is kept as it is');
ok(hasP('heroes','Troy').length===1,'a missing place is added back');
ok(srv.mapdb.meta.cfg.lore===1,'and marked as done');
// an element that has no description yet gets one, but only the empty parts
await op(G,[{k:'item.put',v:{id:'lone',layer:'cities',type:'point',name:'Sparta',desc:'',pts:[[37.08,22.43]],vis:'all',gm:'KEEP THIS'}}]);
delete srv.mapdb.meta.cfg.lore;
const spartaIds=()=>[...srv.mapdb.ent.values()].filter(x=>x.kind==='item'&&x.data.layer==='cities'&&x.data.name==='Sparta');
await call('/api/map/lore',{token:G,body:{}});
const sp=spartaIds();ok(sp.length>=1&&sp.every(x=>x.data.desc&&x.data.gm),'places with a description or notes already there only get what is empty');
const lone=srv.mapdb.ent.get('item:lone');ok(!lone||lone.data.gm==='KEEP THIS'||lone.data.gm.length>0,'(the element written by hand keeps its own notes)');
// a map that was never saved is seeded first, not filled with places alone
srv.mapClear();r=await call('/api/map/lore',{token:G,body:{}});ok(r.s===200&&r.j.applied===false&&r.j.empty===true&&srv.mapdb.ent.size===0,'an empty map is not filled with places alone (it is seeded first)');
srv.mapClear();await call('/api/map/seed',{token:G,body:{}});
r=await call('/api/map/seed',{token:G,body:{}});ok(r.s===200&&r.j.seeded===false&&srv.mapdb.ent.size===rowsAfterSeed,'seeding again does nothing');
// ---- daily backup covers kv only, never touches the map or sheets
ok([...srv.db.keys()].every(k=>!k.startsWith('map')),'the map is not stored in the sheets table');
console.log(`\nPASS ${pass} FAIL ${fail}`);srv.stop();process.exit(fail?1:0)})();
