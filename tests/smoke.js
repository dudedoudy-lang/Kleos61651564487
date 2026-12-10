const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();let errs=0;
for(const W of [320,1000]){const p=await b.newPage({viewport:{width:W,height:800}});
await p.addInitScript(()=>{const m={};window.storage={get:async k=>m[k]?{value:m[k]}:Promise.reject(new Error('none')),set:async(k,v)=>{m[k]=v}}});
p.on('pageerror',e=>{errs++;console.log('PAGEERR',W,e.message)});p.on('console',m=>{if(m.type()==='error'){errs++;console.log('CONSOLE',m.text())}});
await p.goto(require('./paths.js').HTML_URL);await p.waitForTimeout(300);
await p.fill('#gu','tom');await p.fill('#g1','gmpassword1');await p.fill('#g2','gmpassword1');await p.click('#ggo');await p.waitForTimeout(200);
await p.evaluate(async()=>{ACC.u.x={id:'p1',h:'x',must:0,off:0};await saveAcc()});
await p.evaluate(async()=>{const c=S.ch.p1;c.tot=30;S.cfg.spend=true;c.fr=[{n:"Spark",s:3,o:"recognition",lv:["a","b","c",""],u:2,e:1}];norm(c);await save()});
for(const role of ["player","mj"]){
 await p.evaluate(async r=>{S.user="x";if(r==="player"){S.me="p1";S.role="player";S.spy=null}else{S.role="mj";S.me="p1";S.spy="p1"}await save()},role);
 for(const t of ["combat","skills","inv","powers","shards","sheet","table","create","acc","log","gmt"]){
  await p.evaluate(async t=>{S.tab=t;try{draw()}catch(e){console.log("DRAWERR",t,e.message)}},t);await p.waitForTimeout(60);
  const ov=await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);if(ov)console.log("OVERFLOW",W,role,t)}
}
if(W===1000){await p.evaluate(async()=>{S.role="mj";S.me="p1";S.spy="p1";S.tab="gmt";draw()});await p.waitForTimeout(150);await p.screenshot({path:'smoke_gm_1000.png'});
 await p.evaluate(async()=>{S.role="player";S.spy=null;S.tab="powers";draw()});await p.waitForTimeout(150);await p.screenshot({path:'smoke_pw_1000.png'})}
await p.close()}
console.log('errors',errs);await b.close()})();
