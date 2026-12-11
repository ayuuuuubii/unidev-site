-- Mobile library: transitions, motion, UI and UX screens for iOS and Android, by language.
-- Items start as 'draft' and only 'published' ones will be shown. Access goes through server code (RLS on, no policies).
create table if not exists library.mobile_items (
  id bigint generated always as identity primary key,
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,80}$'),
  title text not null,
  summary text not null,
  section text not null check (section in ('transitions', 'motion', 'ui', 'ux')),
  topic text not null,                                   -- e.g. bottom-sheet, tap-feedback, carousel, paywall
  platforms text[] not null default '{ios,android}' check (platforms <@ array['ios','android']),
  language text not null check (language in ('react-native', 'swiftui', 'compose', 'flutter')),
  stack text[] not null default '{}',                    -- e.g. {expo,reanimated,gesture-handler}
  kind text not null default 'kit' check (kind in ('kit', 'component', 'effect', 'screen', 'template')),
  author text,
  github_url text check (github_url ~ '^https://github\.com/'),
  docs_url text,
  license text not null check (license in ('MIT', 'Apache-2.0', 'BSD-3-Clause', 'ISC')),
  stars int,
  last_commit_at date,
  preview_video_url text,                                -- looping video shown on every card
  live_preview_url text,                                 -- playable preview, React Native only
  status text not null default 'draft' check (status in ('draft', 'published', 'removed')),
  checked_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index if not exists mobile_items_browse on library.mobile_items (status, section, language);
alter table library.mobile_items enable row level security;
