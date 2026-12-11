// Kleos Worker (Cloudflare): serves the site, exposes a small storage API in front of Supabase,
// and runs a daily keep-alive so the free Supabase project is never paused for inactivity.
//
// Secrets / variables (Cloudflare dashboard > the Worker > Settings > Variables and Secrets):
//   SUPABASE_URL          e.g. https://xxxx.supabase.co            (plain variable)
//   SUPABASE_SERVICE_KEY  the secret key (or legacy service_role)  (Secret, never in the repo)
//   TABLE_CODE           optional: the code of the table (Secret). When it is set, every /api request must carry it
//                         (header x-table-code, URL-encoded); without it the API is open, as before.
//   BACKUP                optional KV namespace binding: the daily cron copies the whole database into it (kept 14 days)

const KEYS = new Set(["kch", "klog", "kbal", "kacc", "kcfg", "kq"]); // the data sets every visitor polls (kq = the quests published to the players)
const SOLO = new Set(["klogarc", "kqm"]);                       // archived session logs and the GM's master quest list (with the hidden quests): read and written on request only, never part of the poll
const ID = /^[A-Za-z0-9_-]{1,40}$/;                            // character ids
const MAX_BODY = 1_000_000;                                   // bytes per request
const PAGE = "/kleos-test-local-en.html";                      // served at "/"

// ---- request limits (per minute) -------------------------------------------------------------
// A normal player makes ~15 requests/min (one poll every 4 s) plus a few saves. Six players sharing one
// Wi-Fi stay well under these numbers. Keep them in line with `ratelimits` in wrangler.jsonc.
const LIMITS = { LIMIT_IP: 300, LIMIT_WRITE: 120, LIMIT_ALL: 1200 }; // per visitor / per visitor (saves only) / whole site
const mem = new Map(); // fallback counter (per Worker instance), used when the Cloudflare binding is not available

function ipKey(ip) { // IPv6: one visitor = one /64, so rotating the end of the address does not help
  if (!ip.includes(":")) return ip;
  const [h, t = ""] = ip.split("::");
  const a = h ? h.split(":") : [], b = t ? t.split(":") : [];
  const full = ip.includes("::") ? [...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill("0"), ...b] : a;
  return full.slice(0, 4).map((x) => x.padStart(4, "0")).join(":");
}
async function allowed(env, name, key) {
  const b = env[name];
  if (b && typeof b.limit === "function") {
    try { return (await b.limit({ key })).success; } catch { /* binding unavailable: use the fallback */ }
  }
  const w = Math.floor(Date.now() / 60000), id = name + ":" + key, e = mem.get(id);
  if (!e || e.w !== w) {
    if (mem.size > 5000) for (const [k, v] of mem) if (v.w !== w) mem.delete(k);
    mem.set(id, { w, n: 1 });
    return true;
  }
  return ++e.n <= LIMITS[name];
}
async function underLimit(req, env) {
  const ip = ipKey(req.headers.get("cf-connecting-ip") || "unknown");
  if (!(await allowed(env, "LIMIT_ALL", "all"))) return false;
  if (!(await allowed(env, "LIMIT_IP", ip))) return false;
  return (req.method !== "PUT" && req.method !== "POST") || (await allowed(env, "LIMIT_WRITE", ip));
}

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

// ---- Supabase REST (PostgREST) ------------------------------------------------------------
function sb(env, path, init = {}) {
  const key = env.SUPABASE_SERVICE_KEY;
  const headers = { apikey: key, "content-type": "application/json", ...(init.headers || {}) };
  if (key.startsWith("eyJ")) headers.authorization = "Bearer " + key; // legacy JWT keys only
  return fetch(env.SUPABASE_URL.replace(/\/+$/, "") + "/rest/v1/" + path, { ...init, headers });
}
async function must(res, what) {
  if (!res.ok) throw new Error(what + " failed: HTTP " + res.status + " " + (await res.text()).slice(0, 200));
  return res;
}
const upsert = (env, rows) =>
  sb(env, "kv?on_conflict=key", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify(rows) });

const logical = (key, solo) => (key.startsWith("kch/") ? "kch" : KEYS.has(key) || (solo && SOLO.has(key)) ? key : null);

// revision of every data set: latest update + number of rows (so deletions are noticed too)
async function revisions(env) {
  const res = await must(await sb(env, "kv?select=key,updated_at"), "revisions");
  const agg = {};
  for (const r of await res.json()) {
    const k = logical(r.key);
    if (!k) continue;
    const a = (agg[k] ||= { max: "", n: 0 });
    if (r.updated_at > a.max) a.max = r.updated_at;
    a.n++;
  }
  const revs = {};
  for (const k in agg) revs[k] = agg[k].max + "#" + agg[k].n;
  return revs;
}

