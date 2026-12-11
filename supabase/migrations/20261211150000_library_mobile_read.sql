-- Read side of the mobile library for pages. Published items only, unless the caller asks for drafts
-- (the site does that in development and on Vercel previews, never in production). Server code only.
create or replace function public.library_mobile(p_drafts boolean default false) returns jsonb
  language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(to_jsonb(i) order by (i.kind = 'effect') desc, i.stars desc nulls last, i.id), '[]'::jsonb)
  from (
    select m.id, m.slug, m.title, m.summary, m.section, m.topic, m.platforms, m.language, m.stack, m.kind, m.author,
           m.github_url, m.docs_url, m.license, m.stars, m.preview_video_url, m.live_preview_url, m.status
    from library.mobile_items m
    where m.status = 'published' or (p_drafts and m.status = 'draft')
  ) i;
$$;
revoke all on function public.library_mobile(boolean) from public, anon, authenticated;
grant execute on function public.library_mobile(boolean) to service_role;
