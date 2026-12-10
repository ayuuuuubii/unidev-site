-- Personal collections. The server always passes the verified user's id; every function checks ownership.
alter table library.collections add column if not exists description text;
alter table library.collections add column if not exists updated_at timestamptz not null default now();
create index if not exists collections_user_idx on library.collections (user_id, updated_at desc);

create or replace function public.library_collections_of(p_user uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', c.id, 'name', c.name, 'description', c.description, 'updated_at', c.updated_at,
    'count', (select count(*) from library.collection_items i where i.collection_id = c.id),
    'covers', (select coalesce(jsonb_agg(x.card), '[]') from (
      select library.card(r) card from library.collection_items i join library.resources r on r.slug = i.item and r.removed_at is null
      where i.collection_id = c.id and i.kind = 'resource' order by i.added_at desc limit 3) x)
  ) order by c.updated_at desc), '[]')
  from library.collections c where c.user_id = p_user;
$$;

create or replace function public.library_collection_save(p_user uuid, p_id uuid, p_name text, p_description text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_name text := left(trim(coalesce(p_name, '')), 80);
begin
  if v_name = '' then raise exception 'Name is required'; end if;
  if p_id is null then
    if (select count(*) from library.collections where user_id = p_user) >= 50 then raise exception 'Collection limit reached (50)'; end if;
    insert into library.collections (user_id, name, description) values (p_user, v_name, nullif(left(trim(coalesce(p_description, '')), 300), '')) returning id into v_id;
  else
    update library.collections set name = v_name, description = nullif(left(trim(coalesce(p_description, '')), 300), ''), updated_at = now()
    where id = p_id and user_id = p_user returning id into v_id;
    if v_id is null then raise exception 'Collection not found'; end if;
  end if;
  return v_id;
end $$;

create or replace function public.library_collection_delete(p_user uuid, p_id uuid) returns boolean
language sql security definer set search_path = '' as $$
  with d as (delete from library.collections where id = p_id and user_id = p_user returning 1) select exists (select 1 from d);
$$;

create or replace function public.library_collection_toggle(p_user uuid, p_id uuid, p_kind text, p_item text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_on boolean;
begin
  if not exists (select 1 from library.collections where id = p_id and user_id = p_user) then raise exception 'Collection not found'; end if;
  delete from library.collection_items where collection_id = p_id and kind = p_kind and item = p_item;
  if found then v_on := false;
  else
    if (select count(*) from library.collection_items where collection_id = p_id) >= 500 then raise exception 'A collection holds up to 500 items'; end if;
    insert into library.collection_items (collection_id, kind, item) values (p_id, p_kind, left(p_item, 200));
    v_on := true;
  end if;
  update library.collections set updated_at = now() where id = p_id;
  return v_on;
end $$;

create or replace function public.library_collection_get(p_user uuid, p_id uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', c.id, 'name', c.name, 'description', c.description, 'updated_at', c.updated_at,
    'resources', (select coalesce(jsonb_agg(library.card(r) order by i.added_at desc), '[]')
      from library.collection_items i join library.resources r on r.slug = i.item and r.removed_at is null
      where i.collection_id = c.id and i.kind = 'resource'),
    'items', (select coalesce(jsonb_agg(jsonb_build_object('kind', i.kind, 'item', i.item) order by i.added_at desc), '[]')
      from library.collection_items i where i.collection_id = c.id and i.kind <> 'resource'))
  from library.collections c where c.id = p_id and c.user_id = p_user;
$$;

-- Which of the user's collections hold an item, for the "Add to collection" menu.
create or replace function public.library_item_collections(p_user uuid, p_kind text, p_item text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name,
    'has', exists (select 1 from library.collection_items i where i.collection_id = c.id and i.kind = p_kind and i.item = p_item)) order by c.updated_at desc), '[]')
  from library.collections c where c.user_id = p_user;
$$;

do $$ declare f text; begin
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname like 'library\_%' loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end $$;
