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
