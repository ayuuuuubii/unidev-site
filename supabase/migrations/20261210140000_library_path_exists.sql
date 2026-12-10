-- Fast existence check used by the proxy so a missing library page answers with a real HTTP 404.
create or replace function public.library_path_exists(p_kind text, p_a text, p_b text default null) returns boolean
language sql stable security definer set search_path = '' as $$
  select case p_kind
    when 'resource' then exists (select 1 from library.resources where slug = p_a and removed_at is null)
    when 'category' then exists (select 1 from library.categories where slug = p_a and parent is null)
    when 'sub' then exists (select 1 from library.categories where slug = p_b and parent = p_a)
    else false end;
$$;
revoke all on function public.library_path_exists(text, text, text) from public, anon, authenticated;
grant execute on function public.library_path_exists(text, text, text) to service_role;
