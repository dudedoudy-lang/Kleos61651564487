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
    items = items.filter((i) => ok.has(i.layer) && (i.vis === "all" || (Array.isArray(i.vis) && i.vis.includes(eff)))).map(({ vis, gm, ...i }) => i);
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
    if (typeof d.gm === "string" && d.gm.trim()) o.gm = d.gm.slice(0, MAP_LIM.desc); // GM notes: stored here, never sent to players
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

// ---- Places from the vault, added once to a map that already exists (never overwrites what the GM entered) ----
// [layer, name, lat, lng, "all" or [] (GM only), description players can read, GM notes]. They live here, not in the page,
// so players never receive the GM notes or the hidden places.
const MAP_LORE = [["cities","Athens",37.97,23.73,"all","League member. Patron: Athena.\nLoud and mercantile, street debates and rival schools on the agora; as many sophists as sailors. Wounded intellectual pride.","Tension: wavers between cautious submission and secret resistance. Resists: too proud of its past.\nTheseus: king who unified Attica; local politics, contested legacy.\nColonus: Oedipus' death, sacred protecting tomb; quiet power against one precise threat."],["cities","Sparta",37.08,22.43,"all","Independent by force, never joined the League. Patron: Apollo.\nAustere, almost silent; few ornaments, few welcome strangers, visible discipline.","Looks down on Athens. The question of resisting does not arise.\nHelen: the abduction that started the war; local political consequences still felt."],["cities","Corinth",37.91,22.88,"all","Seat of the League of Corinth. Patron: Poseidon.\nLively, cosmopolitan, a little venal; two harbours that never sleep.","Joins easily: prestige and trade. Under reinforced direct control. 'Compromised' with Alexander.\nBellerophon: Peirene fountain, capture of Pegasus; taming a divine mount, a trial of patience."],["cities","Thebes",38.32,23.32,"all","League member. Patron: Dionysus.\nProud and somewhat bitter, haunted by lost greatness; the cult of Dionysus is everywhere.","Open at the start of the campaign, razed by Alexander along the way: fixed fall, FIRST SEAL to fall.\nResists: was the leading power of Greece. Under reinforced direct control.\nOedipus: curse of the Labdacids, self-fulfilling prophecy, secret birth.\nCadmus: founded the city where the cow collapsed, killed the spring's dragon. Field of the Spartoi: noble lines may claim descent (local political stake)."],["cities","Rhodes",36.44,28.22,"all","Independent by the sea. Patron: Helios.\nBright, turned to the sea, the Colossus over the harbour; a confident trading port.","Plays its neutrality as a commercial asset."],["cities","Argos",37.63,22.72,"all","League member. Patron: Hera.\nAncient, heavy with history, politically shrewd: watches and calculates.","Historic rival of Sparta, often plays both sides. Joins easily, as a way to weigh against Sparta.\nRival of Mycenae: city rivalry as local political pretext.\nPerseus: oracle, accidental death of Acrisius; self-fulfilling prophecy."],["cities","Megara",38,23.34,"all","League member. Patron: Demeter.\nModest, in the shadow of powerful neighbours, skilled at surviving between two giants.","Lock between Attica and the Peloponnese. Joins easily: too small to resist alone."],["cities","Elis",37.89,21.38,"all","League member, protected sacred neutrality. Patron: Zeus.\nPeaceful outside the Games, then flooded by crowds during the sacred truce.","Guardian of Olympia and the truce: violating its status would be too costly a sacrilege, even for Macedon.\nHeracles, Augean stables: engineering rather than brute force, an unpaid debt."],["cities","Phocis (region)",38.65,22.72,"all","League member, protected sacred neutrality. Patron: Apollo.\nHome of Delphi; lives to the rhythm of pilgrims and questions to the Oracle.","Coveted for its oracular influence. Untouchable status."],["cities","Thessaly (region)",39.64,22.42,"all","Under reinforced direct control. Patron: Poseidon Hippios.\nVast and rural, more hooves than markets; a landed nobility proud of its riders.","Archon status inherited from Philip II. Supplies Alexander's elite cavalry: constraint turned into complicit pride."],["cities","Aetolia (region)",38.65,21.62,"all","Independent through disinterest. Patron: Artemis.\nRough mountain land, scorned as backward and proudly indifferent to it.","Land of the Calydonian Hunt."],["cities","Achaea (region)",38.17,21.95,"all","Independent through disinterest. No single patron.\nA modest federation of small cities, cautious cooperation.","Still minor; seeks weight against its powerful neighbours."],["cities","Messenia (region)",37.18,21.93,"all","League member. Patron: Zeus of Ithome.\nHeavy with old grievance; wary of any outside authority.","Resists by reflex. Historic rival of Sparta; internal ethnic and servile tensions to exploit."],["cities","Pella",40.76,22.52,"all","Capital of Macedon, Alexander's court.\nRoyal splendour, court intrigue, ambassadors from the whole known world.","Possible slider: a regency intrigue if Alexander stays too long in the East."],["cities","Pydna",40.37,22.62,"all","Macedonian military port.\nDiscipline, busy shipyards.","Logistic base for the campaigns."],["cities","Amphipolis",40.82,23.84,"all","Strategic city on the road to Thrace.\nActive frontier, new money, visible ambition.","Controls the nearby gold mines, real Macedonian wealth."],["cities","Byzantion",41.01,28.98,"all","Independent, willing ally of the League.\nProud, cosmopolitan lock between Europe and Asia.","Withstood Philip II's siege. Trust slider: loyalty may erode if the fate of Thebes and Olynthus spreads."],["cities","Abdera",40.93,24.98,"all","Greek trading city of the coast.\nModest, minds local trade more than politics.","No notable recent event."],["cities","Olynthus",40.29,23.35,"all","Ruins. Razed by Philip II in 348 BC; once head of the Chalcidian League.","Population sold into slavery: the Thebes template already carried out. Hooks: mourning, revenge, rebuilding. Its scattered diaspora is a mobile quest hook."],["cities","Potidaea",40.19,23.33,"all","Corinthian colony.\nOld loyalty to the mother city, tinged by growing Macedonian oversight.","Direct link with Corinth. Without intervention, easy membership slides into silent resentment as Olynthus' fate spreads."],["cities","Stagira",40.59,23.79,"all","Destroyed, then rebuilt. Aristotle's home town.","Razed in 349 BC, rebuilt as a favour to Aristotle, Alexander's tutor: a living political debt. Its status depends on his standing."],["cities","Ephesus",37.94,27.34,"all","Freed from Persia by Alexander (334 BC).\nReligious fervour, regained prestige; the Temple of Artemis being rebuilt.","Said to have burned the night Alexander was born. The honeymoon may sour if the garrison stays too long."],["cities","Miletus",37.53,27.28,"all","Great intellectual and trading centre, cradle of philosophy.\nDebates and schools; tradition against new rationalism.","Could become a religious friction point: echo of the One God theme."],["cities","Halicarnassus",37.04,27.42,"all","Taken by Alexander (334 BC), ruled by Ada as an ally.\nPersian heritage still visible.","Loyalty fresh and fragile; a local succession crisis remains possible."],["cities","Smyrna",38.42,27.14,"all","Busy, less prestigious port.\nWell connected, discreet.","No notable recent event."],["cities","Knossos (Crete)",35.3,25.16,"all","Traditional political centre of Crete, seat of the legendary King Minos.","Rivalry with Gortyn may turn into open conflict if nothing calms or exploits it."],["cities","Gortyn (Crete)",35.06,24.95,"all","Rival of Knossos, known for its ancient law code carved in stone.","Administrative, legalistic; fights Knossos for control of the island."],["cities","Samos",37.75,26.98,"all","Great Ionian island, natural crossing between Greece and Anatolia.","Growing Macedonian influence."],["cities","Chios",38.37,26.14,"all","Great Ionian island, natural crossing between Greece and Anatolia.","Growing Macedonian influence."],["cities","Lesbos",39.1,26.55,"all","Great Ionian island, natural crossing between Greece and Anatolia.","Growing Macedonian influence."],["cities","Chalcis & Eretria (Euboea)",38.46,23.6,"all","Close to Attica, often overlooked.","Lives in the shadow of Athens despite being next door."],["cities","Ambracia",39.16,20.99,"all","Corinthian colony.\nOld loyalty to the mother city.","Tied to Corinth's fate: if the Groupuscule quest ends in total control of Corinth, Ambracia feels it directly."],["cities","Rome",41.89,12.49,"all","Republic: Senate and two consuls.\nDisciplined, pragmatic, austere and increasingly hungry for wealth. To the Greeks, 'very disciplined barbarians'.","Figures: expansionist senator vs cautious senator; a general fighting the cities of Great Greece. Economy: farming, war booty.\nOlympians see no threat: Jupiter IS Zeus. A Sponsor may refuse to help against Rome.\nMars is the one divergence: first sign of Olympian duplication (high-stakes hook).\nNative gods: Janus, Quirinus, Terminus, Lares and Penates, numina."],["cities","Tarentum",40.47,17.23,"all","Greek city of Great Greece.","Under Roman pressure (Thebes template, western version). Hook: discreetly asks for help."],["cities","Neapolis",40.85,14.27,"all","Greek city of Great Greece.","In the path of the Roman general's campaigns."],["cities","Croton",39.08,17.13,"all","Greek city of Great Greece.","In the path of the Roman general's campaigns."],["cities","Syracuse",37.07,15.29,"all","Leading city of Greek Sicily.","Hook: asks for help against Rome. Caught between Carthage and Rome: a three-power intrigue."],["cities","Carthage",36.85,10.32,"all","Oligarchic republic: council of elders and two Suffetes. Naval and trading power.\nMercantile, exotic, trading posts across the western Mediterranean.","Figures: merchant-aristocrat Suffete vs military faction (Sicily); naval commander. Fights with mercenaries.\nWorships Marduk and Tiamat under those names (Baal Hammon and Tanit are no separate beings).\nMelqart IS Heracles, sent to observe; now carries an Olympian's weight. His loyalty is open: high-stakes hook."],["cities","Tyre",33.27,35.2,"all","Phoenician city.","Home of Melqart, Carthage's tutelary god."],["cities","Babylon",32.54,44.42,"all","Persian satrapy, almost a second centre of the Empire.\nAncient and lettered: clay libraries, astronomer-priests, sophisticated bureaucracy.","Figures: Babylonian satrap vs high priest of Marduk; garrison commander.\nHook: a priest guarding the Enuma Elish tablets may lead the PCs to Dilmun, unaware he is investigating the murder of a consenting foundress."],["cities","Persia (Achaemenid Empire)",31.6,50.5,"all","The Great King rules through satraps. The richest power of the known world: royal roads, tribute of dozens of peoples.\nOpulent and ceremonious.","The only real front of the Olympian war since the Titanomachy. Zoroastrian religion = the Titans, unbroken since Airyanem Vaejah.\nOlympian cults alone are discouraged or repressed.\nFigures: distant Great King, local satrap, a commander championed by a Yazata.\nHooks: frontier satrap negotiating to keep power; high priest who knows where Pount and Dilmun are."],["cities","Alexandria",31.2,29.92,"all","Cosmopolitan hub, natural contact with the Greek world.","Contact zone of the Egyptian pantheon."],["cities","Memphis",29.85,31.25,"all","Egypt, a Persian satrapy with a strong local identity. The Nile floods bring predictable wealth.\nUnimaginably old.","Figures: satrap with ambitions of independence vs noble-priest seeking a native pharaoh; garrison commander.\nHook: the priest seeks outside allies, the satrap wants to muzzle him.\nAtum arranged his own dissolution to give rise to Ra; the pantheon does not know. Pount holds the story.\nAgenda: preserve Maat, never conquer."],["cities","Thebes of Egypt",25.72,32.65,"all","Great city of Upper Egypt.","Heartland of the Egyptian pantheon."],["poi","Delphi — the Oracle",38.48,22.5,"all","The Oracle of Apollo, navel of the world.","Classic quest start, ambiguous prophecy.\nCadmus: the oracle turns him from his search toward his true destiny."],["poi","Mount Olympus",40.09,22.36,"all","Home of the gods, summit veiled in cloud.","Rarely visited in person: a horizon more than a destination."],["poi","Olympia",37.64,21.63,"all","Sanctuary of Zeus and the sacred games.","Sacred truce, political meetings between cities."],["poi","Dodona",39.55,20.79,[],"Oldest oracle of Zeus, the talking oaks.","Alternative to Delphi, more obscure answers. Held by the Molossians (Olympias' homeland); protected status."],["poi","Eleusis",38.04,23.54,[],"Mysteries of Demeter and Persephone.","Initiation; a secret never told to outsiders."],["poi","Delos",37.4,25.27,[],"Sacred, neutral island: birthplace of Apollo and Artemis, common treasury of the Greek cities.","Kept out of political conflict; status fixed on purpose."],["poi","Cape Taenarum",36.4,22.48,[],"Said to be a way down to the Underworld.","Classic entry for a descent. Orpheus (probable) and Heracles/Cerberus.\nBeyond: Acheron (no passage without a coin), Styx (inviolable oath), Asphodel (ordinary dead), Tartarus (a Titan escape as campaign threat), Elysium (never won by force)."],["heroes","Nemea",37.81,22.71,[],"Sanctuary of Zeus, den of the lion with the unbreakable hide.","1st Labour. Fragment of raw strength / invulnerability."],["heroes","Troy",39.96,26.24,[],"Ruined city of the great war, haunted by its past.","Fragments of Odysseus and the Iliad; remains to excavate."],["heroes","Iolcos",39.37,22.93,[],"Port the Argonauts sailed from.","Start of a large sea expedition."],["heroes","Mycenae",37.73,22.76,[],"City of Agamemnon.","Curse of the Atreids: inherited, chain of revenge."],["heroes","Ithaca",38.37,20.72,[],"Kingdom of Odysseus.","Impossible return, suitors, loyalty tested."],["heroes","Lerna",37.55,22.72,[],"Marsh of the many-headed Hydra.","2nd Labour. Poison, cautery, true vs false solution."],["heroes","Ceryneia",38.14,22.14,[],"Haunt of the bronze-hoofed hind.","An endless hunt rather than a fight."],["heroes","Mount Erymanthos",37.97,21.82,[],"Where the great boar was cornered in the snow.","Terrain trap rather than strength."],["heroes","Stymphalos",37.86,22.46,[],"Cursed lake of the bronze-feathered birds.","Rattles, archery, or poisoning the water."],["heroes","Mares of Diomedes (Thrace)",41.05,25.55,[],"Land of the man-eating mares.","Patient taming rather than a spectacular kill."],["heroes","Troezen",37.5,23.36,[],"Birthplace of Theseus: sword and sandals under the rock.","Hidden origin, trial of legitimacy. The road to Athens: Periphetes, Sciron, Procrustes, Cercyon, each with a signature trap."],["heroes","Marathon",38.15,23.96,[],"Where Theseus caught the Bull.","Same beast as the Cretan Bull, a second life."],["heroes","Naxos",37.08,25.45,[],"Where Ariadne was abandoned.","Betrayal, a moral debt never paid."],["heroes","Seriphos",37.15,24.49,[],"Island of Perseus' youth, under Polydectes.","Blackmail, a forced quest to save a loved one."],["heroes","Andromeda's Rock",15.3,40,[],"Where the sea monster came for the princess.","A sacrifice barely averted."],["heroes","Colchis",42.15,41.85,[],"Land of Medea and the Golden Fleece.","Magic, sorcery, debt to a foreign power. Almost unreachable."],["heroes","Symplegades",41.3,29.2,[],"The clashing rocks.","One attempt only, all or nothing."],["heroes","Lemnos",39.92,25.23,[],"An island of women only.","Ambiguous stopover, seduction or trap."],["heroes","Lycia",36.36,29.32,[],"Court of King Iobates.","Suicide mission dressed as an honour."],["heroes","Chimera's lair",36.43,30.47,[],"A composite, fire-breathing creature.","Aerial fight; cunning over force."],["heroes","Sphinx's road",38.37,23.02,[],"A deadly riddle on the road to Delphi.","Riddle with life or death at stake."],["heroes","Calydon",38.37,21.53,[],"City punished by Artemis with a monstrous boar.","Punishment far beyond the offence. Great hunt: a gathering of heroes (Theseus, Jason, Dioscuri, Atalanta).\nMeleager dies when the log tied to his life burns: reusable curse/protection."],["heroes","Orpheus' Thrace",41.6,24.9,[],"Homeland of Orpheus.","Musical sanctuary and cult. Where the Maenads tore him apart, his head still sang down a river: a macabre oracle."],["heroes","Erytheia",36.35,-6.45,[],"Island of three-bodied Geryon at the western edge.","Perhaps only one of the three bodies is real. Almost unreachable."],["heroes","Garden of the Hesperides",35.2,-6.1,[],"Golden apples guarded by a dragon, at the end of the world.","Needs a divine go-between, never reached alone."],["monsters","Labyrinth of the Minotaur",35.22,25.38,[],"An inescapable maze, a creature half man, half bull.","High-risk exploration, Ariadne's thread. Also Heracles' Cretan Bull."],["monsters","Gorgons",29.5,-3.5,[],"A gaze that turns to stone, at the edge of the world.","Ultimate trophy quest (Perseus). Almost unreachable."],["monsters","Charybdis & Scylla",38.25,15.64,[],"A deadly strait between two perils.","Classic tactical dilemma at sea."],["monsters","Isle of the Sirens",40.57,14.43,[],"Irresistible song, certain shipwreck.","Mind control, test of the group's will."],["monsters","Cyclopes",37.45,15.2,[],"One-eyed giant shepherds.","Cunning against strength, the cave trap."],["monsters","Typhon under Etna",37.75,14.99,[],"The most terrible of monsters, buried under the volcano.","Eruptions show him stirring: latent threat."],["monsters","Pallene — Gigantomachy",39.98,23.55,[],"Battlefield of the Giants and the gods.","Relics of divine war, haunted ground."],["monsters","Prometheus (Caucasus)",43,43.5,[],"The chained Titan, his liver devoured each day.","He can be freed; debt to the benefactor. Almost unreachable."],["monsters","Atlas",31.3,-7.6,[],"He holds up the vault of heaven.","Take the burden for a while: a risky bargain."],["peoples","Amazons — Themiscyra",41.2,36.95,[],"Warrior women, a society without men.","Diplomacy or war with a radically different society. 9th Labour (Hippolyta's belt)."],["peoples","Arimaspians & griffins",56,92,[],"One-eyed warriors who steal gold from the griffins.","Exotic territorial war, cursed gold; griffins to tame or defy."],["peoples","Ethiopians of legend",13.5,36.5,[],"Favourite people of the gods, divine feasts.","Blessed land, restricted access."],["peoples","Pygmies",5.5,31,[],"A small people at eternal war with the cranes.","Small-scale conflict, comic or tragic."]];
const LORE_LAYERS = [["peoples", "Legendary peoples", "🏹", "#2f5d50"], ["heroes", "Heroes' places", "🏺", "#9a4a1f"]];
const LORE_SAMPLE = ["Nemean Lion", "Sphinx of the Hills", "Sirens"];
function loreChanges(rows) {
  const now = new Date().toISOString(), puts = [], dels = [];
  const mk = (kind, d) => ({ id: kind + ":" + d.id, kind, owner: null, data: d, updated_at: now });
  const layers = new Set(rows.filter((r) => r.kind === "layer").map((r) => r.data.id));
  for (const [id, name, icon, color] of LORE_LAYERS) if (!layers.has(id)) { puts.push(mk("layer", { id, name, icon, color, pub: true, kind: "places", legend: [] })); layers.add(id); }
  const items = rows.filter((r) => r.kind === "item");
  // the three invented sample monsters give way to the real ones, only if nobody touched them
  for (const r of items) if (r.data.layer === "monsters" && !r.data.desc && LORE_SAMPLE.includes(r.data.name)) dels.push(r.id);
  const gone = new Set(dels), live = items.filter((r) => !gone.has(r.id)), ids = new Set(live.map((r) => r.data.id));
  MAP_LORE.forEach(([layer, name, lat, lng, vis, desc, gm], i) => {
    if (!layers.has(layer)) return;
    const old = live.find((r) => r.data.layer === layer && r.data.name === name);
    if (old) { // only fills what is empty
      if (old.data.desc && old.data.gm) return;
      puts.push(mk("item", { ...old.data, desc: old.data.desc || desc, gm: old.data.gm || gm }));
      return;
    }
    let id = "lore" + (i + 1); while (ids.has(id)) id += "x";
    ids.add(id);
    puts.push(mk("item", { id, layer, type: "point", name, desc, gm, pts: [[lat, lng]], vis: vis === "all" ? "all" : [] }));
  });
  return { puts, dels };
}
async function loreApply(env, meta, rows) {
  const { puts, dels } = loreChanges(rows);
  if (puts.length) await must(await sb(env, "map_ent?on_conflict=id", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify(puts) }), "map lore");
  if (dels.length) await must(await sb(env, "map_ent?id=in.(" + dels.map((k) => '"' + k + '"').join(",") + ")", { method: "DELETE" }), "map lore delete");
  await must(await sb(env, "map_meta?id=eq.1", { method: "PATCH", body: JSON.stringify({ cfg: { ...meta.cfg, lore: 1 }, updated_at: new Date().toISOString() }) }), "map settings");
  const rev = await (await must(await sb(env, "rpc/map_bump", { method: "POST", body: "{}" }), "map revision")).json();
  rowsCache = { rev: -1, at: 0, rows: null };
  return { added: puts.length, removed: dels.length, rev: Number(rev) };
}

