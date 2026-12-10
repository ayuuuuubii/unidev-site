insert into library.categories (slug, name, parent, position) values
  ('interactive-components', 'Interactive Components', 'ui-components', 40),
  ('text-effects', 'Text Effects', 'ui-components', 41),
  ('mobile-app-templates', 'Mobile App Templates', 'mobile-design', 20),
  ('mobile-ui-kits', 'Mobile UI Kits', 'mobile-design', 21),
  ('ui-kits', 'Web UI Kits', 'design-assets', 20),
  ('css-animations', 'CSS Animations', 'development', 20),
  ('javascript-libraries', 'JavaScript Libraries', 'development', 21)
on conflict (slug) do nothing;

-- Cards tell the preview which Tailwind build to load (v3 Play CDN or the v4 browser build).
create or replace function library.card(r library.resources) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'slug', r.slug, 'title', r.title, 'description', r.description, 'category', r.category, 'subcategory', r.subcategory,
    'tags', to_jsonb(r.tags[1:6]), 'framework', r.framework, 'type', r.resource_type, 'author', r.author, 'license', r.license,
    'pricing', r.pricing, 'renderable', r.renderable, 'website_url', r.website_url, 'source', r.source_id,
    'tailwind', coalesce((r.meta->>'tailwind')::boolean, false),
    'tw4', coalesce((r.meta->>'tw4')::boolean, false),
    'stars', r.github_stars,
    'preview', case when r.renderable then (
      select jsonb_object_agg(f.kind, f.content) from library.resource_files f where f.resource_id = r.id and f.kind in ('html', 'css') and f.path not like '%dark%'
    ) end);
$$;
revoke all on function library.card(library.resources) from public;
