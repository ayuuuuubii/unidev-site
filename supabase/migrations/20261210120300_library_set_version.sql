create or replace function public.library_set_version(p_run bigint, p_version text) returns void
language sql security definer set search_path = '' as $$
  with r as (update library.sync_runs set version = p_version where id = p_run returning source_id)
  update library.sources s set last_version = p_version from r where s.id = r.source_id;
$$;
revoke all on function public.library_set_version(bigint, text) from public, anon, authenticated;
grant execute on function public.library_set_version(bigint, text) to service_role;
