-- Write side of the library: called only by the importers on the server (service role).
-- Every upsert is idempotent and only rewrites a row when its source hash changed.

create or replace function public.library_upsert_source(p jsonb) returns void
language sql security definer set search_path = '' as $$
  insert into library.sources (id, name, kind, url, repo, license, license_url, attribution, config)
  values (p->>'id', p->>'name', p->>'kind', p->>'url', p->>'repo', p->>'license', p->>'license_url', p->>'attribution', coalesce(p->'config', '{}'))
  on conflict (id) do update set name = excluded.name, kind = excluded.kind, url = excluded.url, repo = excluded.repo,
    license = excluded.license, license_url = excluded.license_url, attribution = excluded.attribution, config = excluded.config;
$$;

create or replace function public.library_source_state(p_source text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('enabled', s.enabled, 'last_version', s.last_version, 'last_synced_at', s.last_synced_at)
  from library.sources s where s.id = p_source;
$$;

create or replace function public.library_sync_start(p_source text, p_version text) returns bigint
language sql security definer set search_path = '' as $$
  insert into library.sync_runs (source_id, version) values (p_source, p_version) returning id;
$$;

create or replace function public.library_sync_finish(p_run bigint, p_status text, p_counts jsonb, p_error text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_source text; v_version text;
begin
  update library.sync_runs set finished_at = now(), status = p_status,
    inserted = coalesce((p_counts->>'inserted')::int, 0), updated = coalesce((p_counts->>'updated')::int, 0),
    unchanged = coalesce((p_counts->>'unchanged')::int, 0), removed = coalesce((p_counts->>'removed')::int, 0),
    failed = coalesce((p_counts->>'failed')::int, 0), error = left(p_error, 2000)
  where id = p_run returning source_id, version into v_source, v_version;
  update library.sources set last_status = p_status, last_synced_at = now(),
    last_version = case when p_status = 'ok' then v_version else last_version end
  where id = v_source;
end $$;

-- {external_id: source_hash} of a source's live rows, so importers skip unchanged items before fetching them.
create or replace function public.library_source_hashes(p_source text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(external_id, source_hash), '{}') from library.resources
  where source_id = p_source and removed_at is null;
$$;

create or replace function public.library_upsert_resources(p_source text, p_rows jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_ids bigint[]; v_ext text[]; v_ins int; v_upd int; v_total int := jsonb_array_length(p_rows);
begin
  with src as (
    select * from jsonb_to_recordset(p_rows) as r(external_id text, slug text, title text, description text, category text,
      subcategory text, tags text[], framework text, language text, resource_type text, preview_image text, preview_url text,
      website_url text, github_url text, documentation_url text, install_command text, author text, author_url text,
      license text, attribution text, pricing text, github_stars int, downloads int, renderable boolean, meta jsonb, source_hash text)
  ), up as (
    insert into library.resources as t (source_id, external_id, slug, title, description, category, subcategory, tags, framework,
      language, resource_type, preview_image, preview_url, website_url, github_url, documentation_url, install_command, author,
      author_url, license, attribution, pricing, github_stars, downloads, renderable, meta, source_hash)
    select p_source, external_id, slug, title, description, category, subcategory, coalesce(tags, '{}'), framework, language,
      resource_type, preview_image, preview_url, website_url, github_url, documentation_url, install_command, author, author_url,
      license, attribution, coalesce(pricing, 'free'), github_stars, downloads, coalesce(renderable, false), coalesce(meta, '{}'), source_hash
    from src
    on conflict (source_id, external_id) do update set title = excluded.title, description = excluded.description,
      category = excluded.category, subcategory = excluded.subcategory, tags = excluded.tags, framework = excluded.framework,
      language = excluded.language, resource_type = excluded.resource_type, preview_image = excluded.preview_image,
      preview_url = excluded.preview_url, website_url = excluded.website_url, github_url = excluded.github_url,
      documentation_url = excluded.documentation_url, install_command = excluded.install_command, author = excluded.author,
      author_url = excluded.author_url, license = excluded.license, attribution = excluded.attribution, pricing = excluded.pricing,
      github_stars = excluded.github_stars, downloads = excluded.downloads, renderable = excluded.renderable, meta = excluded.meta,
      source_hash = excluded.source_hash, updated_at = now(), last_synced_at = now(), removed_at = null
    where t.source_hash is distinct from excluded.source_hash or t.removed_at is not null
    returning t.id, t.external_id, (xmax = 0) as inserted
  )
  select coalesce(array_agg(id), '{}'), coalesce(array_agg(external_id), '{}'),
    count(*) filter (where inserted), count(*) filter (where not inserted)
  into v_ids, v_ext, v_ins, v_upd from up;

  delete from library.resource_files where resource_id = any (v_ids);
  insert into library.resource_files (resource_id, path, kind, content)
  select u.id, fl.path, fl.kind, fl.content
  from unnest(v_ids, v_ext) as u(id, ext)
  join jsonb_to_recordset(p_rows) as s(external_id text, files jsonb) on s.external_id = u.ext
  cross join lateral jsonb_to_recordset(coalesce(s.files, '[]'::jsonb)) as fl(path text, kind text, content text)
  where fl.content is not null;

  return jsonb_build_object('inserted', v_ins, 'updated', v_upd, 'unchanged', v_total - v_ins - v_upd);
end $$;

-- Marks rows the source no longer has (kept, hidden from the site) and returns how many.
create or replace function public.library_mark_removed(p_source text, p_seen text[]) returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  update library.resources set removed_at = now()
  where source_id = p_source and removed_at is null and not (external_id = any (p_seen));
  get diagnostics n = row_count;
  return n;
end $$;

create or replace function public.library_upsert_icon_sets(p_rows jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_ins int; v_upd int;
begin
  with up as (
    insert into library.icon_sets as t (prefix, name, total, author, author_url, license, license_spdx, license_url, category, tags,
      samples, height, palette, source_hash)
    select prefix, name, coalesce(total, 0), author, author_url, license, license_spdx, license_url, category, coalesce(tags, '{}'),
      coalesce(samples, '{}'), height, coalesce(palette, false), source_hash
    from jsonb_to_recordset(p_rows) as r(prefix text, name text, total int, author text, author_url text, license text,
      license_spdx text, license_url text, category text, tags text[], samples text[], height int, palette boolean, source_hash text)
    on conflict (prefix) do update set name = excluded.name, total = excluded.total, author = excluded.author,
      author_url = excluded.author_url, license = excluded.license, license_spdx = excluded.license_spdx,
      license_url = excluded.license_url, category = excluded.category, tags = excluded.tags, samples = excluded.samples,
      height = excluded.height, palette = excluded.palette, source_hash = excluded.source_hash, last_synced_at = now()
    where t.source_hash is distinct from excluded.source_hash
    returning (xmax = 0) as inserted
  )
  select count(*) filter (where inserted), count(*) filter (where not inserted) into v_ins, v_upd from up;
  return jsonb_build_object('inserted', v_ins, 'updated', v_upd, 'unchanged', jsonb_array_length(p_rows) - v_ins - v_upd);
end $$;

create or replace function public.library_upsert_icons(p_prefix text, p_rows jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_ins int; v_upd int;
begin
  with up as (
    insert into library.icons as t (prefix, name, body, width, height)
    select p_prefix, name, body, coalesce(width, 24), coalesce(height, 24)
    from jsonb_to_recordset(p_rows) as r(name text, body text, width int, height int)
    on conflict (prefix, name) do update set body = excluded.body, width = excluded.width, height = excluded.height
    where t.body is distinct from excluded.body or t.width <> excluded.width or t.height <> excluded.height
    returning (xmax = 0) as inserted
  )
  select count(*) filter (where inserted), count(*) filter (where not inserted) into v_ins, v_upd from up;
  return jsonb_build_object('inserted', v_ins, 'updated', v_upd, 'unchanged', jsonb_array_length(p_rows) - v_ins - v_upd);
end $$;

-- After a full icon set import: drop icons the set no longer has, record the count and version.
create or replace function public.library_finish_icon_set(p_prefix text, p_names text[], p_version text) returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  delete from library.icons where prefix = p_prefix and not (name = any (p_names));
  get diagnostics n = row_count;
  update library.icon_sets set imported = (select count(*) from library.icons where prefix = p_prefix), version = p_version
  where prefix = p_prefix;
  return n;
end $$;

create or replace function public.library_upsert_fonts(p_rows jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_ins int; v_upd int;
begin
  with up as (
    insert into library.fonts as t (id, family, category, subsets, weights, styles, def_subset, variable, license, type, last_modified, source_hash)
    select id, family, category, coalesce(subsets, '{}'), coalesce(weights, '{}'), coalesce(styles, '{}'), def_subset,
      coalesce(variable, false), license, type, last_modified, source_hash
    from jsonb_to_recordset(p_rows) as r(id text, family text, category text, subsets text[], weights int[], styles text[],
      def_subset text, variable boolean, license text, type text, last_modified date, source_hash text)
    on conflict (id) do update set family = excluded.family, category = excluded.category, subsets = excluded.subsets,
      weights = excluded.weights, styles = excluded.styles, def_subset = excluded.def_subset, variable = excluded.variable,
      license = excluded.license, type = excluded.type, last_modified = excluded.last_modified,
      source_hash = excluded.source_hash, last_synced_at = now()
    where t.source_hash is distinct from excluded.source_hash
    returning (xmax = 0) as inserted
  )
  select count(*) filter (where inserted), count(*) filter (where not inserted) into v_ins, v_upd from up;
  return jsonb_build_object('inserted', v_ins, 'updated', v_upd, 'unchanged', jsonb_array_length(p_rows) - v_ins - v_upd);
end $$;

create or replace function public.library_upsert_colors(p_rows jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_ins int; v_upd int;
begin
  with up as (
    insert into library.colors as t (name, hex)
    select name, lower(hex) from jsonb_to_recordset(p_rows) as r(name text, hex text)
    on conflict (name) do update set hex = excluded.hex, last_synced_at = now()
    where t.hex is distinct from excluded.hex
    returning (xmax = 0) as inserted
  )
  select count(*) filter (where inserted), count(*) filter (where not inserted) into v_ins, v_upd from up;
  return jsonb_build_object('inserted', v_ins, 'updated', v_upd, 'unchanged', jsonb_array_length(p_rows) - v_ins - v_upd);
end $$;

do $$ declare f text; begin
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname like 'library\_%' loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end $$;
