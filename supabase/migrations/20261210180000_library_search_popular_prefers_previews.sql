-- "Most liked" ties (most items have no likes yet) now favour items with a live preview, then GitHub stars.
do $$ declare d text := pg_get_functiondef('public.library_search(jsonb)'::regprocedure); begin
  if position('r.favorites desc, r.views desc, r.id desc' in d) = 0 then raise exception 'library_search changed; update this migration'; end if;
  execute replace(d, 'r.favorites desc, r.views desc, r.id desc', 'r.favorites desc, r.renderable desc, r.views desc, r.github_stars desc nulls last, r.id desc');
end $$;
revoke all on function public.library_search(jsonb) from public, anon, authenticated;
grant execute on function public.library_search(jsonb) to service_role;
