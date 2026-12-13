// The main page is assembled from main/src/*.part (python3 main/build.py). The committed page must be exactly that assembly,
// the pieces must be numbered without gaps, and every piece must end with a line break (so a join can never glue two lines).
const fs=require('fs'),path=require('path'),cp=require('child_process');
let fails=0;const ok=(n,c,x)=>{console.log((c?"PASS ":"FAIL ")+n+(c?"":" "+JSON.stringify(x)));if(!c)fails++};
const root=path.join(__dirname,'..'),src=path.join(root,'main','src');
const files=fs.existsSync(src)?fs.readdirSync(src).sort():[];
ok("main/src exists with pieces",files.length>=10,files.length);
ok("only .part files",files.every(f=>/^\d\d-[a-z0-9-]+\.part$/.test(f)),files);
ok("numbers 01..N without gaps or duplicates",files.every((f,i)=>+f.slice(0,2)===i+1),files.map(f=>f.slice(0,2)));
const bufs=files.map(f=>fs.readFileSync(path.join(src,f)));
ok("every piece ends with a line break",bufs.every(b=>b.length&&b[b.length-1]===10));
const page=fs.readFileSync(path.join(root,'app','kleos-test-local-en.html'));
ok("app page equals the pieces joined, byte for byte",Buffer.concat(bufs).equals(page),{pieces:Buffer.concat(bufs).length,page:page.length});
ok("page starts with the doctype and ends with </html>",page.toString('utf8',0,15)==="<!DOCTYPE html>"&&page.toString('utf8').trimEnd().endsWith("</html>"));
let r;try{r=cp.spawnSync('python3',[path.join(root,'main','build.py'),'--check'],{encoding:'utf8'})}catch(e){r={error:e}}
if(r.error||r.status===null)console.log("SKIP python3 build.py --check (python3 not available here)");
else ok("python3 main/build.py --check agrees",r.status===0,r.stdout+r.stderr);
console.log(fails?`\n${fails} FAILED`:'\nALL PASS');process.exit(fails?1:0);
