-- uniDev Pro subscriptions through Polar (owner decision 2026-12-16). Additive: a new table and a helper.
-- Rows are written only by the Polar webhook (service role). A customer can read their own rows.
create table if not exists public.pro_subscriptions (
  id text primary key,                       -- Polar subscription id
  user_id uuid not null references auth.users(id) on delete cascade,
  plan text not null check (plan in ('monthly', 'yearly')),
  status text not null,
  amount_cents integer,
  currency text,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  ends_at timestamptz,
  polar_customer_id text,
  polar_modified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists pro_subscriptions_user_idx on public.pro_subscriptions (user_id);
alter table public.pro_subscriptions enable row level security;
drop policy if exists "read own pro subscriptions" on public.pro_subscriptions;
create policy "read own pro subscriptions" on public.pro_subscriptions
  for select to authenticated using ((select auth.uid()) = user_id);

-- True while the user has a paid Pro subscription (a cancelled one stays Pro until its period ends).
create or replace function public.is_pro(p_user uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.pro_subscriptions
    where user_id = p_user and status in ('active', 'trialing') and (ends_at is null or ends_at > now())
  );
$$;
revoke all on function public.is_pro(uuid) from public, anon;
grant execute on function public.is_pro(uuid) to authenticated, service_role;