async function values(env, keys) {
  if (!keys.length) return {};
  const parts = keys.map((k) => (k === "kch" ? "key.like.kch/*" : "key.eq." + k));
  const url = new URL("https://x/kv");
  url.searchParams.set("select", "key,value");
  url.searchParams.set("or", "(" + parts.join(",") + ")");
  const res = await must(await sb(env, "kv" + url.search), "read");
  const out = {};
  for (const r of await res.json()) {
    const k = logical(r.key, true);
    if (!k) continue;
    if (k === "kch") (out.kch ||= {})[r.key.slice(4)] = r.value;
    else out[k] = r.value;
  }
  return out;
}

// ---- API ------------------------------------------------------------------------------------
function sameOrigin(req) {
  const o = req.headers.get("origin");
  if (o && o !== new URL(req.url).origin) return false;
  const f = req.headers.get("sec-fetch-site");
  return !f || f === "same-origin" || f === "none";
}

// ---- table code (optional) ----------------------------------------------------------------------
const tableCode = (env) => (typeof env.TABLE_CODE === "string" ? env.TABLE_CODE.trim() : "");
function safeEq(a, b) { // compares the whole strings, never stopping at the first difference
  const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b);
  let d = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) d |= (x[i] || 0) ^ (y[i] || 0);
  return d === 0;
}
function gateOk(req, env) {
  const want = tableCode(env);
  if (!want) return true;
  let got = req.headers.get("x-table-code") || "";
  try { got = decodeURIComponent(got); } catch { return false; }
  return safeEq(got.trim(), want);
}

// ---- backups --------------------------------------------------------------------------------------
// Every day the cron copies the whole database (all rows) into Cloudflare KV (free), kept KEEP_DAYS days.
// "Back up now" on the GM page does the same on demand. Without the BACKUP binding everything reports "not set up".
const KEEP_DAYS = 14;
const SNAP_ID = /^[0-9]{4}-[0-9]{2}-[0-9]{2}(T[0-9]{2}-[0-9]{2}-[0-9]{2}Z)?$/;
export async function snapshotNow(env, manual) {
  if (!env.BACKUP) throw new Error("BACKUP binding missing");
  const now = new Date();
  const res = await must(await sb(env, "kv?select=key,value,updated_at&order=key"), "backup read");
  const rows = (await res.json()).filter((r) => !r.key.startsWith("_")); // _keepalive is not data
  if (rows.length >= 1000) throw new Error("backup: too many rows for one request");
  const id = manual ? now.toISOString().slice(0, 19).replace(/:/g, "-") + "Z" : now.toISOString().slice(0, 10);
  const body = JSON.stringify({ id, at: now.toISOString(), rows });
  const meta = { at: now.toISOString(), n: rows.length, bytes: body.length, manual: !!manual };
  await env.BACKUP.put("snap:" + id, body, { expirationTtl: KEEP_DAYS * 86400, metadata: meta });
  return { id, ...meta };
}

// ---- interactive map -----------------------------------------------------------------------------
// Tables map_meta (revision counter + settings) and map_ent (one row per layer / element / note / fog zone / token).
// Nothing here is readable by the browser directly: every page talks to this Worker, which knows who is asking.
// Login: the password is checked here against the accounts (same hash as the site) and a signed 24 h token is returned.
// Sync: the Worker only sends what the person may see (hidden elements, hidden layers and unshared notes never leave it).
const MAP_LIM = { layers: 40, items: 3000, notes: 1500, notesPer: 400, fog: 400, pawns: 30, ops: 300, name: 120, desc: 4000, icon: 8, legend: 40, ptsLine: 300, ptsZone: 300, ptsDraw: 8000, strokes: 400, shares: 40, bytes: 250_000 };
const MAP_PALETTE = ["#1f5fa8", "#2e7d46", "#8a3fa0", "#c06a12", "#0f7f86", "#a8322d", "#6b6b2a", "#b0407a"];
const MAP_ID = /^[A-Za-z0-9_-]{1,24}$/, HEX6 = /^#[0-9a-fA-F]{6}$/;
const TOK_MS = 86_400_000, te = new TextEncoder();
let accCache = { at: 0, v: null }, rosterCache = { at: 0, v: null }, rowsCache = { rev: -1, at: 0, rows: null }, hmacKeyP = null;
const loginFails = new Map(); // per Worker instance: a soft brake on password guessing
export function mapReset() { accCache = { at: 0, v: null }; rosterCache = { at: 0, v: null }; rowsCache = { rev: -1, at: 0, rows: null }; hmacKeyP = null; loginFails.clear(); }

