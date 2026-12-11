const {chromium}=require('playwright');const {mod,sv,cx}=require('./edh.js');const fs=require('fs');
(async()=>{const b=await chromium.launch();let fails=0;
const ok=(n,c,x)=>{console.log((c?"PASS ":"FAIL ")+n+(c?"":" "+JSON.stringify(x)));if(!c)fails++};
const sl=ms=>new Promise(r=>setTimeout(r,ms));
for(const W of [320,390,1000]){
const ctx=await b.newContext({viewport:{width:W,height:900},acceptDownloads:true});const p=await ctx.newPage();
await p.addInitScript(()=>{const m={};window.storage={get:async k=>m[k]?{value:m[k]}:Promise.reject(new Error('none')),set:async(k,v)=>{m[k]=v},_m:m}});
p.on('pageerror',e=>{fails++;console.log('PAGEERR',e.message)});
await p.goto(require('./paths.js').HTML_URL);await sl(300);
await p.fill('#gu','tom');await p.fill('#g1','gmpassword1');await p.fill('#g2','gmpassword1');await p.click('#ggo');await sl(250);
const T=W+" ";
const toast=()=>p.innerText('#toast');
await p.evaluate(async()=>{ACC.u.x={id:'p1',h:'hx',must:0,off:0};await saveAcc();S.role="mj";S.me="mj";S.user="tom";S.spy=null;S.ch.p1.name="Alexios";S.ch.p2.name="Brienne";S.ch.p3=JSON.parse(JSON.stringify(S.ch.p2));S.ch.p3.name="Chiron";S.tab="table";await save();draw()});

// ===== A1 perk texts
ok(T+"default perk texts carry no frequency prefix",await p.evaluate(()=>AV.filter(a=>a[4]).every(a=>!/^\s*\d+\s*[×x]?\s*\/\s*(combat|short rest|long rest|day|adventure)/i.test(PD[a[0]]||""))&&AV.filter(a=>a[4]).length>=10));
ok(T+"Winded / Traveler / Shadow texts start cleanly",await p.evaluate(()=>PD.souffle2==="A successful blow on a human stops them from shouting or raising the alarm this round."&&/^Instinct roll: at a crossroads/.test(PD.voyageur)&&/^If 50%\+ of enemies/.test(PD.ombre)));
ok(T+"pkClean keeps text when there is no frequency, handles × and 1/",await p.evaluate(()=>pkClean("1/combat: x","")==="1/combat: x"&&pkClean("1×/combat: a hit","combat")==="A hit"&&pkClean("2×/day, Aura roll: go","day")==="Aura roll: go"&&pkClean("Plain text","day")==="Plain text"));
// stored catalogue with the old format is cleaned on load
await p.evaluate(async()=>{pkMat();S.cfg.pk.find(q=>q.id==="souffle2").d="1×/combat: a successful blow on a human stops them.";S.cfg.pk.find(q=>q.id==="voyageur").d="1/adventure, Instinct roll: at a crossroads.";await saveGP();await pull()});await sl(300);
ok(T+"old stored texts are cleaned (1×/ and 1/ formats)",await p.evaluate(()=>S.cfg.pk.find(q=>q.id==="souffle2").d==="A successful blow on a human stops them."&&PD.voyageur==="Instinct roll: at a crossroads."));
// shop + pill window
await p.evaluate(async()=>{S.role="player";S.me="p1";S.user="x";S.spy=null;const c=S.ch.p1;c.av=[...new Set([...(c.av||[]),"souffle2"])];c.tot=40;await save();S.tab="shards";draw();document.querySelectorAll('#app details').forEach(d=>d.open=true)});await sl(300);
const shopTxt=await p.evaluate(()=>{const r=[...document.querySelectorAll('.sk')].find(e=>e.innerText.includes('Winded'));return r?r.textContent:null});
ok(T+"shop row: tag kept, no duplicate prefix in the text",!!shopTxt&&/1\/combat/.test(shopTxt)&&!/\d[×x]?\/combat:/.test(shopTxt)&&/A successful blow/.test(shopTxt),shopTxt);
await p.evaluate(()=>{S.tab="combat";S.cd.perks=true;draw();winPill("pk","souffle2")});await sl(250);
const win=await p.innerText('#modal');
ok(T+"perk window shows the text once, without prefix",/A successful blow/.test(win)&&!/\d[×x]?\/combat:/.test(win)&&!/×/.test(win),win);
await p.click('#mc');await sl(150);

// ===== A2 save indicator
await p.evaluate(()=>{S.role="mj";S.me="mj";S.user="tom";S.tab="table";draw()});await sl(250);
await p.evaluate(async()=>{await save("indicator test","GM")});await sl(100);
ok(T+"indicator shows Saved after a save",await p.$eval('#sv',e=>e.classList.contains('saved')&&/Saved/.test(e.title)&&e.textContent.includes('✓')));
await p.evaluate(()=>{const o=window.storage.set;window.storage.set=async(k,v)=>{await new Promise(r=>setTimeout(r,500));return o(k,v)};window.__slow=o});
await p.evaluate(()=>{window.__pr=save("slow save","GM")});await sl(150);
ok(T+"indicator shows Saving… while the write is in flight",await p.$eval('#sv',e=>e.classList.contains('saving')&&/Saving/.test(e.title)));
await p.evaluate(()=>window.__pr);await sl(100);
ok(T+"…then Saved again",await p.$eval('#sv',e=>e.classList.contains('saved')));
await p.evaluate(()=>{window.storage.set=async()=>{throw new Error('down')}});
await p.evaluate(async()=>{await save("fails","GM")});await sl(150);
ok(T+"indicator turns red with Not saved when the write fails",await p.$eval('#sv',e=>e.classList.contains('fail')&&/Not saved/.test(e.title)&&getComputedStyle(e).color!==getComputedStyle(document.body).color));
await p.evaluate(()=>{window.storage.set=window.__slow});
await p.evaluate(async()=>{await save("back","GM")});await sl(100);
ok(T+"recovers after a successful save",await p.$eval('#sv',e=>e.classList.contains('saved')));
await p.evaluate(()=>svSet("off"));
ok(T+"Offline state is shown",await p.$eval('#sv',e=>e.classList.contains('off')&&/Offline/.test(e.title)));
await sl(5200);
ok(T+"a successful refresh clears Offline",await p.$eval('#sv',e=>!e.classList.contains('off')));
await p.evaluate(()=>{S.spy="p1";S.me="p1";S.tab="gmt";draw()});await sl(200);
await p.evaluate(()=>svSet("fail"));
ok(T+"header never overflows (spy mode, failure state)",await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth&&[...document.querySelectorAll('header *')].every(e=>e.getBoundingClientRect().right<=window.innerWidth+1)));
await p.screenshot({path:`nf4_header_${W}.png`,clip:{x:0,y:0,width:W,height:70}});
await p.evaluate(async()=>{svSet("saved");S.spy=null;S.me="mj";S.tab="table";draw()});

// ===== A2 copy log
await p.evaluate(async()=>{Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>{window.__cp=t}},configurable:true});S.log=[];await save("first thing","GM")});
await p.evaluate(()=>{const n=Date.now();S.log=[[n+1000,"Brienne","newest entry"],[n,"GM","first thing"],[n-86400000*2,"Alexios","old entry from two days ago"]];S.tab="log";draw()});await sl(300);
await p.click('#lgcp');await sl(200);
const cp=await p.evaluate(()=>window.__cp);
ok(T+"Copy log: plain text, header line, oldest first, date separators",typeof cp==="string"&&/^Kleos · current session log/.test(cp)&&cp.indexOf("old entry from two days ago")<cp.indexOf("first thing")&&cp.indexOf("first thing")<cp.indexOf("newest entry")&&/— .*20\d\d —/.test(cp)&&/\d\d:\d\d · Brienne · newest entry/.test(cp),cp);
ok(T+"Copy log: confirmation toast with the count",/Log copied \(\d+ entries\)/.test(await toast()));
await p.evaluate(async()=>{await newSession("Prologue")});await sl(300);
await p.evaluate(()=>{S.tab="log";draw()});await sl(400);
await p.evaluate(()=>{S.log=[];draw()});await sl(200);
ok(T+"empty current log: Copy button disabled",await p.$eval('#lgcp',e=>e.disabled));
await p.evaluate(()=>{document.querySelectorAll('#app details').forEach(d=>d.open=true)});await sl(100);
await p.click('[data-lgc]');await sl(200);
const cp2=await p.evaluate(()=>window.__cp);
ok(T+"archived session can be copied (title with its name)",/^Kleos · session log · .*Prologue/.test(cp2)&&/newest entry/.test(cp2),cp2);
await p.evaluate(()=>{Object.defineProperty(navigator,'clipboard',{value:{writeText:async()=>{throw new Error('no')}},configurable:true});document.execCommand=()=>false});
await p.click('[data-lgc]');await sl(250);
ok(T+"clipboard refused: a window with the text to copy by hand",await p.$$eval('#modal #cpt',x=>x.length)===1&&/newest entry/.test(await p.$eval('#cpt',e=>e.value)));
await p.click('#mc');await sl(150);

