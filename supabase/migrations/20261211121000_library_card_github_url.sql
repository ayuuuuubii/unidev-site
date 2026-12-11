-- Cards carry the GitHub address, so kits without a live preview can show the project's GitHub image.
create or replace function library.card(r library.resources)
 returns jsonb
 language sql
 stable
 set search_path to ''
as $function$
  select jsonb_build_object(
    'slug', r.slug, 'title', r.title, 'description', r.description, 'category', r.category, 'subcategory', r.subcategory,
    'tags', to_jsonb(r.tags[1:6]), 'framework', r.framework, 'type', r.resource_type, 'author', r.author, 'license', r.license,
    'pricing', r.pricing, 'renderable', r.renderable, 'website_url', r.website_url, 'github_url', r.github_url, 'source', r.source_id,
    'tailwind', coalesce((r.meta->>'tailwind')::boolean, false),
    'tw4', coalesce((r.meta->>'tw4')::boolean, false),
    'full', coalesce((r.meta->>'full')::boolean, false),
    'stars', r.github_stars,
    'preview', case when r.renderable then (
      select jsonb_object_agg(f.kind, f.content) from library.resource_files f where f.resource_id = r.id and f.kind in ('html', 'css') and f.path not like '%dark%'
    ) end);
$function$;
