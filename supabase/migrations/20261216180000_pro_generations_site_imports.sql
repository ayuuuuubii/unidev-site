-- uniDev Pro generations and website -> app imports (owner decisions 2026-12-16).
-- 1. studio_generations.kind: 'free' (the 2 free ones, as before), 'pro' (a Pro member) or 'site' (website -> app).
--    Existing rows become 'free', so the free limit is unchanged. Only 'free' rows count towards it; 'pro' and
--    'site' rows need an active Pro subscription or an admin (to test).
-- 2. site_imports: one row per website read with Firecrawl (paid by uniDev), for the monthly limit per plan.
alter table public.studio_generations add column if not exists kind text not null default 'free'
  check (kind in ('free', 'pro', 'site'));

create or replace function public.studio_generations_limit()
returns trigger language plpgsql set search_path to '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('studio_generations:' || new.user_id::text, 0));
  if new.kind = 'free' then
    if (select count(*) from public.studio_generations g where g.user_id = new.user_id and g.kind = 'free') >= 2 then
      raise exception 'studio_free_limit' using errcode = 'P0001';
    end if;
  elsif not (public.is_pro(new.user_id) or exists (select 1 from public.admins a where a.user_id = new.user_id)) then
    raise exception 'studio_pro_only' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create table if not exists public.site_imports (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  url text not null check (char_length(url) <= 300),
  ok boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists site_imports_user_month_idx on public.site_imports (user_id, created_at desc);
alter table public.site_imports enable row level security;
comment on table public.site_imports is 'Websites read for website -> app (Firecrawl, paid by uniDev). Server only.';