const b64u = (u8) => btoa(String.fromCharCode(...u8)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64u = (t) => Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((t.length + 3) % 4)), (c) => c.charCodeAt(0));
const hmacKey = (env) => (hmacKeyP ||= crypto.subtle.importKey("raw", te.encode("kleos-map-v1|" + env.SUPABASE_SERVICE_KEY), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]));
async function signTok(env, payload) {
  const body = b64u(te.encode(JSON.stringify(payload)));
  return body + "." + b64u(new Uint8Array(await crypto.subtle.sign("HMAC", await hmacKey(env), te.encode(body))));
}
async function readTok(env, tok) {
  const [body, sig] = String(tok || "").split(".");
  if (!body || !sig) return null;
  try {
    if (!(await crypto.subtle.verify("HMAC", await hmacKey(env), unb64u(sig), te.encode(body)))) return null;
    const p = JSON.parse(new TextDecoder().decode(unb64u(body)));
    return p && typeof p.e === "number" && p.e > Date.now() ? p : null;
  } catch { return null; }
}
async function sha256hex(t) { return [...new Uint8Array(await crypto.subtle.digest("SHA-256", te.encode(t)))].map((x) => x.toString(16).padStart(2, "0")).join(""); }
async function accounts(env) { // the site's accounts, cached a few seconds
  if (accCache.v && Date.now() - accCache.at < 10_000) return accCache.v;
  const res = await must(await sb(env, "kv?select=value&key=eq.kacc"), "accounts");
  const r = (await res.json())[0];
  accCache = { at: Date.now(), v: (r && r.value && typeof r.value === "object" ? r.value : {}) };
  return accCache.v;
}
async function roster(env) { // the player sheets: id + character name, cached 30 s
  if (rosterCache.v && Date.now() - rosterCache.at < 30_000) return rosterCache.v;
  const res = await must(await sb(env, "kv?select=key,name:value->>name&key=like.kch/*"), "roster");
  const list = (await res.json()).map((r) => ({ id: r.key.slice(4), name: String(r.name || r.key.slice(4)).slice(0, 60) })).filter((p) => MAP_ID.test(p.id))
    .sort((a, b) => a.id.localeCompare(b.id, "en", { numeric: true }));
  rosterCache = { at: Date.now(), v: list };
  return list;
}
async function authz(req, env) { // -> { id: "gm" | player id, gm, u } or null
  const h = req.headers.get("authorization") || "";
  const p = h.startsWith("Bearer ") ? await readTok(env, h.slice(7)) : null;
  if (!p) return null;
  const a = (await accounts(env))[p.u];
  if (!a || a.off || typeof a.h !== "string" || !a.h.startsWith(p.f)) return null; // disabled, deleted, or password changed since
  const id = a.id === "mj" ? "gm" : a.id;
  if (id !== p.i || (id !== "gm" && !MAP_ID.test(id))) return null;
  return { id, gm: id === "gm", u: p.u };
}
async function mapLogin(req, env) {
  const ip = ipKey(req.headers.get("cf-connecting-ip") || "unknown"), f = loginFails.get(ip);
  if (f && f.n >= 8 && Date.now() - f.t < 600_000) return json({ error: "Too many attempts. Wait a few minutes." }, 429);
  let b; try { b = JSON.parse(await req.text()); } catch { return json({ error: "Bad JSON" }, 400); }
  const u = String((b && b.u) || "").trim().toLowerCase(), pw = String((b && b.p) || "");
  const a = (await accounts(env))[u];
  const good = !!a && typeof a.h === "string" && !!pw && safeEq(await sha256hex(u + "|kleos|" + pw), a.h);
  if (!good) {
    const n = f && Date.now() - f.t < 600_000 ? f.n + 1 : 1;
    loginFails.set(ip, { n, t: f && n > 1 ? f.t : Date.now() });
    return json({ error: "Wrong username or password." }, 401);
  }
  if (a.off) return json({ error: "This account is disabled. Ask the GM." }, 403);
  if (a.must) return json({ error: "Choose your own password on the site first." }, 403);
  loginFails.delete(ip);
  const id = a.id === "mj" ? "gm" : a.id;
  if (id !== "gm" && !MAP_ID.test(id)) return json({ error: "Account not linked to a sheet." }, 403);
  const e = Date.now() + TOK_MS;
  return json({ token: await signTok(env, { i: id, u, f: a.h.slice(0, 12), e }), id, gm: id === "gm", exp: e });
}