export { starterRows, loreChanges, MAP_LORE }; // used by the tests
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
    return json({ rev: meta.rev, pv, me: { id: me.id, gm: me.gm, u: me.u }, ...(me.gm ? { lore: meta.cfg.lore ? 1 : 0 } : {}), ...mapView(rows, list, meta.cfg, me, as) });
  }
  if (path === "/api/map/op" && req.method === "POST") return mapOps(req, env, me);
  if (path === "/api/map/seed" && req.method === "POST") { // GM only, and only while the map has never been saved
    if (!me.gm) return json({ error: "GM only" }, 403);
    const meta = await mapMeta(env), rows = await mapRows(env, meta.rev);
    if (rows.length || meta.rev > 0) return json({ ok: true, seeded: false });
    await must(await sb(env, "map_ent?on_conflict=id", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify(starterRows()) }), "map seed");
    const rev = await (await must(await sb(env, "rpc/map_bump", { method: "POST", body: "{}" }), "map revision")).json();
    rowsCache = { rev: -1, at: 0, rows: null };
    const lore = await loreApply(env, await mapMeta(env), starterRows());
    return json({ ok: true, seeded: true, rev: lore.rev, lore });
  }
  if (path === "/api/map/lore" && req.method === "POST") { // GM only, once: the places from the vault on a map that already exists
    if (!me.gm) return json({ error: "GM only" }, 403);
    const meta = await mapMeta(env);
    if (meta.cfg.lore) return json({ ok: true, applied: false });
    const rows = await mapRows(env, meta.rev);
    if (!rows.length) return json({ ok: true, applied: false, empty: true }); // a never-saved map is seeded first
    return json({ ok: true, applied: true, ...(await loreApply(env, meta, rows)) });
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
