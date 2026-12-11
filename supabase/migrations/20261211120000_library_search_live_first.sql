-- Library grids: items with a live preview come first in every sort, and {"live": true} keeps only those.
create or replace function public.library_search(p jsonb)
 returns jsonb
 language plpgsql
 stable security definer
 set search_path to ''
as $function$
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
  v_where := 'r.removed_at is null
    and ($1->>''category'' is null or r.category = $1->>''category'')
    and ($1->>''sub'' is null or r.subcategory = $1->>''sub'')
    and ($1->>''framework'' is null or r.framework = $1->>''framework'')
    and ($1->>''type'' is null or r.resource_type = $1->>''type'')
    and ($1->>''license'' is null or r.license = $1->>''license'')
    and ($1->>''pricing'' is null or r.pricing = $1->>''pricing'')
    and ($1->>''source'' is null or r.source_id = $1->>''source'')
    and (coalesce(($1->>''live'')::boolean, false) = false or r.renderable)
    and ($3 is null or r.search @@ $2 or r.title ilike $3)';
  v_order := 'r.renderable desc, ' || case
    when v_sort = 'relevance' and v_q is not null then 'ts_rank(r.search, $2) + (r.title ilike $3)::int desc, r.id desc'
    when v_sort = 'popular' then 'r.favorites desc, r.views desc, r.github_stars desc nulls last, r.id desc'
    when v_sort = 'title' then 'r.title asc, r.id asc'
    else 'r.created_at desc, r.id desc' end;

  execute format('select count(*) from (select 1 from library.resources r where %s limit 10001) c', v_where)
    into v_total using p, v_ts, v_like;
  execute format('select coalesce(jsonb_agg(library.card(x.r) order by x.n), ''[]'') from (
      select q.r, row_number() over () n from (select r from library.resources r where %s order by %s offset %s limit %s) q) x',
      v_where, v_order, v_off, v_limit)
    into v_items using p, v_ts, v_like;

  return jsonb_build_object('total', v_total, 'capped', v_total > 10000, 'items', v_items);
end $function$;