async function mapMeta(env) {
  const res = await must(await sb(env, "map_meta?select=rev,cfg&id=eq.1"), "map meta");
  const r = (await res.json())[0] || { rev: 0, cfg: {} };
  return { rev: Number(r.rev) || 0, cfg: r.cfg && typeof r.cfg === "object" ? r.cfg : {} };
}
async function mapRows(env, rev) {
  if (rowsCache.rows && rowsCache.rev === rev && Date.now() - rowsCache.at < 20_000) return rowsCache.rows;
  const out = [];
  for (let off = 0; ; off += 1000) {
    const a = await (await must(await sb(env, "map_ent?select=id,kind,owner,data&order=id&limit=1000&offset=" + off), "map read")).json();
    out.push(...a);
    if (a.length < 1000 || out.length > 20000) break;
  }
  rowsCache = { rev, at: Date.now(), rows: out };
  return out;
}
const hash32 = (t) => { let h = 5381; for (let i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
const colorsOf = (list, cfg) => Object.fromEntries(list.map((p, i) => [p.id, (cfg.pcolors && HEX6.test(cfg.pcolors[p.id]) ? cfg.pcolors[p.id] : MAP_PALETTE[i % MAP_PALETTE.length])]));

// what one person may see. `as` (GM only): look at the map as a player would; notes then need to be visible to both sides.
function mapView(rows, list, cfg, me, as) {
  const gmView = me.gm && !as, eff = as || me.id, cols = colorsOf(list, cfg);
  const seen = (n, who) => n.owner === who || n.share === "all" || (Array.isArray(n.share) && n.share.includes(who));
  const by = (k) => rows.filter((r) => r.kind === k).map((r) => r.data);
  let layers = by("layer"), items = by("item");
  if (!gmView) {
    layers = layers.filter((l) => l.pub);
    const ok = new Set(layers.map((l) => l.id));
    items = items.filter((i) => ok.has(i.layer) && (i.vis === "all" || (Array.isArray(i.vis) && i.vis.includes(eff)))).map(({ vis, ...i }) => i);
    const used = new Set(items.map((i) => i.cat).filter(Boolean));
    layers = layers.map((l) => (l.kind === "zones" ? { ...l, legend: (l.legend || []).filter((e) => used.has(e.id)) } : l));
  }
  const notes = rows.filter((r) => r.kind === "note").map((r) => r.data).filter((n) => seen(n, eff) && (gmView || me.gm === false || seen(n, "gm")));
  return {
    players: [{ id: "gm", name: "GM", color: "#7a1f24" }, ...list.map((p) => ({ ...p, color: cols[p.id] }))],
    layers, items, notes, fog: by("fog"), pawns: by("pawn"),
  };
}

const num = (v, lo, hi) => typeof v === "number" && Number.isFinite(v) && v >= lo && v <= hi;
const r5 = (v) => Math.round(v * 1e5) / 1e5;
const text = (v, max, req) => { if (typeof v !== "string" || (req && !v.trim())) throw new Error("bad text"); return v.slice(0, max); };
const pt = (q) => { if (!Array.isArray(q) || q.length !== 2 || !num(q[0], -90, 90) || !num(q[1], -400, 400)) throw new Error("bad point"); return [r5(q[0]), r5(q[1])]; };
const pts = (a, lo, hi) => { if (!Array.isArray(a) || a.length < lo || a.length > hi) throw new Error("bad points"); return a.map(pt); };
const mid = (v) => { if (typeof v !== "string" || !MAP_ID.test(v)) throw new Error("bad id"); return v; };
const hex = (v) => { if (typeof v !== "string" || !HEX6.test(v)) throw new Error("bad colour"); return v; };
const visList = (v, max) => { if (v === "all") return "all"; if (!Array.isArray(v) || v.length > max) throw new Error("bad list"); return [...new Set(v.map(mid))]; };
const CLEAN = {
  layer: (d) => ({ id: mid(d.id), name: text(d.name, MAP_LIM.name, 1), icon: text(d.icon || "★", MAP_LIM.icon), color: hex(d.color), pub: !!d.pub, kind: d.kind === "zones" ? "zones" : "places",
    legend: (Array.isArray(d.legend) ? d.legend : []).slice(0, MAP_LIM.legend).map((e) => ({ id: mid(e.id), color: hex(e.color), label: text(e.label, 60) })) }),
  item: (d) => {
    const type = d.type === "line" || d.type === "zone" ? d.type : "point";
    const o = { id: mid(d.id), layer: mid(d.layer), type, name: text(d.name, MAP_LIM.name), desc: text(d.desc || "", MAP_LIM.desc), pts: type === "point" ? pts(d.pts, 1, 1) : type === "line" ? pts(d.pts, 2, MAP_LIM.ptsLine) : pts(d.pts, 3, MAP_LIM.ptsZone), vis: visList(d.vis, MAP_LIM.shares) };
    if (d.cat != null) o.cat = mid(d.cat);
    return o;
  },
  note: (d) => {
    const type = ["line", "area", "draw"].includes(d.type) ? d.type : "point";
    const o = { id: mid(d.id), type, name: text(d.name || "", MAP_LIM.name), desc: text(d.desc || "", MAP_LIM.desc), share: visList(d.share, MAP_LIM.shares) };
    if (type === "draw") {
      if (!Array.isArray(d.pts) || d.pts.length < 1 || d.pts.length > MAP_LIM.strokes) throw new Error("bad strokes");
      let n = 0; o.pts = d.pts.map((s) => { const a = pts(s, 1, MAP_LIM.ptsDraw); n += a.length; return a; });
      if (n > MAP_LIM.ptsDraw) throw new Error("drawing too large");
      o.color = hex(d.color); if (!num(d.width, 1, 16)) throw new Error("bad width"); o.width = d.width;
    } else o.pts = type === "point" ? pts(d.pts, 1, 1) : type === "line" ? pts(d.pts, 2, MAP_LIM.ptsLine) : pts(d.pts, 3, MAP_LIM.ptsZone);
    return o;
  },
  fog: (d) => ({ id: mid(d.id), reveal: !!d.reveal, pts: pts(d.pts, 3, MAP_LIM.ptsZone) }),
  pawn: (d) => ({ id: mid(d.id), name: text(d.name, MAP_LIM.name), pos: pt(d.pos) }),
};
const GM_KINDS = new Set(["layer", "item", "fog", "pawn"]), CAP = { layer: MAP_LIM.layers, item: MAP_LIM.items, note: MAP_LIM.notes, fog: MAP_LIM.fog, pawn: MAP_LIM.pawns };

async function mapOps(req, env, me) {
  const raw = await req.text();
  if (raw.length > MAX_BODY) return json({ error: "Too large" }, 413);
  let b; try { b = JSON.parse(raw); } catch { return json({ error: "Bad JSON" }, 400); }
  const ops = b && Array.isArray(b.ops) ? b.ops : null;
  if (!ops || !ops.length || ops.length > MAP_LIM.ops) return json({ error: "Bad ops" }, 400);
  const meta = await mapMeta(env), rows = await mapRows(env, meta.rev);
  const count = {}, mine = { note: 0 };
  for (const r of rows) { count[r.kind] = (count[r.kind] || 0) + 1; if (r.kind === "note" && r.owner === me.id) mine.note++; }
  const puts = new Map(), dels = new Set(); let cfg = null;
  try {
    for (const op of ops) {
      if (!op || typeof op !== "object") throw new Error("bad op");
      if (op.k === "cfg") {
        if (!me.gm) return json({ error: "GM only" }, 403);
        const pc = op.v && op.v.pcolors, out = {};
        if (!pc || typeof pc !== "object" || Array.isArray(pc) || Object.keys(pc).length > 60) throw new Error("bad cfg");
        for (const [k, v] of Object.entries(pc)) out[mid(k)] = hex(v);
        cfg = { ...meta.cfg, pcolors: out };
        continue;
      }
      const m = /^(layer|item|note|fog|pawn)\.(put|del)$/.exec(String(op.k));
      if (!m) throw new Error("bad op kind");
      const kind = m[1];
      if (GM_KINDS.has(kind) && !me.gm) return json({ error: "GM only" }, 403);
      if (m[2] === "put") {
        const d = CLEAN[kind](op.v || {}), key = kind + ":" + d.id;
        if (JSON.stringify(d).length > MAP_LIM.bytes) throw new Error("too large");
        if (kind === "note") d.owner = me.id;
        puts.set(key, { id: key, kind, owner: kind === "note" ? me.id : null, data: d, updated_at: new Date().toISOString() });
        dels.delete(key);
      } else {
        const key = kind + ":" + mid(op.id);
        dels.add(key); puts.delete(key);
      }
    }
  } catch (e) { return json({ error: "Rejected: " + (e && e.message) }, 400); }

  // notes: only the owner touches a note, and an id can never be taken over
  const noteKeys = [...puts.keys(), ...dels].filter((k) => k.startsWith("note:"));
  if (noteKeys.length) {
    const cur = await (await must(await sb(env, "map_ent?select=id,owner&id=in.(" + noteKeys.map((k) => '"' + k + '"').join(",") + ")"), "map owners")).json();
    const owner = new Map(cur.map((r) => [r.id, r.owner]));
    for (const k of noteKeys) if (owner.has(k) && owner.get(k) !== me.id) return json({ error: "Not your note" }, 403);
    for (const k of [...dels]) if (k.startsWith("note:") && !owner.has(k)) dels.delete(k);
    let add = 0; for (const [k, r] of puts) if (r.kind === "note" && !owner.has(k)) add++;
    if (mine.note + add > MAP_LIM.notesPer) return json({ error: "Too many notes. Delete some first." }, 400);
  }
  const exist = new Set(rows.map((r) => r.id)), added = {};
  for (const [k, r] of puts) if (!exist.has(k) && r.kind !== "note") added[r.kind] = (added[r.kind] || 0) + 1;
  for (const kind of Object.keys(added)) if ((count[kind] || 0) + added[kind] > CAP[kind]) return json({ error: "Limit reached for " + kind + "s" }, 400);

  if (puts.size) await must(await sb(env, "map_ent?on_conflict=id", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify([...puts.values()]) }), "map save");
  if (dels.size) await must(await sb(env, "map_ent?id=in.(" + [...dels].map((k) => '"' + k + '"').join(",") + ")", { method: "DELETE" }), "map delete");
  if (cfg) await must(await sb(env, "map_meta?id=eq.1", { method: "PATCH", body: JSON.stringify({ cfg, updated_at: new Date().toISOString() }) }), "map settings");
  const rev = await (await must(await sb(env, "rpc/map_bump", { method: "POST", body: "{}" }), "map revision")).json();
  rowsCache = { rev: -1, at: 0, rows: null };
  return json({ ok: true, rev: Number(rev) });
}

// First-time content for an empty map. It lives here, not in the page, so that players never receive the hidden entries.
function starterRows() {
  const rows = [], now = new Date().toISOString();
  const add = (kind, d) => rows.push({ id: kind + ":" + d.id, kind, owner: null, data: d, updated_at: now });
  const L = (id, name, icon, color, pub, kind) => add("layer", { id, name, icon, color, pub, kind: kind || "places", legend: [] });
  [["cities", "Cities", "🏛", "#7a1f24"], ["poi", "Points of interest", "✦", "#8a6d1d"], ["monsters", "Monsters", "🐍", "#4d2b6b"], ["economy", "Economy", "🪙", "#7c6200"], ["sea", "Sea routes", "⚓", "#1d4e6e"], ["roads", "Roads", "🥾", "#6b4423"]].forEach((l) => L(...l, true));
  L("politics", "Politics (zones)", "🎨", "#7a1f24", true, "zones");
  let n = 0;
  const P = (layer, name, lat, lng, vis) => add("item", { id: "s" + ++n, layer, type: "point", name, desc: "", pts: [[lat, lng]], vis });
  const R = (layer, name, pts) => add("item", { id: "s" + ++n, layer, type: "line", name, desc: "", pts, vis: "all" });
  [["Athens", 37.97, 23.73], ["Sparta", 37.08, 22.43], ["Corinth", 37.91, 22.88], ["Thebes", 38.32, 23.32], ["Pella", 40.76, 22.52], ["Argos", 37.63, 22.72], ["Rhodes", 36.44, 28.22], ["Byzantion", 41.01, 28.98], ["Miletus", 37.53, 27.28], ["Syracuse", 37.07, 15.29], ["Rome", 41.89, 12.49], ["Carthage", 36.85, 10.32], ["Tyre", 33.27, 35.2], ["Memphis", 29.85, 31.25], ["Babylon", 32.54, 44.42]].forEach((c) => P("cities", ...c, "all"));
  P("poi", "Delphi — the Oracle", 38.48, 22.5, "all"); P("poi", "Mount Olympus", 40.09, 22.36, "all"); P("poi", "Olympia", 37.64, 21.63, "all"); P("poi", "Sais — temple archives", 30.96, 30.77, []);
  P("monsters", "Nemean Lion", 37.81, 22.71, []); P("monsters", "Sphinx of the Hills", 38.4, 23.2, []); P("monsters", "Sirens", 37.75, 23.35, []);
  P("economy", "Laurion silver mines", 37.72, 24.05, "all"); P("economy", "Thasos gold", 40.69, 24.65, "all"); P("economy", "Naucratis grain market", 30.9, 30.59, []);
  R("sea", "Piraeus – Rhodes – Egypt", [[37.94, 23.62], [37.4, 24.2], [36.9, 25.4], [36.5, 27.0], [36.45, 28.35], [34.2, 29.6], [31.35, 30.35]]);
  R("sea", "Corinth – Sicily", [[38.0, 22.8], [38.3, 22.0], [38.25, 21.2], [37.9, 20.2], [37.2, 17.5], [37.05, 15.35]]);
  R("roads", "Athens – Delphi road", [[37.97, 23.73], [38.08, 23.45], [38.32, 23.32], [38.44, 22.88], [38.48, 22.5]]);
  add("pawn", { id: "w1", name: "The party", pos: [39.1, 21.9] });
  add("fog", { id: "f1", reveal: true, pts: [[30, -7], [38, -10], [44, -9], [46, 3], [46.5, 14], [45.5, 30], [44, 42], [40, 48], [33, 49], [29, 49], [22, 40], [21, 30], [29, 10], [30, -7]] });
  return rows;
}

async function mapApi(req, env, url, path) {
  if (path === "/api/map/login" && req.method === "POST") return mapLogin(req, env);
  const me = await authz(req, env);
  if (!me) return json({ error: "Please log in again.", login: true }, 401);
  if (path === "/api/map/sync" && req.method === "GET") {
    const list = await roster(env), meta = await mapMeta(env);
    let as = url.searchParams.get("as") || "";
    if (as) { if (!me.gm) return json({ error: "Forbidden" }, 403); if (!list.some((p) => p.id === as)) return json({ error: "No such player" }, 400); }
    const pv = hash32(JSON.stringify(list));
    if (url.searchParams.get("since") === String(meta.rev) && url.searchParams.get("pv") === pv && (url.searchParams.get("as") || "") === as) return json({ rev: meta.rev, pv, same: true });
    const rows = await mapRows(env, meta.rev);
    return json({ rev: meta.rev, pv, me: { id: me.id, gm: me.gm, u: me.u }, ...mapView(rows, list, meta.cfg, me, as) });
  }
  if (path === "/api/map/op" && req.method === "POST") return mapOps(req, env, me);
  if (path === "/api/map/seed" && req.method === "POST") { // GM only, and only while the map has never been saved
    if (!me.gm) return json({ error: "GM only" }, 403);
    const meta = await mapMeta(env), rows = await mapRows(env, meta.rev);
    if (rows.length || meta.rev > 0) return json({ ok: true, seeded: false });
    await must(await sb(env, "map_ent?on_conflict=id", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify(starterRows()) }), "map seed");
    const rev = await (await must(await sb(env, "rpc/map_bump", { method: "POST", body: "{}" }), "map revision")).json();
    rowsCache = { rev: -1, at: 0, rows: null };
    return json({ ok: true, seeded: true, rev: Number(rev) });
  }
  return json({ error: "Not found" }, 404);
}