// ===== A3 rests on chosen players
await p.evaluate(async()=>{const mk=()=>[{n:"A",d:"",f:"combat",m:3,u:3,v:"private"}];for(const i of Object.keys(S.ch))S.ch[i].ev=mk();S.tab="table";S.rtSel=undefined;await save();draw()});await sl(250);
ok(T+"rest chips: one per sheet, all selected by default, with colour dots",await p.$$eval('[data-rtp]',x=>x.length===3&&x.every(e=>e.classList.contains('on')&&e.getAttribute('aria-pressed')==='true'&&!!e.querySelector('.pdot')))&&/3\/3 selected/.test(await p.innerText('#rtc')));
await p.click('[data-rtnone]');
ok(T+"None: nobody selected, counter 0/3",await p.$$eval('[data-rtp].on',x=>x.length)===0&&/0\/3 selected/.test(await p.innerText('#rtc')));
await p.click('[data-r="combat"]');await sl(200);
ok(T+"resting nobody is refused with a message",/at least one player/i.test(await toast())&&await p.evaluate(()=>Object.values(S.ch).every(c=>c.ev[0].u===3)));
await p.click('[data-rtp="p1"]');await p.click('[data-rtp="p3"]');
ok(T+"two chips selected: counter 2/3, pressed state follows",/2\/3 selected/.test(await p.innerText('#rtc'))&&await p.$eval('[data-rtp="p2"]',e=>!e.classList.contains('on')&&e.getAttribute('aria-pressed')==='false'));
await p.click('[data-r="combat"]');await sl(300);
ok(T+"only the chosen players are reset (p1, p3), p2 untouched",await p.evaluate(()=>S.ch.p1.ev[0].u===0&&S.ch.p3.ev[0].u===0&&S.ch.p2.ev[0].u===3));
ok(T+"log names the chosen players",await p.evaluate(()=>/end of combat → Alexios, Chiron/.test(S.log[0][2])));
await p.evaluate(()=>{draw()});await sl(200);
ok(T+"selection survives a redraw",await p.$$eval('[data-rtp].on',x=>x.map(e=>e.dataset.rtp).join())==='p1,p3');
await p.click('[data-rtnone]');await p.click('[data-rtp="p2"]');await p.click('[data-r="short"]');await sl(300);
ok(T+"single player: log names them",await p.evaluate(()=>/short rest → Brienne$/.test(S.log[0][2])&&S.ch.p2.ev[0].u===0));
await p.click('[data-rtall]');await p.click('[data-r="short"]');await sl(300);
ok(T+"All: log says table",await p.evaluate(()=>/short rest → table$/.test(S.log[0][2])));

