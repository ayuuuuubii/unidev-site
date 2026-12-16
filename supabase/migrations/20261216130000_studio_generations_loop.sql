-- The free Studio generations can now run on uniDev's own LOOP engine (owner decision 2026-12-16).
-- Additive: the provider check also accepts 'loop'. Existing rows are untouched.
alter table public.studio_generations drop constraint studio_generations_provider_check;
alter table public.studio_generations
  add constraint studio_generations_provider_check
  check (provider in ('anthropic', 'openai', 'connector', 'loop'));
