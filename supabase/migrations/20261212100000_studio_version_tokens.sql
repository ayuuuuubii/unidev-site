-- Tokens per studio version, so customers see what each generation and each change cost in tokens.
-- measured: counted by the model provider (website, customer's API key). estimated: the connector path, where the
-- customer's own agent pays and uniDev only sees what it sent and what came back.
alter table public.studio_versions
  add column if not exists tokens_in integer check (tokens_in >= 0),
  add column if not exists tokens_out integer check (tokens_out >= 0),
  add column if not exists tokens_source text check (tokens_source in ('measured', 'estimated'));
