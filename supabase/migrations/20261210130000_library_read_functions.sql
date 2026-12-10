-- Read side of the library, called by the site's server code (service role). Pages, search and asset browsers
-- read only through these; nothing in the library schema is reachable from the browser.

create or replace function library.card(r library.resources) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'slug', r.slug, 'title', r.title, 'description', r.description, 'category', r.category, 'subcategory', r.subcategory,
    'tags', to_jsonb(r.tags[1:6]), 'framework', r.framework, 'type', r.resource_type, 'author', r.author, 'license', r.license,
    'pricing', r.pricing, 'renderable', r.renderable, 'website_url', r.website_url, 'source', r.source_id,
    'tailwind', coalesce((r.meta->>'tailwind')::boolean, false),
    'preview', case when r.renderable then (
      select jsonb_object_agg(f.kind, f.content) from library.resource_files f where f.resource_id = r.id and f.kind in ('html', 'css')
    ) end);
$$;

create or replace function public.library_overview() returns jsonb
language sql stable security definer set search_path = '' as $$
  with counts as (
    select category, subcategory, count(*) n from library.resources where removed_at is null group by category, subcategory
  )
  select jsonb_build_object(
    'categories', (select coalesce(jsonb_agg(jsonb_build_object('slug', c.slug, 'name', c.name, 'parent', c.parent, 'position', c.position,
        'count', coalesce((select sum(n) from counts where counts.category = c.slug or counts.subcategory = c.slug), 0))
        order by c.parent nulls first, c.position), '[]') from library.categories c),
    'totals', jsonb_build_object(
      'resources', (select coalesce(sum(n), 0) from counts),
      'icons', (select count(*) from library.icons),
      'icon_sets', (select count(*) from library.icon_sets),
      'fonts', (select count(*) from library.fonts),
      'colors', (select count(*) from library.colors)),
    'frameworks', (select coalesce(jsonb_object_agg(framework, n), '{}') from (
      select framework, count(*) n from library.resources where removed_at is null and framework is not null group by framework) f),
    'sources', (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name, 'url', s.url, 'license', s.license,
        'license_url', s.license_url, 'attribution', s.attribution, 'last_synced_at', s.last_synced_at, 'last_status', s.last_status) order by s.name), '[]')
      from library.sources s));
$$;

