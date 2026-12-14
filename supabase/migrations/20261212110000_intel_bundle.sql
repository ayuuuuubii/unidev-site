-- uniDev's Skills, Knowledge Base and motion code for the connector. Kept here, not in the (public) site repository.
-- Row level security with no policies: only the server's secret key can read or write it.
create table if not exists public.intel_bundle (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.intel_bundle enable row level security;
revoke all on public.intel_bundle from anon, authenticated;