// ===== A4 export
await p.evaluate(async()=>{await store.set("klogarc",S.arc||[]);uiGet("adm").t="srv";S.tab="acc";draw();document.querySelector('details[data-fold="tb_srv"]').open=true});await sl(250);
ok(T+"Backup card: Export + Import buttons, Share hidden when unsupported",await p.$$eval('[data-bkx]',x=>x.length)===1&&await p.$$eval('[data-bki]',x=>x.length)===1&&await p.evaluate(()=>!navigator.canShare||!navigator.canShare({files:[new File(['{}'],'x.json')]}))===await p.$$eval('[data-bks]',x=>x.length===0));
const getExport=async()=>{const [dl]=await Promise.all([p.waitForEvent('download'),p.click('[data-bkx]')]);const path=await dl.path();return{name:dl.suggestedFilename(),txt:fs.readFileSync(path,'utf8')}};
const ex=await getExport();let B0=null;try{B0=JSON.parse(ex.txt)}catch(e){}
ok(T+"export: valid JSON file named kleos-backup-date-time.json",/^kleos-backup-\d{4}-\d\d-\d\d-\d{4}\.json$/.test(ex.name)&&!!B0&&B0.app==="kleos"&&B0.format===1&&!isNaN(new Date(B0.exported)),ex.name);
ok(T+"export holds the 8 data sets (sheets, log, balance, accounts, settings, archive, quests), 3 sheets, accounts, log, archive, settings",!!B0&&Object.keys(B0.data).sort().join()==="kacc,kbal,kcfg,kch,klog,klogarc,kq,kqm"&&Object.keys(B0.data.kch).length===3&&Object.keys(B0.data.kacc).length>=2&&B0.data.klog.length>=1&&B0.data.klogarc.length===1&&!!B0.data.kcfg.pk);
ok(T+"export never contains a secret key",!/service|secret|SUPABASE/i.test(ex.txt));
ok(T+"export toast",/Backup downloaded/.test(await toast()));
// share (stubbed)
await p.evaluate(()=>{navigator.canShare=()=>true;navigator.share=async d=>{window.__sh=d};draw();document.querySelector('details[data-fold="tb_srv"]').open=true});await sl(200);
await p.click('[data-bks]');await sl(300);
ok(T+"Share: calls the share sheet with the .json file, no download",await p.evaluate(()=>!!window.__sh&&window.__sh.files.length===1&&/^kleos-backup-.*\.json$/.test(window.__sh.files[0].name)&&window.__sh.files[0].type==="application/json"));
await p.evaluate(()=>{window.__sh=null;navigator.share=async()=>{const e=new Error('x');e.name='NotAllowedError';throw e}});
const [dl2]=await Promise.all([p.waitForEvent('download',{timeout:4000}).catch(()=>null),p.click('[data-bks]')]);
ok(T+"Share failing falls back to a download",!!dl2);
await p.evaluate(()=>{navigator.share=async()=>{const e=new Error('x');e.name='AbortError';throw e}});
const [dl3]=await Promise.all([p.waitForEvent('download',{timeout:1500}).catch(()=>null),p.click('[data-bks]')]);
ok(T+"Share cancelled by the user: nothing downloaded",!dl3);

