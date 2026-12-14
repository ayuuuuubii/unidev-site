-- Which AI agents a customer has connected to uniDev (from the MCP initialize handshake), so the account can show
-- "Claude connected, last used today". Written by the server only; each customer can read their own rows.
create table if not exists public.agent_connections (
  user_id uuid not null references auth.users(id) on delete cascade,
  client text not null,
  client_version text,
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  last_tool_at timestamptz,
  primary key (user_id, client)
);
alter table public.agent_connections enable row level security;
revoke all on public.agent_connections from anon;
revoke insert, update, delete on public.agent_connections from authenticated;
grant select on public.agent_connections to authenticated;
create policy "Customers read their own agent connections" on public.agent_connections
  for select to authenticated using (user_id = (select auth.uid()));