async function api(req, env, url) {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_KEY) return json({ error: "Server not configured" }, 500);
  if (!sameOrigin(req)) return json({ error: "Forbidden" }, 403);
  const path = url.pathname;

  if (path === "/api/health" && req.method === "GET") {
    await must(await sb(env, "kv?select=key&limit=1"), "health");
    return json({ ok: true, gate: !!tableCode(env), time: new Date().toISOString() });
  }

  if (!gateOk(req, env)) return json({ error: "Table code required", gate: true }, 401);

  // one request for the whole poll: returns revisions, plus the data of what changed since `rev`
  if (path === "/api/snapshot" && req.method === "GET") {
    let seen = {};
    try { seen = JSON.parse(url.searchParams.get("rev") || "{}") || {}; } catch { /* ignore */ }
    const revs = await revisions(env);
    const changed = Object.keys(revs).filter((k) => seen[k] !== revs[k]);
    return json({ revs, data: await values(env, changed) });
  }

  if (path.startsWith("/api/map/")) return mapApi(req, env, url, path);

  if (path === "/api/backups" && req.method === "GET") {
    if (!env.BACKUP) return json({ enabled: false, list: [] });
    const l = await env.BACKUP.list({ prefix: "snap:", limit: 100 });
    const list = l.keys.map((k) => ({ id: k.name.slice(5), ...(k.metadata || {}) })).sort((a, b) => (a.id < b.id ? 1 : -1));
    return json({ enabled: true, keepDays: KEEP_DAYS, list });
  }
  if (path === "/api/backups" && req.method === "POST") {
    if (!env.BACKUP) return json({ error: "Backups are not set up" }, 501);
    return json({ ok: true, ...(await snapshotNow(env, true)) });
  }
  const bm = path.match(/^\/api\/backups\/([0-9TZ-]+)$/);
  if (bm && req.method === "GET" && SNAP_ID.test(bm[1])) {
    const text = env.BACKUP ? await env.BACKUP.get("snap:" + bm[1]) : null;
    if (text === null || text === undefined) return json({ error: "Not found" }, 404);
    return new Response(text, { headers: { "content-type": "application/json", "cache-control": "no-store", "content-disposition": 'attachment; filename="kleos-backup-' + bm[1] + '.json"' } });
  }

  const m = path.match(/^\/api\/store\/([a-z]+)$/);
  if (m && (KEYS.has(m[1]) || SOLO.has(m[1]))) {
    const key = m[1];
    if (req.method === "GET") {
      const v = await values(env, [key]);
      return json({ value: v[key] ?? null });
    }
    if (req.method === "PUT") {
      const text = await req.text();
      if (text.length > MAX_BODY) return json({ error: "Too large" }, 413);
      let body;
      try { body = JSON.parse(text); } catch { return json({ error: "Bad JSON" }, 400); }
      if (!body || typeof body !== "object") return json({ error: "Bad body" }, 400);
      const now = new Date().toISOString();
      if (key === "kch") {
        // per-character writes: two players saving at the same time never overwrite each other
        const changed = body.changed && typeof body.changed === "object" ? body.changed : {};
        const removed = Array.isArray(body.removed) ? body.removed : [];
        const ids = [...Object.keys(changed), ...removed];
        if (ids.some((i) => !ID.test(i)) || Object.values(changed).some((v) => !v || typeof v !== "object")) return json({ error: "Bad character" }, 400);
        const rows = Object.entries(changed).map(([id, value]) => ({ key: "kch/" + id, value, updated_at: now }));
        if (rows.length) await must(await upsert(env, rows), "save");
        if (removed.length)
          await must(await sb(env, "kv?key=in.(" + removed.map((i) => '"kch/' + i + '"').join(",") + ")", { method: "DELETE" }), "delete");
      } else {
        if (body.value === undefined || body.value === null) return json({ error: "Missing value" }, 400);
        // Version check: when the page says which revision it started from (`base`), a write that would silently erase a
        // newer one is refused with 409 and the current value, so the page can merge both versions and try again.
        // No `base` = plain write, exactly as before. The conditional UPDATE is a single atomic statement.
        if (typeof body.base === "string" && body.base) {
          const ts = body.base.split("#")[0];
          const res = await must(await sb(env, "kv?key=eq." + encodeURIComponent(key) + "&updated_at=eq." + encodeURIComponent(ts),
            { method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify({ value: body.value, updated_at: now }) }), "save");
          const done = await res.json();
          if (done.length) return json({ ok: true, rev: done[0].updated_at + "#1" });
          const cur = await must(await sb(env, "kv?select=value,updated_at&key=eq." + encodeURIComponent(key)), "read");
          const c = (await cur.json())[0];
          if (c) return json({ conflict: true, value: c.value, rev: c.updated_at + "#1" }, 409);
          // no such row (never written, or deleted): a plain write below
        }
        await must(await upsert(env, [{ key, value: body.value, updated_at: now }]), "save");
        return json({ ok: true, rev: now + "#1" });
      }
      return json({ ok: true });
    }
  }
  return json({ error: "Not found" }, 404);
}