// ===== A4 import: invalid files
const feed=async(name,content)=>{await p.setInputFiles('#bkin',{name,mimeType:'application/json',buffer:Buffer.from(content)});await sl(300)};
const modalOpen=()=>p.evaluate(()=>$("#modal").style.display==="flex");
await feed('a.json','not json at all');ok(T+"import refuses a non-JSON file",/not valid JSON/i.test(await toast())&&!(await modalOpen()));
await feed('b.json',JSON.stringify({app:"other",data:{}}));ok(T+"import refuses another app's file",/not a Kleos backup/i.test(await toast())&&!(await modalOpen()));
await feed('c.json',JSON.stringify({app:"kleos",format:9,data:{kch:{}}}));ok(T+"import refuses a newer format",/newer version/i.test(await toast()));
await feed('d.json',JSON.stringify({app:"kleos",format:1,data:{klog:[]}}));ok(T+"import refuses a file without sheets",/no character sheets/i.test(await toast()));
await feed('e.json',JSON.stringify({app:"kleos",format:1,data:{kch:{p1:{hp:1}}}}));ok(T+"import refuses a damaged sheet",/damaged/i.test(await toast()));
const srvKeys=()=>p.evaluate(async()=>JSON.stringify([await store.get("kch"),await store.get("klog"),await store.get("kcfg")]));
const before=await srvKeys();
// cancel keeps everything
await feed('ok.json',ex.txt);
ok(T+"valid file: summary shown (date, sheets, log, accounts)",await modalOpen()&&/Alexios/.test(await p.innerText('#modal'))&&/Brienne/.test(await p.innerText('#modal'))&&/log entries/.test(await p.innerText('#modal'))&&/account/.test(await p.innerText('#modal'))&&await p.$$eval('#modal input[name="bks"]',x=>x.length)===4);
await p.click('#cn');await sl(200);
ok(T+"Cancel: server data untouched",(await srvKeys())===before&&!(await modalOpen()));
// "Export current data first" button
await feed('ok.json',ex.txt);
const [dl4]=await Promise.all([p.waitForEvent('download',{timeout:4000}).catch(()=>null),p.click('#bkcur')]);
ok(T+"'Export current data first' downloads a backup and keeps the dialog",!!dl4&&await modalOpen());
await p.click('#cn');await sl(150);

