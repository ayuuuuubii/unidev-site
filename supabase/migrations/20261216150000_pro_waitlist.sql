-- uniDev Pro waitlist (owner decision 2026-12-16: validate the subscription before building more).
-- Additive: a new private table. Written by the server only (service role); no browser policies on purpose.
create table if not exists public.pro_waitlist (
  id bigint generated always as identity primary key,
  email text not null unique check (char_length(email) <= 200),
  website text check (website is null or char_length(website) <= 300),
  interest text not null default 'pro' check (interest in ('pro', 'web_to_app', 'both')),
  plan text check (plan is null or plan in ('monthly', 'yearly')),
  source text check (source is null or char_length(source) <= 80),
  created_at timestamptz not null default now()
);
alter table public.pro_waitlist enable row level security;
comment on table public.pro_waitlist is 'uniDev Pro waitlist. Private: server (service role) only. No browser policies on purpose.';
