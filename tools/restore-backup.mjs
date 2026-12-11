// Restore a backup file (from "Export backup" or "Automatic copies" on the GM Accounts tab) into Supabase.
// Normally you use "Import a backup…" on that page; this is the fallback when the site itself cannot be opened.
//
//   SUPABASE_URL=https://xxxx.supabase.co SUPABASE_SERVICE_KEY=... node tools/restore-backup.mjs kleos-backup-2026-12-11.json [--apply] [--prune]
//
// Without --apply nothing is written: it only lists what would be restored.
// --apply  writes every row of the backup (the rows get a fresh updated_at so every open page reloads them).
// --prune  also deletes rows that are not in the backup (characters created after it), except keys starting with "_".
// The secret key stays in your environment: never put it in the repo or in a page.
import fs from "node:fs";
import { pathToFileURL } from "node:url";

export async function run(argv, env = process.env, log = console.log) {
  const file = argv.find((a) => !a.startsWith("--"));
  const apply = argv.includes("--apply"), prune = argv.includes("--prune");
  if (!file) throw new Error("usage: restore-backup.mjs <backup.json> [--apply] [--prune]");
  let snap = JSON.parse(fs.readFileSync(file, "utf8"));
  if (snap && snap.app === "kleos" && snap.data && typeof snap.data === "object") { // file made by "Export backup" / "Automatic copies" on the GM page
    const rows = [];
    for (const [k, v] of Object.entries(snap.data)) {
      if (k === "kch") for (const [id, c] of Object.entries(v || {})) rows.push({ key: "kch/" + id, value: c });
      else if (v !== null && v !== undefined) rows.push({ key: k, value: v });
    }
    snap = { id: "page-export", at: snap.exported, rows };
  }
  if (!snap || !Array.isArray(snap.rows)) throw new Error("not a Kleos backup file");
  const rows = snap.rows.filter((r) => r && typeof r.key === "string" && !r.key.startsWith("_") && r.value !== undefined && r.value !== null);
  log(`backup ${snap.id || "?"} taken ${snap.at || "?"}: ${rows.length} rows`);
  for (const r of rows) log("  " + r.key + " (" + JSON.stringify(r.value).length + " bytes)");
  if (!apply) { log("dry run: nothing written (add --apply)"); return { applied: false, rows: rows.length }; }
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_KEY) throw new Error("set SUPABASE_URL and SUPABASE_SERVICE_KEY");
  const key = env.SUPABASE_SERVICE_KEY;
  const headers = { apikey: key, "content-type": "application/json" };
  if (key.startsWith("eyJ")) headers.authorization = "Bearer " + key;
  const base = env.SUPABASE_URL.replace(/\/+$/, "") + "/rest/v1/";
  const now = new Date().toISOString();
  const up = await fetch(base + "kv?on_conflict=key", { method: "POST", headers: { ...headers, Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify(rows.map((r) => ({ key: r.key, value: r.value, updated_at: now }))) });
  if (!up.ok) throw new Error("restore failed: HTTP " + up.status + " " + (await up.text()).slice(0, 200));
  log("restored " + rows.length + " rows");
  let removed = 0;
  if (prune) {
    const cur = await fetch(base + "kv?select=key", { headers });
    if (!cur.ok) throw new Error("prune: could not list rows");
    const keep = new Set(rows.map((r) => r.key));
    const extra = (await cur.json()).map((r) => r.key).filter((k) => !k.startsWith("_") && !keep.has(k));
    for (const k of extra) {
      const d = await fetch(base + "kv?key=eq." + encodeURIComponent(k), { method: "DELETE", headers });
      if (!d.ok) throw new Error("prune failed for " + k);
      removed++;
    }
    log("pruned " + removed + " rows not in the backup");
  }
  return { applied: true, rows: rows.length, removed };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  run(process.argv.slice(2)).catch((e) => { console.error(e.message); process.exit(1); });
}