// ---- keep-alive (cron) --------------------------------------------------------------------------
// Supabase pauses free projects with ~no database activity for 7 days. A real write + read every day prevents it.
export async function keepAlive(env) {
  const t = new Date().toISOString();
  await must(await upsert(env, [{ key: "_keepalive", value: { at: t }, updated_at: t }]), "keep-alive write");
  await must(await sb(env, "kv?select=key&limit=1"), "keep-alive read");
  return t;
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    try {
      if (url.pathname.startsWith("/api/")) {
        if (!(await underLimit(req, env)))
          return new Response(JSON.stringify({ error: "Too many requests" }), { status: 429, headers: { "content-type": "application/json", "cache-control": "no-store", "retry-after": "30" } });
        return await api(req, env, url);
      }
      if (url.pathname === "/") {
        const r = await env.ASSETS.fetch(new Request(new URL(PAGE, req.url), { headers: req.headers }));
        const h = new Headers(r.headers);
        h.set("cache-control", "no-cache");
        h.set("x-content-type-options", "nosniff");
        h.set("referrer-policy", "no-referrer");
        return new Response(r.body, { status: r.status, headers: h });
      }
      return env.ASSETS.fetch(req);
    } catch (e) {
      console.error(e && e.message);
      return json({ error: "Upstream error" }, 502);
    }
  },
  async scheduled(_event, env, ctx) {
    ctx.waitUntil((async () => {
      const errs = [];
      try { console.log("keep-alive ok", await keepAlive(env)); } catch (e) { errs.push(e); console.error("keep-alive failed:", e && e.message); }
      if (env.BACKUP) {
        try { console.log("backup ok", JSON.stringify(await snapshotNow(env, false))); } catch (e) { errs.push(e); console.error("backup failed:", e && e.message); }
      }
      if (errs.length) throw errs[0]; // the run is reported as failed, after both jobs were tried
    })());
  },
};