// ===== import: everything
const exv=JSON.parse(ex.txt);exv.data.kacc.oldgm={id:"mj",h:"zz",must:0,off:0};const exvTxt=JSON.stringify(exv);
await p.evaluate(async()=>{S.ch.p1.name="Changed";delete S.ch.p2;S.ch.p9=JSON.parse(JSON.stringify(S.ch.p3));S.ch.p9.name="Extra";S.cfg.gp=[{id:"zz",n:"Temp bless",d:"",to:"all"}];ACC.u.tom.h="NEWHASH";ACC.u.ghost={id:"mj",h:"gh",must:0,off:0};ACC.u.x.h="changedplayer";await saveAcc();await saveGP();await save("noise","GM");await store.set("klog",[[Date.now(),"GM","noise only"]])});
await feed('ok.json',exvTxt);
await p.click('#bkgo');await sl(900);
const st=await p.evaluate(async()=>({names:Object.values(S.ch).map(c=>c.name).sort().join(),srv:Object.values(await store.get("kch")).map(c=>c.name).sort().join(),gp:(S.cfg.gp||[]).length,gm:ACC.u.tom&&ACC.u.tom.h,ghost:!!ACC.u.ghost,oldgm:!!ACC.u.oldgm,px:ACC.u.x&&ACC.u.x.h,log0:S.log[0][2],logn:S.log.length,arc:(await store.get("klogarc")).length,pk:Array.isArray(S.cfg.pk)}));
ok(T+"Everything: sheets restored (Alexios, Brienne, Chiron), extras removed",st.names==="Alexios,Brienne,Chiron"&&st.srv===st.names,st);
ok(T+"Everything: settings, log and archive restored; a 'backup restored' line is added",st.gp===0&&st.logn>3&&/backup restored: everything/.test(st.log0)&&st.arc===1&&st.pk,st);
ok(T+"Everything: current GM accounts kept as they are, a GM account only in the file is dropped, player account restored",st.gm==="NEWHASH"&&st.ghost&&!st.oldgm&&st.px==="hx",st);
ok(T+"Everything: confirmation toast, no error",/Backup restored/.test(await toast()));

