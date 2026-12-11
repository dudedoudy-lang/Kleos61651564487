import http from "node:http";import fs from "node:fs";
import {fileURLToPath} from "node:url";
const worker=(await import(new URL("../worker/index.js",import.meta.url).href)).default;
const {keepAlive,mapReset}=await import(new URL("../worker/index.js",import.meta.url).href);
// ---- fake Supabase PostgREST (only the query shapes the Worker uses)
export const mapdb={ent:new Map(),meta:{rev:0,cfg:{}}};export const mapClear=()=>{mapdb.ent.clear();mapdb.meta={rev:0,cfg:{}};mapReset()};
export const db=new Map();export const st={down:false,log:[],bytes:{}};
const SECRET="sb_secret_test",URLB="https://fake.supabase.co";
const realFetch=globalThis.fetch;
function rows(){return[...db].map(([key,r])=>({key,...r}))}
function match(part,key){const[,op,...rest]=part.match(/^key\.(\w+)\.(.*)$/);const v=part.split(".").slice(2).join(".");return op==="eq"?key===v:op==="like"?key.startsWith(v.replace(/\*$/,"")):false}
globalThis.fetch=async(u,init={})=>{u=String(u);if(!u.startsWith(URBB()))return realFetch(u,init);return fake(u,init)};
function URBB(){return URLB}
async function fake(u,init){const url=new URL(u),h=new Headers(init.headers||{}),m=init.method||"GET";
 st.log.push(m+" "+url.pathname+url.search.slice(0,80));
 if(st.down)return new Response("paused",{status:503});
 if(h.get("apikey")!==SECRET)return new Response("bad key",{status:401});
 if(h.get("authorization"))return new Response("sb_secret must not be sent as Bearer",{status:400});
 const ok=(b,s=200)=>new Response(JSON.stringify(b),{status:s,headers:{"content-type":"application/json"}});
 if(url.pathname.startsWith("/rest/v1/map_")||url.pathname.startsWith("/rest/v1/rpc/")){
  const t=url.pathname.split("/").pop(),inIds=()=>{const v=url.searchParams.get("id")||"";return v.startsWith("in.(")?[...v.slice(4,-1).matchAll(/"([^"]+)"/g)].map(x=>x[1]):null};
  if(st.mapDown)return new Response("map down",{status:500});
  if(t==="map_meta"){if(m==="GET")return ok([{rev:mapdb.meta.rev,cfg:mapdb.meta.cfg}]);if(m==="PATCH"){const b=JSON.parse(init.body);if(b.cfg)mapdb.meta.cfg=b.cfg;return new Response(null,{status:204})}}
  if(t==="map_ent"){
   if(m==="GET"){let r=[...mapdb.ent.values()].sort((a,b)=>a.id<b.id?-1:1);const ids=inIds();if(ids)r=r.filter(x=>ids.includes(x.id));const off=+(url.searchParams.get("offset")||0),lim=+(url.searchParams.get("limit")||1000);st.mapReads=(st.mapReads||0)+1;return ok(r.slice(off,off+lim).map(x=>({id:x.id,kind:x.kind,owner:x.owner,data:x.data})))}
   if(m==="POST"){for(const r of JSON.parse(init.body))mapdb.ent.set(r.id,r);return new Response(null,{status:201})}
   if(m==="DELETE"){for(const id of inIds()||[])mapdb.ent.delete(id);return new Response(null,{status:204})}}
  if(t==="map_bump"&&m==="POST"){mapdb.meta.rev++;return ok(mapdb.meta.rev)}
  return new Response("?",{status:400})}
 if(m==="GET"){let r=rows();const kf=url.searchParams.get("key");if(st.failGetKey&&(kf==="eq."+st.failGetKey||(url.searchParams.get("or")||"").includes("key.eq."+st.failGetKey)))return new Response("boom",{status:500});if(kf&&kf.startsWith("eq."))r=r.filter(x=>x.key===kf.slice(3));if(kf&&kf.startsWith("like."))r=r.filter(x=>x.key.startsWith(kf.slice(5).replace(/\*$/,"")));const or=url.searchParams.get("or");if(or){const parts=or.replace(/^\(|\)$/g,"").split(",");r=r.filter(x=>parts.some(p=>match(p,x.key)))}
  const lim=url.searchParams.get("limit");if(lim)r=r.slice(0,+lim);const sel=(url.searchParams.get("select")||"*").split(",");return ok(r.map(x=>Object.fromEntries(sel.map(k=>{const a=k.match(/^(\w+):value->>(\w+)$/);return a?[a[1],(x.value||{})[a[2]]]:[k,x[k]]}))))}
 if(m==="POST"){const body=JSON.parse(init.body);for(const r of body){if(r.value===null||r.value===undefined)return new Response("null",{status:400});db.set(r.key,{value:r.value,updated_at:r.updated_at})}return new Response(null,{status:201})}
 if(m==="DELETE"){const k=url.searchParams.get("key");const list=k.startsWith("eq.")?[k.slice(3)]:[...k.matchAll(/"([^"]+)"/g)].map(x=>x[1]);for(const x of list)db.delete(x);return new Response(null,{status:204})}
 if(m==="PATCH"){const k=(url.searchParams.get("key")||"").replace(/^eq\./,""),ts=(url.searchParams.get("updated_at")||"").replace(/^eq\./,"");
  if(st.beforePatch)st.beforePatch(k);st.patches=(st.patches||0)+1;
  const row=db.get(k),body=JSON.parse(init.body);
  if(!row||row.updated_at!==ts)return ok([]);
  db.set(k,{value:body.value,updated_at:body.updated_at});return ok([{key:k,value:body.value,updated_at:body.updated_at}])}
 return new Response("?",{status:400})}
const env={SUPABASE_URL:URLB,SUPABASE_SERVICE_KEY:SECRET,ASSETS:{async fetch(req){const p=new URL(req.url).pathname;const f=fileURLToPath(new URL("../app",import.meta.url))+p;if(p.includes("..")||!fs.existsSync(f))return new Response("nf",{status:404});return new Response(fs.readFileSync(f),{headers:{"content-type":"text/html"}})}}};
const srv=http.createServer(async(rq,rs)=>{const chunks=[];for await(const c of rq)chunks.push(c);const body=Buffer.concat(chunks);
 const req=new Request("http://localhost:8787"+rq.url,{method:rq.method,headers:rq.headers,body:["GET","HEAD"].includes(rq.method)?undefined:body});
 const res=await worker.fetch(req,env);const out=Buffer.from(await res.arrayBuffer());if(rq.url.startsWith("/api/snapshot")){st.bytes.snap=(st.bytes.snap||[]);st.bytes.snap.push(out.length)}
 rs.writeHead(res.status,Object.fromEntries(res.headers));rs.end(out)});
export const start=()=>new Promise(r=>srv.listen(8787,r));export const stop=()=>srv.close();
export const sched=()=>worker.scheduled({}, env, {waitUntil:p=>p});export {keepAlive,env,mapReset};
// ---- fake KV namespace for the BACKUP binding (Lot 2)
export const bk={map:new Map(),lists:0,puts:[],enabled:true};
env.BACKUP={async put(k,v,o){bk.puts.push({k,o});bk.map.set(k,{v,o})},async get(k){return bk.map.has(k)?bk.map.get(k).v:null},async list({prefix="",limit=1000}={}){bk.lists++;return{keys:[...bk.map].filter(([k])=>k.startsWith(prefix)).slice(0,limit).map(([name,x])=>({name,metadata:x.o&&x.o.metadata}))}}};
export const setBackup=on=>{if(on)env.BACKUP=bk.fake;else{bk.fake=bk.fake||env.BACKUP;delete env.BACKUP}};bk.fake=env.BACKUP;

export const schedP=async()=>{let p;await worker.scheduled({},env,{waitUntil:x=>{p=x}});return p};
