-- What the AI assistant can use from the library: one prepared row per resource (quality score, flags, style
-- signature, and for components the screen-safe code: native HTML/CSS, or Tailwind converted to scoped CSS).
-- Kept apart from library.resources so imports never overwrite it; a changed source_hash marks it stale.
create table if not exists library.ai_prep (
  resource_id bigint primary key references library.resources (id) on delete cascade,
  source_hash text,
  usable text not null check (usable in ('code', 'reference', 'none')),
  quality smallint not null default 0,
  dims jsonb not null default '{}',
  flags text[] not null default '{}',
  style jsonb not null default '{}',
  html text,
  css text,
  code text,
  prepared_at timestamptz not null default now()
);
create index if not exists ai_prep_usable_idx on library.ai_prep (usable, quality desc);
alter table library.ai_prep enable row level security;

-- Resources of these sources that have no preparation yet, or whose source changed since.
create or replace function public.library_ai_todo(p_sources text[], p_limit int) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', r.id, 'slug', r.slug, 'source_id', r.source_id, 'framework', r.framework, 'category', r.category,
    'subcategory', r.subcategory, 'tags', r.tags, 'title', r.title, 'description', r.description, 'license', r.license,
    'author', r.author, 'resource_type', r.resource_type, 'source_hash', r.source_hash,
    'files', (select coalesce(jsonb_agg(jsonb_build_object('path', f.path, 'kind', f.kind, 'content', left(f.content, 60000)) order by f.path), '[]')
              from library.resource_files f where f.resource_id = r.id and f.kind in ('html', 'css', 'tsx', 'ts', 'vue', 'jsx'))
  )), '[]')
  from (
    select r.* from library.resources r left join library.ai_prep a on a.resource_id = r.id
    where r.removed_at is null and r.source_id = any (p_sources) and (a.resource_id is null or a.source_hash is distinct from r.source_hash)
    order by r.id limit least(greatest(coalesce(p_limit, 100), 1), 400)
  ) r;
$$;

create or replace function public.library_ai_save(p jsonb) returns int
language sql security definer set search_path = '' as $$
  with x as (
    insert into library.ai_prep as t (resource_id, source_hash, usable, quality, dims, flags, style, html, css, code, prepared_at)
    select e.id, e.source_hash, e.usable, least(greatest(coalesce(e.quality, 0), 0), 100), coalesce(e.dims, '{}'), coalesce(e.flags, '{}'),
           coalesce(e.style, '{}'), e.html, e.css, e.code, now()
    from jsonb_to_recordset(p) as e(id bigint, source_hash text, usable text, quality int, dims jsonb, flags text[], style jsonb, html text, css text, code text)
    where exists (select 1 from library.resources r where r.id = e.id)
    on conflict (resource_id) do update set source_hash = excluded.source_hash, usable = excluded.usable, quality = excluded.quality,
      dims = excluded.dims, flags = excluded.flags, style = excluded.style, html = excluded.html, css = excluded.css, code = excluded.code,
      prepared_at = now()
    returning 1
  ) select count(*)::int from x;
$$;

-- Candidates for one UI part. Ordered by quality plus a seeded jitter (p.salt), so good components come first
-- without every app getting the same top ten.
create or replace function public.library_ai_pool(p jsonb) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(x), '[]') from (
    select r.slug, r.title, r.author, r.license, r.source_id, r.framework, r.category, r.subcategory, r.tags, r.description,
           r.attribution, a.quality, a.dims, a.flags, a.style, a.html, a.css, a.code
    from library.ai_prep a join library.resources r on r.id = a.resource_id
    where r.removed_at is null
      and a.usable = coalesce(p->>'usable', 'code')
      and a.quality >= coalesce((p->>'min')::int, 0)
      and (p->'subs' is null or r.subcategory = any (select jsonb_array_elements_text(p->'subs')))
      and (p->'sources' is null or r.source_id = any (select jsonb_array_elements_text(p->'sources')))
      and (p->'exclude' is null or not (r.slug = any (select jsonb_array_elements_text(p->'exclude'))))
    order by a.quality + (('x' || substr(md5(r.slug || coalesce(p->>'salt', '')), 1, 6))::bit(24)::int % coalesce((p->>'jitter')::int, 25)) desc
    limit least(greatest(coalesce((p->>'limit')::int, 60), 1), 200)
  ) x;
