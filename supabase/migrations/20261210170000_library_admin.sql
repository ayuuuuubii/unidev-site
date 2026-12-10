-- Admin side of the library: status of every source, recent sync runs, storage, and admin-added registries.
-- Called by server code only after the admin check (requireAdmin); never reachable from the browser.
create or replace function public.library_admin_overview() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'sources', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', s.id, 'name', s.name, 'kind', s.kind, 'url', s.url, 'license', s.license, 'enabled', s.enabled,
        'custom', coalesce((s.config->>'custom')::boolean, false), 'last_version', s.last_version,
        'last_synced_at', s.last_synced_at, 'last_status', s.last_status,
        'live', (select count(*) from library.resources r where r.source_id = s.id and r.removed_at is null),
        'removed', (select count(*) from library.resources r where r.source_id = s.id and r.removed_at is not null),
        'last_run', (select to_jsonb(x) - 'source_id' from library.sync_runs x where x.source_id = s.id order by x.started_at desc limit 1)
      ) order by s.name), '[]') from library.sources s),
    'runs', (select coalesce(jsonb_agg(to_jsonb(x) order by x.started_at desc), '[]') from (
      select * from library.sync_runs order by started_at desc limit 40) x),
    'storage', jsonb_build_object(
      'database_bytes', pg_database_size(current_database()),
      'library_bytes', (select coalesce(sum(pg_total_relation_size(c.oid)), 0) from pg_class c join pg_namespace n on n.oid = c.relnamespace
        where n.nspname = 'library' and c.relkind in ('r', 'm'))),
    'totals', jsonb_build_object(
      'resources', (select count(*) from library.resources where removed_at is null),
      'files', (select count(*) from library.resource_files),
      'icons', (select count(*) from library.icons), 'fonts', (select count(*) from library.fonts),
      'colors', (select count(*) from library.colors), 'favorites', (select count(*) from library.favorites),
      'collections', (select count(*) from library.collections)));
$$;

create or replace function public.library_source_set_enabled(p_id text, p_enabled boolean) returns boolean
language sql security definer set search_path = '' as $$
  with u as (update library.sources set enabled = p_enabled where id = p_id returning 1) select exists (select 1 from u);
$$;

create or replace function public.library_custom_sources() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name, 'url', url, 'license', license, 'config', config)), '[]')
  from library.sources where coalesce((config->>'custom')::boolean, false) and enabled;
$$;

-- Adds a registry an admin entered. The URL was already checked by the server's SSRF guard.
create or replace function public.library_source_add_custom(p jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare v_id text := 'custom-' || left(regexp_replace(lower(coalesce(p->>'slug', '')), '[^a-z0-9]+', '-', 'g'), 40);
begin
  if v_id = 'custom-' or v_id = 'custom--' then raise exception 'A short name is required'; end if;
  if exists (select 1 from library.sources where id = v_id) then raise exception 'A source with this name already exists'; end if;
  if coalesce(p->>'license', '') = '' then raise exception 'Choose the license of this registry'; end if;
  insert into library.sources (id, name, kind, url, license, attribution, config)
  values (v_id, left(p->>'name', 80), 'registry', p->>'url', p->>'license',
          left(coalesce(nullif(p->>'attribution', ''), (p->>'name') || '. ' || (p->>'license') || ' License.'), 300),
          jsonb_build_object('custom', true, 'index', p->>'index', 'framework', coalesce(p->>'framework', 'react'), 'author', left(coalesce(p->>'author', ''), 80)));
  return v_id;
end $$;

do $$ declare f text; begin
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname like 'library\_%' loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end $$;
