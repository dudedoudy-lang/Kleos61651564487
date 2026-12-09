-- Kleos : database schema for Supabase.
-- Paste this whole file in Supabase > SQL Editor > New query > Run (once).
--
-- One small key/value table. The site stores its 5 data sets here:
--   kch/<id>  one row per character          klog  activity log
--   kbal      the Balance                    kacc  accounts
--   kcfg      table settings (spend lock, GM perks)
--   _keepalive  a row rewritten every day by the Worker so the free project is never paused
--
-- Access: only the Cloudflare Worker reads and writes, with the secret (service role) key.
-- Row Level Security is ON and there is NO policy, so the public (anon) key can do nothing.

create table if not exists public.kv (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now()
);

-- fast prefix search ("kch/%")
create index if not exists kv_key_prefix on public.kv (key text_pattern_ops);

alter table public.kv enable row level security;
revoke all on public.kv from anon, authenticated;