$$;

-- How much of each source the assistant can use (admin dashboard and reports).
create or replace function public.library_ai_stats() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(s order by s.source_id), '[]') from (
    select r.source_id, count(*)::int as total,
      count(*) filter (where a.usable = 'code')::int as code,
      count(*) filter (where a.usable = 'reference')::int as reference,
      count(*) filter (where a.usable = 'none')::int as unusable,
      count(*) filter (where a.resource_id is null)::int as unprepared,
      round(avg(a.quality) filter (where a.usable <> 'none'))::int as avg_quality,
      count(*) filter (where a.usable <> 'none' and a.quality >= 60)::int as production_ready
    from library.resources r left join library.ai_prep a on a.resource_id = r.id
    where r.removed_at is null group by r.source_id
  ) s;
$$;

-- Font families that work for product UI (enough weights or variable), sampled with a seed for variety.
create or replace function public.library_fonts_pick(p jsonb) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', f.id, 'family', f.family, 'category', f.category, 'weights', f.weights,
    'variable', f.variable, 'license', f.license)), '[]')
  from (
    select * from library.fonts f
    where f.type = 'google' and f.category = coalesce(p->>'category', 'sans-serif') and 'latin' = any (f.subsets)
      and coalesce(f.def_subset, 'latin') = 'latin'
      -- Latin product faces only: no family built for another script (their Latin is often an afterthought).
      and not (f.subsets && array['arabic','thai','devanagari','bengali','hebrew','tamil','telugu','gujarati','gurmukhi','kannada','malayalam','oriya','sinhala','khmer','lao','myanmar','japanese','korean','chinese-simplified','chinese-traditional','chinese-hongkong','ethiopic','tibetan','georgian','armenian','mongolian','cherokee','syriac','thaana','tifinagh','bengali','odia'])
      and f.family !~ '(Noto |SIL$| (JP|KR|SC|TC|HK)$|Math|Symbols|Emoji|Icons|Barcode|Flex$)'
      and (f.variable or coalesce(array_length(f.weights, 1), 0) >= coalesce((p->>'min_weights')::int, 4))
    order by md5(f.id || coalesce(p->>'salt', '')) limit least(greatest(coalesce((p->>'limit')::int, 6), 1), 40)
  ) f;
$$;

-- The nearest named colour for each hex (names a design system's colours, e.g. "Terracotta").
create or replace function public.library_color_names(p jsonb) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(h.hex, n.name), '{}') from (
    select distinct lower(x) as hex from jsonb_array_elements_text(coalesce(p->'hex', '[]')) x where x ~* '^#[0-9a-f]{6}$' limit 16
  ) h cross join lateral (
    select c.name from library.colors c where c.hex ~* '^#?[0-9a-f]{6}$'
    order by power(('x' || substr(ltrim(c.hex, '#'), 1, 2))::bit(8)::int - ('x' || substr(h.hex, 2, 2))::bit(8)::int, 2)
           + power(('x' || substr(ltrim(c.hex, '#'), 3, 2))::bit(8)::int - ('x' || substr(h.hex, 4, 2))::bit(8)::int, 2)
           + power(('x' || substr(ltrim(c.hex, '#'), 5, 2))::bit(8)::int - ('x' || substr(h.hex, 6, 2))::bit(8)::int, 2)
    limit 1
  ) n;
$$;

do $$ declare f text; begin
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname in ('library_ai_todo', 'library_ai_save', 'library_ai_pool', 'library_ai_stats', 'library_fonts_pick', 'library_color_names') loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end $$;
