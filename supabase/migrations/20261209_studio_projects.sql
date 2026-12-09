-- uniDev Studio: customers' app projects, their versions and the generation count (generation-plan.md, step A).
-- Browsers can read their own rows, rename and delete their own projects. Creating projects, saving versions and
-- counting generations is done by the server (service role), so the free-generation count and size limits hold.

create table public.studio_projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null default 'Untitled app' check (char_length(title) between 1 and 120),
  idea text not null check (char_length(idea) between 1 and 4000),
  reference_app text check (reference_app in ('bank', 'food', 'flight', 'kora', 'stride', 'vela')),
  platform text not null default 'both' check (platform in ('ios', 'android', 'both')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index studio_projects_user_updated on public.studio_projects (user_id, updated_at desc);
comment on table public.studio_projects is 'Studio apps. Created by the server; owners read, rename and delete.';

create table public.studio_versions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.studio_projects (id) on delete cascade,
  n integer not null check (n > 0),
  doc jsonb not null check (pg_column_size(doc) <= 2097152),
  author text not null default 'ai' check (author in ('ai', 'customer')),
  note text check (char_length(note) <= 500),
  created_at timestamptz not null default now(),
  unique (project_id, n)
);
comment on table public.studio_versions is 'One JSON document per project version (max 2 MB, last 50 kept). Written by the server only.';

create table public.studio_generations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  project_id uuid references public.studio_projects (id) on delete set null,
  version_id uuid references public.studio_versions (id) on delete set null,
  provider text not null check (provider in ('anthropic', 'openai', 'connector')),
  model text check (char_length(model) <= 100),
  screens integer not null default 0 check (screens >= 0),
  created_at timestamptz not null default now()
);
create index studio_generations_user on public.studio_generations (user_id, created_at desc);
create index studio_generations_project on public.studio_generations (project_id);
create index studio_generations_version on public.studio_generations (version_id);
comment on table public.studio_generations is 'One row per finished, saved generation; counts the free generations. Written by the server only.';

-- Keep the last 50 versions of each project, and touch the project's updated_at.
create function public.studio_after_version() returns trigger
language plpgsql set search_path = '' as $$
begin
  delete from public.studio_versions where project_id = new.project_id and n <= new.n - 50;
  update public.studio_projects set updated_at = now() where id = new.project_id;
  return new;
end $$;
create trigger studio_versions_after_insert after insert on public.studio_versions
  for each row execute function public.studio_after_version();

alter table public.studio_projects enable row level security;
alter table public.studio_versions enable row level security;
alter table public.studio_generations enable row level security;

create policy "read own projects" on public.studio_projects for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "rename own projects" on public.studio_projects for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "delete own projects" on public.studio_projects for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "read own versions" on public.studio_versions for select to authenticated
  using (exists (select 1 from public.studio_projects p where p.id = project_id and p.user_id = (select auth.uid())));

create policy "read own generations" on public.studio_generations for select to authenticated
  using ((select auth.uid()) = user_id);

-- Owners may only change the title through the API; the other columns stay as the server wrote them.
revoke update on public.studio_projects from authenticated, anon;
grant update (title) on public.studio_projects to authenticated;
revoke all on public.studio_versions, public.studio_generations from anon;
revoke insert, update, delete on public.studio_versions, public.studio_generations from authenticated;
revoke insert on public.studio_projects from authenticated, anon;
revoke execute on function public.studio_after_version() from public, anon, authenticated;