create or replace function public.library_search(p jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_q text := nullif(left(trim(coalesce(p->>'q', '')), 100), '');
  v_like text;
  v_ts tsquery;
  v_limit int := least(greatest(coalesce((p->>'limit')::int, 24), 1), 60);
  v_off int := least(greatest(coalesce((p->>'offset')::int, 0), 0), 10000);
  v_sort text := coalesce(p->>'sort', case when v_q is null then 'recent' else 'relevance' end);
  v_where text;
  v_order text;
  v_total int;
  v_items jsonb;
begin
  if v_q is not null then
    v_ts := websearch_to_tsquery('simple'::regconfig, v_q);
    v_like := '%' || replace(replace(replace(v_q, '\', '\\'), '%', '\%'), '_', '\_') || '%';
  end if;
  -- Filters are parameters ($1 = p, $2 = tsquery, $3 = like pattern); only whitelisted order clauses are spliced in.
  v_where := 'r.removed_at is null
    and ($1->>''category'' is null or r.category = $1->>''category'')
    and ($1->>''sub'' is null or r.subcategory = $1->>''sub'')
    and ($1->>''framework'' is null or r.framework = $1->>''framework'')
    and ($1->>''type'' is null or r.resource_type = $1->>''type'')
    and ($1->>''license'' is null or r.license = $1->>''license'')
    and ($1->>''pricing'' is null or r.pricing = $1->>''pricing'')
    and ($1->>''source'' is null or r.source_id = $1->>''source'')
    and ($3 is null or r.search @@ $2 or r.title ilike $3)';
  v_order := case
    when v_sort = 'relevance' and v_q is not null then 'ts_rank(r.search, $2) + (r.title ilike $3)::int desc, r.id desc'
    when v_sort = 'popular' then 'r.favorites desc, r.views desc, r.id desc'
    when v_sort = 'title' then 'r.title asc, r.id asc'
    else 'r.created_at desc, r.id desc' end;

  execute format('select count(*) from (select 1 from library.resources r where %s limit 10001) c', v_where)
    into v_total using p, v_ts, v_like;
  execute format('select coalesce(jsonb_agg(library.card(x.r) order by x.n), ''[]'') from (
      select q.r, row_number() over () n from (select r from library.resources r where %s order by %s offset %s limit %s) q) x',
      v_where, v_order, v_off, v_limit)
    into v_items using p, v_ts, v_like;

  return jsonb_build_object('total', v_total, 'capped', v_total > 10000, 'items', v_items);
end $$;

create or replace function public.library_resource(p_slug text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'resource', to_jsonb(r) - 'search' - 'source_hash',
    'files', (select coalesce(jsonb_agg(jsonb_build_object('path', f.path, 'kind', f.kind, 'content', f.content) order by f.path), '[]')
      from library.resource_files f where f.resource_id = r.id),
    'source', (select jsonb_build_object('id', s.id, 'name', s.name, 'url', s.url, 'license', s.license, 'license_url', s.license_url,
      'attribution', s.attribution) from library.sources s where s.id = r.source_id),
    'related', (select coalesce(jsonb_agg(library.card(x.o)), '[]') from (
      select o from library.resources o
      where o.removed_at is null and o.id <> r.id and o.subcategory is not distinct from r.subcategory and o.source_id = r.source_id
      order by o.favorites desc, o.id desc limit 8) x))
  from library.resources r where r.slug = p_slug and r.removed_at is null;
$$;

create or replace function public.library_track_view(p_slug text) returns void
language sql security definer set search_path = '' as $$
  update library.resources set views = views + 1 where slug = p_slug and removed_at is null;
$$;

create or replace function public.library_icon_sets_list() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('prefix', prefix, 'name', name, 'total', total, 'imported', imported, 'author', author,
    'author_url', author_url, 'license', license, 'license_spdx', license_spdx, 'license_url', license_url, 'category', category,
    'samples', samples, 'palette', palette) order by imported desc, total desc), '[]')
  from library.icon_sets;
$$;

create or replace function public.library_icons(p jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_q text := nullif(lower(trim(p->>'q')), '');
  v_like text;
  v_limit int := least(greatest(coalesce((p->>'limit')::int, 120), 1), 240);
  v_off int := least(greatest(coalesce((p->>'offset')::int, 0), 0), 20000);
  v_total int; v_items jsonb;
begin
  if v_q is not null then v_like := '%' || replace(replace(replace(left(v_q, 60), '\', '\\'), '%', '\%'), '_', '\_') || '%'; end if;
  select count(*) into v_total from (select 1 from library.icons i
    where (p->>'prefix' is null or i.prefix = p->>'prefix') and (v_q is null or i.name ilike v_like) limit 20001) c;
  select coalesce(jsonb_agg(jsonb_build_object('prefix', prefix, 'name', name, 'body', body, 'width', width, 'height', height)), '[]') into v_items
  from (select * from library.icons i
    where (p->>'prefix' is null or i.prefix = p->>'prefix') and (v_q is null or i.name ilike v_like)
    order by (v_q is not null and i.name = v_q) desc, (v_q is not null and i.name like v_q || '%') desc, length(i.name), i.name, i.prefix
    offset v_off limit v_limit) x;
  return jsonb_build_object('total', v_total, 'items', v_items);
end $$;

create or replace function public.library_fonts(p jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_q text := nullif(trim(p->>'q'), '');
  v_like text;
  v_limit int := least(greatest(coalesce((p->>'limit')::int, 24), 1), 60);
  v_off int := least(greatest(coalesce((p->>'offset')::int, 0), 0), 5000);
  v_total int; v_items jsonb;
begin
  if v_q is not null then v_like := '%' || replace(replace(replace(left(v_q, 60), '\', '\\'), '%', '\%'), '_', '\_') || '%'; end if;
  select count(*) into v_total from library.fonts f
    where (p->>'category' is null or f.category = p->>'category') and (v_q is null or f.family ilike v_like);
  select coalesce(jsonb_agg(to_jsonb(x) - 'source_hash' - 'last_synced_at'), '[]') into v_items
  from (select * from library.fonts f
    where (p->>'category' is null or f.category = p->>'category') and (v_q is null or f.family ilike v_like)
    order by (v_q is not null and lower(f.family) = lower(v_q)) desc, f.family offset v_off limit v_limit) x;
  return jsonb_build_object('total', v_total, 'items', v_items,
    'categories', (select coalesce(jsonb_object_agg(category, n), '{}') from (select category, count(*) n from library.fonts group by category) c));
end $$;

create or replace function public.library_colors(p jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_q text := nullif(lower(trim(p->>'q')), '');
  v_like text;
  v_hex boolean := false;
  v_limit int := least(greatest(coalesce((p->>'limit')::int, 96), 1), 240);
  v_off int := least(greatest(coalesce((p->>'offset')::int, 0), 0), 40000);
  v_total int; v_items jsonb;
begin
  if v_q is not null then
    v_hex := v_q ~ '^#?[0-9a-f]{3,6}$';
    v_like := '%' || replace(replace(replace(left(v_q, 60), '\', '\\'), '%', '\%'), '_', '\_') || '%';
  end if;
  select count(*) into v_total from library.colors c
    where v_q is null or c.name ilike v_like or (v_hex and c.hex like '#' || ltrim(v_q, '#') || '%');
  select coalesce(jsonb_agg(jsonb_build_object('name', name, 'hex', hex)), '[]') into v_items
  from (select * from library.colors c
    where v_q is null or c.name ilike v_like or (v_hex and c.hex like '#' || ltrim(v_q, '#') || '%')
    order by (v_q is not null and lower(c.name) = v_q) desc, c.name offset v_off limit v_limit) x;
  return jsonb_build_object('total', v_total, 'items', v_items);
end $$;

-- Favorites: the server passes the signed-in user's id after checking the session.
create or replace function public.library_favorite_toggle(p_user uuid, p_kind text, p_item text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_on boolean;
begin
  delete from library.favorites where user_id = p_user and kind = p_kind and item = p_item;
  if found then v_on := false;
  else
    insert into library.favorites (user_id, kind, item) values (p_user, p_kind, left(p_item, 200));
    v_on := true;
  end if;
  if p_kind = 'resource' then
    update library.resources set favorites = greatest(0, favorites + case when v_on then 1 else -1 end) where slug = p_item;
  end if;
  return v_on;
end $$;

create or replace function public.library_favorites_of(p_user uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'resources', (select coalesce(jsonb_agg(library.card(r) order by f.created_at desc), '[]')
      from library.favorites f join library.resources r on r.slug = f.item and r.removed_at is null
      where f.user_id = p_user and f.kind = 'resource'),
    'items', (select coalesce(jsonb_agg(jsonb_build_object('kind', kind, 'item', item) order by created_at desc), '[]')
      from library.favorites where user_id = p_user and kind <> 'resource'));
$$;

do $$ declare f text; begin
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname like 'library\_%' loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end $$;
revoke all on function library.card(library.resources) from public;
