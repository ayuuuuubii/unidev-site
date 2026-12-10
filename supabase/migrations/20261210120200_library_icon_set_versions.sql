create or replace function public.library_icon_set_versions() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(prefix, jsonb_build_object('version', version, 'imported', imported)), '{}') from library.icon_sets;
$$;
revoke all on function public.library_icon_set_versions() from public, anon, authenticated;
grant execute on function public.library_icon_set_versions() to service_role;