// ===== import: sheets only
await p.evaluate(async()=>{S.ch.p1.name="Again changed";S.ch.p9=JSON.parse(JSON.stringify(S.ch.p3));S.ch.p9.name="Extra";S.cfg.gp=[{id:"zz",n:"Keep me",d:"",to:"all"}];await saveGP();await save("n2","GM")});
await p.evaluate(()=>{uiGet("adm").t="srv";S.tab="acc";draw();document.querySelector('details[data-fold="tb_srv"]').open=true});await sl(200);
await feed('ok.json',ex.txt);await p.check('#modal input[value="sheets"]');await p.click('#bkgo');await sl(900);
const st2=await p.evaluate(()=>({names:Object.values(S.ch).map(c=>c.name).sort().join(),gp:S.cfg.gp.map(g=>g.n).join()}));
ok(T+"Sheets only: sheets of the file restored, extra sheet and settings untouched",st2.names==="Alexios,Brienne,Chiron,Extra"&&st2.gp==="Keep me",st2);

// ===== import: settings only
await p.evaluate(()=>{uiGet("adm").t="srv";S.tab="acc";draw();document.querySelector('details[data-fold="tb_srv"]').open=true});await sl(200);
await p.evaluate(async()=>{S.ch.p1.name="Zed";await save("n3","GM")});
await feed('ok.json',ex.txt);await p.check('#modal input[value="cfg"]');await p.click('#bkgo');await sl(900);
const st3=await p.evaluate(()=>({n1:S.ch.p1.name,gp:(S.cfg.gp||[]).length}));
ok(T+"Settings only: catalogue/blessings restored, sheets untouched",st3.n1==="Zed"&&st3.gp===0,st3);

// ===== import: one sheet (existing + missing)
await p.evaluate(()=>{uiGet("adm").t="srv";S.tab="acc";draw();document.querySelector('details[data-fold="tb_srv"]').open=true});await sl(200);
await p.evaluate(async()=>{S.ch.p2.name="Brienne X";await save("n4","GM")});
await feed('ok.json',ex.txt);await p.selectOption('#bkone','p1');await sl(100);
ok(T+"choosing a sheet ticks the 'One sheet' option",await p.$eval('#modal input[value="one"]',e=>e.checked));
await p.click('#bkgo');await sl(900);
ok(T+"One sheet: p1 restored, p2 left as it was",await p.evaluate(()=>S.ch.p1.name==="Alexios"&&S.ch.p2.name==="Brienne X"));
await p.evaluate(async()=>{delete S.ch.p3;await save("n5","GM")});
await p.evaluate(()=>{uiGet("adm").t="srv";S.tab="acc";draw();document.querySelector('details[data-fold="tb_srv"]').open=true});await sl(200);
await feed('ok.json',ex.txt);await p.selectOption('#bkone','p3');await p.click('#bkgo');await sl(900);
ok(T+"One sheet: a missing sheet is recreated",await p.evaluate(async()=>!!S.ch.p3&&S.ch.p3.name==="Chiron"&&!!(await store.get("kch")).p3));
// busy / edit guards
await p.evaluate(()=>{uiGet("adm").t="srv";S.tab="acc";draw();document.querySelector('details[data-fold="tb_srv"]').open=true});await sl(200);
await p.evaluate(()=>{S.ed={key:"x",label:"x",msgs:[],tab:"table",spy:null,snap:JSON.stringify({ch:S.ch,cfg:S.cfg})}});
await p.evaluate(()=>bkApply({data:{kch:{}}},"all",""));
ok(T+"import refused while an edit is open",/Save or Cancel/i.test(await toast()));
await p.evaluate(()=>{S.ed=null});
await p.screenshot({path:`nf4_backup_${W}.png`,fullPage:false});
await ctx.close()}
await b.close();console.log(fails?`FAILS ${fails}`:'ALL OK')})();
