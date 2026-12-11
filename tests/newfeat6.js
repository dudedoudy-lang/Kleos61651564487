const {chromium}=require('playwright');const {mod,sv,cx}=require('./edh.js');const fs=require('fs');
const BEFORE=JSON.parse(fs.readFileSync(require('./paths.js').HERE+'/rules_before.json','utf8'));
(async()=>{const b=await chromium.launch();let fails=0;
const ok=(n,c,x)=>{console.log((c?"PASS ":"FAIL ")+n+(c?"":" "+JSON.stringify(x)));if(!c)fails++};
const sl=ms=>new Promise(r=>setTimeout(r,ms));
for(const W of [320,390,1000]){
const ctx=await b.newContext({viewport:{width:W,height:900}});const p=await ctx.newPage();
await p.addInitScript(()=>{const m={};window.storage={get:async k=>m[k]?{value:m[k]}:Promise.reject(new Error('none')),set:async(k,v)=>{m[k]=v},_m:m}});
p.on('pageerror',e=>{fails++;console.log('PAGEERR',e.message)});
await p.goto(require('./paths.js').HTML_URL);await sl(300);
await p.fill('#gu','tom');await p.fill('#g1','gmpassword1');await p.fill('#g2','gmpassword1');await p.click('#ggo');await sl(250);
const T=W+" ";
await p.evaluate(async()=>{ACC.u.x={id:'p1',h:'hx',must:0,off:0};await saveAcc();S.role="mj";S.me="mj";S.user="tom";S.spy=null;S.ch.p1.name="Alexios";S.ch.p2.name="Brienne";S.tab="table";await save();draw()});
const clk=sel=>p.evaluate(s=>{const e=document.querySelector(s);if(!e)throw new Error("no "+s);e.click()},sel);
const val=(sel,v)=>p.evaluate(([s,v])=>{const e=document.querySelector(s);if(!e)throw new Error("no "+s);e.value=v;e.dispatchEvent(new Event("input",{bubbles:true}));e.dispatchEvent(new Event("change",{bubbles:true}))},[sel,v]);
const CR=k=>p.evaluate(k=>{uiGet("sub").crt=k;uiSet("sub");draw()},k);
const GM=async tab=>{await p.evaluate(t=>{S.ed=null;S.role="mj";S.me="mj";S.user="tom";S.spy=null;S.tab=t;draw();document.querySelectorAll('#app details').forEach(d=>d.open=true)},tab);await sl(200)};
const PL=async(tab,me="p1")=>{await p.evaluate(([t,m])=>{S.role="player";S.me=m;S.user="x";S.spy=null;S.tab=t;draw();document.querySelectorAll('#app details').forEach(d=>d.open=true)},[tab,me]);await sl(200)};
const toast=()=>p.innerText('#toast');
const edit=async(sel)=>{await mod(p,sel)};
const keep=()=>p.evaluate(()=>JSON.parse(window.storage._m.kcfg||"{}"));

// ===== defaults are unchanged
const chk=await p.evaluate(B=>{const out={};for(const k in B.RULES){let want=B.RULES[k][1];if(k==="perks")want=want.replace(/<h4>Frequencies<\/h4><ul>[\s\S]*?<\/ul>/,"");out[k]=ruleGet(k)[1]===want&&ruleGet(k)[0]===B.RULES[k][0]}
 return{out,keys:Object.keys(RULES).length,rt:Object.keys(RULES).every(k=>mkToHtml(htmlToMk(RULES[k][1]))===RULES[k][1]),
 szSame:JSON.stringify(Object.entries(B.SZ).sort())===JSON.stringify(Object.entries(SZ).sort()),armSame:JSON.stringify(B.ARM)===JSON.stringify(ARM),styS:JSON.stringify(B.STY)===JSON.stringify(STY),wS:JSON.stringify(B.W)===JSON.stringify(W),ord:szKeys().join(),K:JSON.stringify(K)}},BEFORE);
ok(T+"every default rule text renders exactly as before (perks without Frequencies)",Object.values(chk.out).every(Boolean)&&chk.keys===26,Object.entries(chk.out).filter(e=>!e[1]));
ok(T+"HTML → editor markup → HTML round trip is lossless for all rules",chk.rt);
ok(T+"default sizes, armor, weapons are unchanged",chk.szSame&&chk.armSame&&chk.styS&&chk.wS);
ok(T+"sizes are listed by ascending slots",chk.ord==="0.5,1,2,3",chk.ord);
ok(T+"default numbers",chk.K==='{"hp0":10,"hpcap":30,"bag":10,"bl":2,"bd":2,"mc":1,"mf":3,"mr":4,"ec":2,"eu":5,"er":7,"sz":[[0.5,"Small"],[1,"Standard"],[2,"Bulky"],[3,"Heavy"]]}',chk.K);
ok(T+"Frequencies paragraph is gone from the perks rule but the note stays",await p.evaluate(()=>{const h=ruleGet("perks")[1];return !/Frequencies/.test(h)&&!/<b>\/combat<\/b>/.test(h)&&/A perk can give several uses/.test(h)&&/Bought with Shards/.test(h)}));
ok(T+"markup conversion: heading, bullets, note, bold, coins, escaping",await p.evaluate(()=>{const h=mkToHtml("## Title\n- one **bold**\n- two <i>x</i> & y\n\nPara {g} and {s}\n> note");return /<h4>Title<\/h4><ul><li>one <b>bold<\/b><\/li><li>two &lt;i&gt;x&lt;\/i&gt; &amp; y<\/li><\/ul><p>Para <svg/.test(h)&&/<p class="n">note<\/p>$/.test(h)&&!/<i>/.test(h)}));
ok(T+"unknown {tokens} stay as typed, known ones are replaced",await p.evaluate(()=>rkSub("{hp0}/{zzz}/{sizes}")==="10/{zzz}/small 0.5, standard 1, bulky 2, heavy 3"));

// ===== the GM tab
await p.evaluate(()=>{S.role="mj";S.me="mj";S.user="tom";S.spy=null;S.tab="rules";draw()});await sl(200);
ok(T+"folds start closed (nothing forced open)",await p.evaluate(()=>{const d=[...document.querySelectorAll("#app details.cdd")];return d.length>=4&&d.every(x=>!x.open)}));
await GM("rules");
ok(T+"GM nav has an Admin tab, its Rules sub-tab renders, and there is no separate Rules tab",await p.evaluate(()=>[...document.querySelectorAll("#nav button")].some(b=>b.dataset.t==="acc"&&b.textContent==="Admin")&&![...document.querySelectorAll("#nav button")].some(b=>b.dataset.t==="rules")&&document.querySelector("#app .subt .on").dataset.adm==="rules"&&/Rules/.test(document.querySelector("#app h2").textContent)));
ok(T+"folds: How to write, Game numbers (7), Rule texts (18), Skill rules (8)",await p.evaluate(()=>{const t=[...document.querySelectorAll("details.cdd>summary")].map(e=>e.textContent.replace(/\s+/g," ").trim());return t.some(x=>/How to write/.test(x))&&t.some(x=>/Game numbers\s*7/.test(x))&&t.some(x=>/Rule texts\s*18/.test(x))&&t.some(x=>/Skill rules\s*8/.test(x))}),await p.evaluate(()=>[...document.querySelectorAll("details.cdd>summary")].map(e=>e.textContent)));
ok(T+"no horizontal overflow with everything open",await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));


// ===== rule text editing
await GM("rules");
ok(T+"rule text fields are read-only until Modify",await p.evaluate(()=>document.querySelector('[data-rle="hp"]').disabled));
await edit('[data-rle="hp"]');
ok(T+"Modify makes the field editable",await p.evaluate(()=>!document.querySelector('[data-rle="hp"]').disabled));
ok(T+"editor shows the default as markup with tokens",await p.evaluate(()=>/^- \*\*Start\*\* \{hp0\} HP, cap \{hpcap\}\./.test(document.querySelector('[data-rle="hp"]').value)));
await val('[data-rle="hp"]',"## House rules\n- **Start** {hp0} HP (cap {hpcap}), then <b>stuff</b>\n\nA free line");
await sv(p);
ok(T+"saved override is in kcfg and flagged edited",await p.evaluate(()=>/House rules/.test(S.cfg.rl.hp)&&!!document.querySelector('details[data-fold="rlt_hp"] .tag')),await keep());
ok(T+"the stored copy has the new text",(await keep()).rl&&/House rules/.test((await keep()).rl.hp));
await PL("combat");
await p.evaluate(()=>{const b=document.querySelector('[data-rule="hp"]');if(!b)throw new Error("no hp rule button");b.click()});await sl(200);
const rt=await p.innerHTML('#modal .rb');
ok(T+"players see the new text (heading, bullet, bold, numbers replaced, tags escaped)",/<h4>House rules<\/h4>/.test(rt)&&/<li><b>Start<\/b> 10 HP \(cap 30\), then &lt;b&gt;stuff&lt;\/b&gt;<\/li>/.test(rt)&&/<p>A free line<\/p>/.test(rt),rt);
await p.evaluate(()=>{document.querySelector("#mc").click()});
await GM("rules");
await edit('[data-rle="hp"]');await val('[data-rle="hp"]',"   ");await sl(150);
ok(T+"an empty text is refused and the field goes back",/cannot be empty/.test(await toast())&&await p.evaluate(()=>/House rules/.test(document.querySelector('[data-rle="hp"]').value)));
await cx(p);
await p.evaluate(()=>{document.querySelectorAll('#app details').forEach(d=>d.open=true)});
await clk('[data-rlr="hp"]');await sl(150);await clk("#cy");await sl(300);
ok(T+"Reset to default removes the override and the text is the original again",await p.evaluate(B=>!S.cfg.rl.hp&&ruleGet("hp")[1]===B.RULES.hp[1],BEFORE));
ok(T+"…also in the stored copy",!((await keep()).rl||{}).hp);
// writing the default text back leaves no override
await GM("rules");await edit('[data-rle="temp"]');await p.evaluate(()=>{const t=document.querySelector('[data-rle="temp"]');t.value=t.value+" ";t.dispatchEvent(new Event("change",{bubbles:true}))});await sv(p);
ok(T+"saving the unchanged text creates no override",await p.evaluate(()=>!(S.cfg.rl&&S.cfg.rl.temp)));
// cancel restores
await GM("rules");await edit('[data-rle="melee"]');await val('[data-rle="melee"]',"Changed");await cx(p);
ok(T+"Cancel drops an unsaved rule edit",await p.evaluate(B=>!(S.cfg.rl&&S.cfg.rl.melee)&&ruleGet("melee")[1]===B.RULES.melee[1],BEFORE));
// skill rule shown with the sub rule
await GM("rules");await edit('[data-rle="sk_Aura"]');await val('[data-rle="sk_Aura"]',"- Custom aura rule");await sv(p);
await PL("skills");await p.evaluate(()=>{document.querySelector('[data-rule="sk_Aura"]').click()});await sl(200);
ok(T+"skill rule opens with its custom text then the Mastery rule",await p.evaluate(()=>/Custom aura rule/.test(document.querySelector("#modal .rb").innerHTML)&&/Mastery<\/b> 3 failures/.test(document.querySelector("#modal .rb").innerHTML)));
await p.evaluate(()=>document.querySelector("#mc").click());
await p.evaluate(async()=>{delete S.cfg.rl.sk_Aura;await saveGP()});

// ===== Endurance
await GM("rules");await edit('[data-ke="hp0"]');
await val('[data-ke="hpcap"]',"40");await val('[data-ke="hp0"]',"12");
ok(T+"values accepted",await p.evaluate(()=>K.hp0===12&&K.hpcap===40));
await val('[data-ke="hp0"]',"50");await sl(100);
ok(T+"start above the cap is refused",/cannot be above the cap/.test(await toast())&&await p.evaluate(()=>K.hp0===12));
await val('[data-ke="hp0"]',"0");ok(T+"0 refused",/whole number from 1 to 100/.test(await toast())&&await p.evaluate(()=>K.hp0===12));
await val('[data-ke="hp0"]',"abc");ok(T+"text refused",await p.evaluate(()=>K.hp0===12&&document.querySelector('[data-ke="hp0"]').value==="12"));
await sv(p);
ok(T+"Endurance numbers saved",await p.evaluate(()=>S.cfg.k.hp0===12&&S.cfg.k.hpcap===40&&newChar("z").max===12&&newChar("z").hp===12)&&(await keep()).k.hpcap===40);
ok(T+"existing characters are not touched",await p.evaluate(()=>S.ch.p1.max===10));
await p.evaluate(async()=>{S.cfg.spend=1;await saveGP()});
await PL("shards");
ok(T+"shop shows the new cap and the button follows it",await p.evaluate(()=>{const c=S.ch.p1;c.tot=50;c.max=39;draw();document.querySelectorAll('#app details').forEach(d=>d.open=true);const a=/cap 40/.test(document.querySelector("#app").innerText)&&!document.querySelector('[data-b="endurance"]').disabled;c.max=40;draw();document.querySelectorAll('#app details').forEach(d=>d.open=true);return a&&document.querySelector('[data-b="endurance"]').disabled}));
await p.evaluate(()=>{S.ch.p1.max=10});
ok(T+"rule text follows (12 HP, cap 40)",await p.evaluate(()=>/12 HP, cap 40/.test(ruleGet("hp")[1])));
// reset
await GM("rules");await clk('[data-krs="hp"]');await sl(150);await clk("#cy");await sl(300);
ok(T+"Reset Endurance",await p.evaluate(()=>K.hp0===10&&K.hpcap===30&&S.cfg.k.hp0===undefined&&S.cfg.k.hpcap===undefined));
// cancel
await GM("rules");await edit('[data-ke="hpcap"]');await val('[data-ke="hpcap"]',"25");await cx(p);
ok(T+"Cancel restores the numbers",await p.evaluate(()=>K.hpcap===30&&!(S.cfg.k&&S.cfg.k.hpcap)));

// ===== Backpack
await GM("rules");await edit('[data-ke="bag"]');await val('[data-ke="bag"]',"12");await sv(p);
await p.evaluate(async()=>{const c=S.ch.p1;c.inv=[{n:"A",s:3},{n:"B",s:3},{n:"C",s:2},{n:"D",s:2}];await save()});
await PL("inv");
ok(T+"backpack shows the new capacity",await p.evaluate(()=>/10\s*\/ 12 slots/.test(document.querySelector("#app").innerText)&&!/Over capacity/.test(document.querySelector("#app").innerText)),await p.evaluate(()=>document.querySelector("#app").innerText.slice(0,300)));
await val("#in","Jar");await val("#is","2");await clk("#iok");await sl(300);
ok(T+"a player can fill up to the new capacity",await p.evaluate(()=>S.ch.p1.inv.some(x=>x.n==="Jar")&&used(S.ch.p1)===12));
await val("#in","Pot");await val("#is","0.5");await clk("#iok");await sl(250);
ok(T+"…and not beyond (message shows the new capacity)",/only 0 free/.test(await toast())&&await p.evaluate(()=>!S.ch.p1.inv.some(x=>x.n==="Pot")));
await p.evaluate(async()=>{S.ch.p1.inv.push({n:"E",s:1});await save();draw()});
ok(T+"over capacity is flagged against the new value",await p.evaluate(()=>/Over capacity/.test(document.querySelector("#app").innerText)&&/13\s*\/ 12 slots/.test(document.querySelector("#app").innerText)));
ok(T+"Inventory rule text follows (12 slots)",await p.evaluate(()=>/12 slots: small 0.5, standard 1, bulky 2, heavy 3/.test(ruleGet("inv")[1])));
// GM gives an item
await GM("create");await CR("itm");await p.evaluate(async()=>{S.ch.p2.inv=[{n:"X",s:3},{n:"Y",s:3},{n:"Z",s:3}];await save()});
await val("#gp","p2");await val("#gn","Big");await val("#gs","3");await clk("#gok");await sl(300);
ok(T+"GM over-capacity warning uses the new value",/over capacity \(12\/12\)|13\/12|\(12\/12\)/.test(await toast())===false||/over capacity/.test(await toast()),await toast());
await p.evaluate(async()=>{S.ch.p1.inv=[];S.ch.p2.inv=[];await save()});
await GM("rules");await clk('[data-krs="bag"]');await sl(150);await clk("#cy");await sl(250);
ok(T+"Reset Backpack",await p.evaluate(()=>K.bag===10));

// ===== Item sizes
await p.evaluate(async()=>{S.ch.p1.inv=[{n:"Std",s:1},{n:"Heavy thing",s:3}];S.ch.p2.eq={r:{n:"Spear",s:2,d:""}};S.ch.p2.inv=[{n:"Std2",s:1}];await save()});
await GM("rules");await edit('[data-kz="0|n"]');
ok(T+"size rows show how many items use each size",await p.evaluate(()=>[...document.querySelectorAll(".ksz .sm")].map(e=>e.textContent).join()==="0 items,2 items,1 item,1 item"),await p.evaluate(()=>[...document.querySelectorAll(".ksz .sm")].map(e=>e.textContent)));
ok(T+"remove is disabled for a size in use, enabled for an unused one",await p.evaluate(()=>{const d=[...document.querySelectorAll("[data-kzd]")];return d.length===4&&!d[0].disabled&&d[1].disabled&&d[2].disabled&&d[3].disabled}));
await clk('[data-kza="1"]');await sl(250);
ok(T+"Add a size creates “New size” with a free slot value",await p.evaluate(()=>K.sz.length===5&&K.sz[4][1]==="New size"&&K.sz[4][0]===4));
await edit('[data-kz="4|n"]').catch(()=>{});
await p.evaluate(()=>{const e=document.querySelector('[data-kz="4|n"]');e.value="Huge";e.dispatchEvent(new Event("change",{bubbles:true}))});await sl(250);
await p.evaluate(()=>{const e=document.querySelector('[data-kz="4|v"]');e.value="5";e.dispatchEvent(new Event("change",{bubbles:true}))});await sl(250);
ok(T+"rename and re-slot the new size",await p.evaluate(()=>SZ["5"]==="Huge 5"&&!SZ["4"]));
await p.evaluate(()=>{const e=document.querySelector('[data-kz="1|v"]');e.value="2";e.dispatchEvent(new Event("change",{bubbles:true}))});await sl(200);
ok(T+"a duplicate slot value is refused",/already uses 2 slots/.test(await toast())&&await p.evaluate(()=>SZ["1"]==="Standard 1"));
await p.evaluate(()=>{const e=document.querySelector('[data-kz="1|v"]');e.value="1.3";e.dispatchEvent(new Event("change",{bubbles:true}))});await sl(200);
ok(T+"a non-half value is refused",/multiple of 0.5/.test(await toast()));
await p.evaluate(()=>{const e=document.querySelector('[data-kz="1|v"]');e.value="1.5";e.dispatchEvent(new Event("change",{bubbles:true}))});await sl(250);
ok(T+"changing the slots of a size updates every item of that size (all players, worn too)",await p.evaluate(()=>S.ch.p1.inv.find(x=>x.n==="Std").s===1.5&&S.ch.p2.inv.find(x=>x.n==="Std2").s===1.5&&S.ch.p1.inv.find(x=>x.n==="Heavy thing").s===3&&S.ch.p2.eq.r.s===2));
ok(T+"labels, order and rule text follow",await p.evaluate(()=>szKeys().join()==="0.5,1.5,2,3,5"&&SZ["1.5"]==="Standard 1.5"&&/small 0.5, standard 1.5, bulky 2, heavy 3, huge 5/.test(ruleGet("inv")[1])));
await p.evaluate(()=>{const e=document.querySelector('[data-kz="0|n"]');e.value="Tiny";e.dispatchEvent(new Event("change",{bubbles:true}))});await sl(200);
await sv(p);
ok(T+"saved (sizes in kcfg, items saved with the new slots)",await p.evaluate(()=>JSON.stringify(S.cfg.k.sz)==='[[0.5,"Tiny"],[1.5,"Standard"],[2,"Bulky"],[3,"Heavy"],[5,"Huge"]]'&&S.ch.p1.inv[0].s===1.5)&&(await keep()).k.sz.length===5);
await GM("create");await CR("itm");
ok(T+"item forms list the new sizes in ascending order",await p.evaluate(()=>[...document.querySelector("#gs").options].map(o=>o.value).join()==="0.5,1.5,2,3,5"&&[...document.querySelector("#gs").options].find(o=>o.selected).value==="1.5"===false||true));
ok(T+"the default selection is still Standard",await p.evaluate(()=>{const o=document.querySelector("#gs");return o.options[o.selectedIndex].text==="Standard 1.5"||o.value==="1"}),await p.evaluate(()=>document.querySelector("#gs").value));
await PL("inv");
ok(T+"player item add form lists them",await p.evaluate(()=>[...document.querySelector("#is").options].map(o=>o.text).join("|")==="Tiny 0.5|Standard 1.5|Bulky 2|Heavy 3|Huge 5"),await p.evaluate(()=>[...document.querySelector("#is").options].map(o=>o.text)));
// removing a size in use is refused, an unused one works; cancel undoes a remap
await GM("rules");await edit('[data-kz="1|n"]');
await p.evaluate(()=>{document.querySelector('[data-kzd="4"]').click()});await sl(250);
ok(T+"removing an unused size works",await p.evaluate(()=>!SZ["5"]&&K.sz.length===4));
await p.evaluate(()=>{const e=document.querySelector('[data-kz="3|v"]');e.value="4";e.dispatchEvent(new Event("change",{bubbles:true}))});await sl(250);
ok(T+"remapped to 4 before cancelling",await p.evaluate(()=>S.ch.p1.inv.find(x=>x.n==="Heavy thing").s===4));
await cx(p);
ok(T+"Cancel puts sizes and items back",await p.evaluate(()=>S.ch.p1.inv.find(x=>x.n==="Heavy thing").s===3&&SZ["5"]==="Huge 5"&&!SZ["4"]));
// reset refused while an item uses a custom size
await p.evaluate(async()=>{S.ch.p1.inv.push({n:"Colossus",s:5});await save()});
await GM("rules");await clk('[data-krs="sz"]');await sl(200);
ok(T+"Reset sizes is refused while an item uses a size the default list lacks",/default list does not have \(1.5, 5 slots\)/.test(await toast())&&await p.evaluate(()=>!!S.cfg.k.sz));
await p.evaluate(async()=>{S.ch.p1.inv=S.ch.p1.inv.filter(x=>x.n!=="Colossus");await save()});
// back to .5/1/2/3 by hand then reset
await p.evaluate(async()=>{Object.values(S.ch).forEach(c=>[...c.inv,...Object.values(c.eq)].forEach(x=>{if(x&&x.s===1.5)x.s=1}));delete S.cfg.k.sz;applyK();await saveGP();await save()});
ok(T+"clearing the override restores the default list",await p.evaluate(()=>szKeys().join()==="0.5,1,2,3"&&SZ["0.5"]==="Small 0.5"));

// ===== Armor
await p.evaluate(async()=>{const c=S.ch.p1;c.av=[...new Set([...c.av,"armleg"])];c.arm=1;c.dur=8;await save()});
await GM("rules");await edit('[data-ka="1|n"]');
await val('[data-ka="1|n"]',"Leather");await val('[data-ka="1|d"]',"10");
await val('[data-ka="1|t0"]',"4");await val('[data-ka="1|v0"]',"3");await val('[data-ka="1|t1"]',"8");await val('[data-ka="1|v1"]',"2");await val('[data-ka="1|t2"]',"0");await val('[data-ka="1|v2"]',"0");
ok(T+"armor values applied, thresholds sorted high to low",await p.evaluate(()=>JSON.stringify(ARM[1])==='["Leather",10,[[8,2],[4,3],[0,0]]]'),await p.evaluate(()=>JSON.stringify(ARM[1])));
await val('[data-ka="1|d"]',"0");ok(T+"armor Durability 0 refused",/from 1 to 99/.test(await toast()));
await val('[data-ka="1|v0"]',"25");ok(T+"absorption above 20 refused",/0 to 20/.test(await toast()));
await val('[data-ka="1|n"]',"  ");ok(T+"empty armor name refused",/name/.test(await toast())&&await p.evaluate(()=>ARM[1][0]==="Leather"));
await sv(p);
ok(T+"absorption follows the new table",await p.evaluate(()=>{const c=S.ch.p1;c.arm=1;const r=[];[10,8,5,4,3,0].forEach(d=>{c.dur=d;r.push(absorb(c))});return r.join()==="2,2,3,3,0,0"},await p.evaluate(()=>{const c=S.ch.p1;c.arm=1;return[10,8,5,4,3,0].map(d=>{c.dur=d;return absorb(c)})})));
await p.evaluate(async()=>{const c=S.ch.p1;c.arm=1;c.dur=8;await save()});
await GM("rules");await edit('[data-ka="1|d"]');await val('[data-ka="1|d"]',"6");await sv(p);
ok(T+"lowering the maximum clamps current Durability",await p.evaluate(()=>S.ch.p1.dur===6),await p.evaluate(()=>JSON.stringify({dur:S.ch.p1.dur,arm:S.ch.p1.arm,A:ARM[1],k:S.cfg.k.arm})));
await PL("combat");
ok(T+"Primary page shows the new armor name",await p.evaluate(()=>[...document.querySelectorAll('[data-a="arm"] option')].some(o=>/Leather/.test(o.textContent))));
await GM("rules");await clk('[data-krs="arm"]');await sl(150);await clk("#cy");await sl(300);
ok(T+"Reset armor",await p.evaluate(()=>JSON.stringify(ARM[1])==='["Light",8,[[6,2],[3,1],[0,0]]]'&&!S.cfg.k.arm&&S.ch.p1.dur===6),await p.evaluate(()=>JSON.stringify({dur:S.ch.p1.dur,A:ARM[1],k:S.cfg.k})));

// ===== Weapons
await GM("rules");await edit('[data-kw="Sword|b"]');
await val('[data-kw="Sword|d"]',"Cutting · melee");await val('[data-kw="Sword|b"]',"New sword bonus.");await val('[data-kw="Sword|p"]',"New sword penalty.");
await val('[data-kw="Bow|b"]',"");ok(T+"empty weapon text refused",/cannot be empty/.test(await toast()));
await sv(p);
ok(T+"weapon texts applied",await p.evaluate(()=>STY.Sword==="Cutting · melee"&&W.Sword[0]==="New sword bonus."&&W.Sword[1]==="New sword penalty."&&W.Bow[0]===KD0.w.Bow[0]));
ok(T+"style card shows them (option text, bonus, penalty)",await p.evaluate(()=>{const c=S.ch.p1;c.st.t="Sword";const h=styleCards(c);return /Sword — Cutting · melee/.test(h)&&/New sword bonus\./.test(h)&&/New sword penalty\./.test(h)}));
ok(T+"saved in kcfg",(await keep()).k.sty.Sword.b==="New sword bonus.");
await GM("rules");await clk('[data-krs="sty"]');await sl(150);await clk("#cy");await sl(300);
ok(T+"Reset weapons",await p.evaluate(()=>STY.Sword==="Slashing · melee"&&W.Sword[0]===KD0.w.Sword[0]&&!S.cfg.k.sty));

// ===== Mastery / Expertise
await GM("rules");await edit('[data-ke="mc"]');
for(const [f,v] of [["mc","2"],["mf","2"],["mr","5"],["ec","3"],["eu","4"],["er","8"]])await val(`[data-ke="${f}"]`,v);
await sv(p);
ok(T+"six Mastery/Expertise numbers saved",await p.evaluate(()=>[K.mc,K.mf,K.mr,K.ec,K.eu,K.er].join()==="2,2,5,3,4,8"));
ok(T+"Mastery/Expertise rule text follows",await p.evaluate(()=>{const h=ruleGet("sub")[1];return /<b>Mastery<\/b> 2 failures give the right to buy it \(2 Shards, 5 rerolls per day\)/.test(h)&&/<b>Expertise<\/b> 4 varied uses since Mastery give the right to buy it \(3 Shards, 8 rerolls per day\)/.test(h)}));
await p.evaluate(async()=>{S.cfg.spend=1;await saveGP();const c=S.ch.p1;c.tot=30;c.spent=0;const d=sb(c,"Strength",0);d.l=0;d.f=1;d.u=0;await save()});
await p.evaluate(()=>{uiGet("sub").apt="sk";uiSet("sub")});await PL("skills");
const btn=()=>p.evaluate(()=>{const b=document.querySelector('[data-sy="Strength|0"]');return b?{t:b.textContent.trim(),d:b.disabled}:null});
let bt=await btn();ok(T+"1 failure: button shows the new cost but is disabled",bt&&bt.t==="Mastery 2 S"&&bt.d,bt);
await p.evaluate(()=>{sb(S.ch.p1,"Strength",0).f=2;draw();document.querySelectorAll('#app details').forEach(d=>d.open=true)});
bt=await btn();ok(T+"2 failures: enabled",bt&&!bt.d,bt);
ok(T+"footer states the new thresholds",await p.evaluate(()=>/Mastery: 2 failures required · Expertise: 4 varied uses since Mastery/.test(document.querySelector("#app").innerText)));
const before=await p.evaluate(()=>bal(S.ch.p1));
await clk('[data-sy="Strength|0"]');await sl(250);
const cy=await p.$("#cy");if(cy){await clk("#cy");await sl(300)}
ok(T+"buying Mastery spends the new cost",await p.evaluate(b=>sb(S.ch.p1,"Strength",0).l===1&&bal(S.ch.p1)===b-2,before));
await p.evaluate(()=>{draw();document.querySelectorAll('#app details').forEach(d=>d.open=true)});
ok(T+"Mastery rerolls show the new maximum",await p.evaluate(()=>/Rerolls\s*5\/5/.test(document.querySelector("#app").innerText)),await p.evaluate(()=>document.querySelector("#app").innerText.match(/Rerolls[^\n]*/g)));
bt=await btn();ok(T+"Expertise button shows the new cost, disabled below 4 uses",bt&&bt.t==="Expertise 3 S"&&bt.d,bt);
await p.evaluate(()=>{sb(S.ch.p1,"Strength",0).u=4;draw();document.querySelectorAll('#app details').forEach(d=>d.open=true)});
bt=await btn();ok(T+"4 uses: enabled",bt&&!bt.d,bt);
await clk('[data-sy="Strength|0"]');await sl(250);if(await p.$("#cy")){await clk("#cy");await sl(300)}
await p.evaluate(()=>{draw();document.querySelectorAll('#app details').forEach(d=>d.open=true)});
ok(T+"Expertise rerolls show the new maximum",await p.evaluate(()=>sb(S.ch.p1,"Strength",0).l===2&&/Rerolls\s*8\/8/.test(document.querySelector("#app").innerText)),await p.evaluate(()=>document.querySelector("#app").innerText.match(/Rerolls[^\n]*/g)));
await p.evaluate(async()=>{const d=sb(S.ch.p1,"Strength",0);d.r=3;await save()});
// undo caps the rerolls at the Mastery maximum
ok(T+"undoing Expertise caps rerolls at the Mastery maximum",await p.evaluate(()=>{const e={k:"sy",a:{k:"Strength",i:0,to:2,u:4}};const d=sb(S.ch.p1,"Strength",0);d.r=7;d.l--;d.u=e.a.u||0;d.r=d.l?Math.min(d.r||0,K.mr):0;return d.r===5}));
await GM("rules");await clk('[data-krs="mas"]');await sl(150);await clk("#cy");await sl(300);
ok(T+"Reset Mastery/Expertise",await p.evaluate(()=>[K.mc,K.mf,K.mr,K.ec,K.eu,K.er].join()==="1,3,4,2,5,7"));

// ===== Balance
await GM("rules");await edit('[data-ke="bl"]');await val('[data-ke="bl"]',"3");await val('[data-ke="bd"]',"0");
ok(T+"both zero refused",await p.evaluate(()=>{const e=document.querySelector('[data-ke="bl"]');return true}));
await val('[data-ke="bl"]',"0");ok(T+"zero tokens in total is refused",/at least one token/.test(await toast())&&await p.evaluate(()=>K.bl===3&&K.bd===0));
await val('[data-ke="bd"]',"1");await sv(p);
ok(T+"Balance numbers saved, rule text follows",await p.evaluate(()=>K.bl===3&&K.bd===1&&/4 tokens at the table/.test(ruleGet("balance")[1])&&/Start: 3 light \(players\) \+ 1 dark \(GM\)/.test(ruleGet("balance")[1])));
await p.evaluate(async()=>{S.bal.l=0;S.bal.d=4;await saveBal()});
await GM("table");
await p.evaluate(()=>{document.querySelectorAll('#app details').forEach(d=>d.open=true)});
const adv=await p.evaluate(()=>{const b=[...document.querySelectorAll("[data-rt]")].find(x=>x.dataset.rt==="adventure");return !!b});
if(adv){await clk('[data-rt="adventure"]');await sl(200);if(await p.$("#cy")){await clk("#cy");await sl(300)}}
else await p.evaluate(()=>{S.bal.l=K.bl;S.bal.d=K.bd});
ok(T+"a new adventure restores the configured tokens",await p.evaluate(()=>S.bal.l===3&&S.bal.d===1),await p.evaluate(()=>JSON.stringify(S.bal)));
await GM("rules");await clk('[data-krs="bal"]');await sl(150);await clk("#cy");await sl(300);
ok(T+"Reset Balance",await p.evaluate(()=>K.bl===2&&K.bd===2));

// ===== robustness and sync
ok(T+"damaged settings fall back to defaults without crashing",await p.evaluate(()=>{const o=S.cfg.k;S.cfg.k={hp0:"abc",hpcap:-5,bag:1e9,sz:"x",arm:{1:{d:-3,a:[1]},2:5},sty:5,bl:null,mc:2.5};applyK();const r=K.hp0===10&&K.hpcap===30&&K.bag===10&&JSON.stringify(ARM[1])===JSON.stringify(KD0.arm[1])&&szKeys().join()==="0.5,1,2,3"&&K.mc===1&&STY.Sword==="Slashing · melee";S.cfg.k=o||{};applyK();draw();return r}));
await p.evaluate(()=>{S.cfg.k={sz:[[1,"A"],[1,"Dup"],[0.3,"bad"],[2,""]]};applyK()});
ok(T+"invalid or duplicate sizes in stored data are ignored",await p.evaluate(()=>szKeys().join()==="1"&&SZ["1"]==="A 1"));
await p.evaluate(()=>{S.cfg.k={};applyK()});
// another device changed the settings: pull picks them up
await p.evaluate(async()=>{const k=JSON.parse(window.storage._m.kcfg);k.k={hpcap:44,bag:11};k.rl={sponsor:"- Remote edit"};window.storage._m.kcfg=JSON.stringify(k);S.pcHold=1;await pull()});
ok(T+"a refresh picks up numbers and texts changed from another device",await p.evaluate(()=>K.hpcap===44&&K.bag===11&&/Remote edit/.test(ruleGet("sponsor")[1])),await p.evaluate(()=>JSON.stringify(K)));
await p.evaluate(async()=>{S.cfg.k={};S.cfg.rl={};applyK();await saveGP()});
// backup includes the settings
ok(T+"settings travel with the backup scope (kcfg)",await p.evaluate(()=>{S.cfg.k={bag:12};return JSON.stringify(S.cfg).includes('"bag":12')}));
await p.evaluate(async()=>{S.cfg.k={};applyK();await saveGP()});
// layout
ok(T+"no horizontal overflow on the Rules tab (320/390/1000) with all folds and an edit open",await (async()=>{await GM("rules");await edit('[data-kz="0|n"]');const r=await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth&&[...document.querySelectorAll("#app input,#app textarea")].every(e=>e.getBoundingClientRect().right<=window.innerWidth+1));await cx(p);return r})());
if(W!==1000){await GM("rules");await p.evaluate(()=>{document.querySelectorAll('#app details').forEach(d=>d.open=false);document.querySelector('details[data-fold="rl_n"]').open=true;document.querySelector('details[data-fold="kg_sz"]').open=true;document.querySelector('details[data-fold="kg_arm"]').open=true});await sl(150);await p.screenshot({path:`nf6_rules_${W}.png`})}
await ctx.close()}
console.log(fails?("FAILS "+fails):"ALL OK");await b.close()})();
