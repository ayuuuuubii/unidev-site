-- uniDev Library: a separate "library" schema, never exposed to the browser API.
-- The site reaches it only through the public library_* functions below (server side, service role).
create schema if not exists library;
revoke all on schema library from public, anon, authenticated;
grant usage on schema library to service_role;
create extension if not exists pg_trgm with schema extensions;

create table library.sources (
  id text primary key,
  name text not null,
  kind text not null check (kind in ('github', 'api', 'registry')),
  url text not null,
  repo text,
  license text,
  license_url text,
  attribution text,
  enabled boolean not null default true,
  config jsonb not null default '{}',
  last_version text,
  last_synced_at timestamptz,
  last_status text,
  created_at timestamptz not null default now()
);

create table library.categories (
  slug text primary key,
  name text not null,
  parent text references library.categories (slug),
  position int not null default 0
);

create function library.tags_text(text[]) returns text language sql immutable parallel safe
  as $$ select coalesce(array_to_string($1, ' '), '') $$;

create table library.resources (
  id bigint generated always as identity primary key,
  source_id text not null references library.sources (id),
  external_id text not null,
  slug text not null unique,
  title text not null,
  description text,
  category text not null references library.categories (slug),
  subcategory text references library.categories (slug),
  tags text[] not null default '{}',
  framework text,
  language text,
  resource_type text not null,
  preview_image text,
  preview_url text,
  website_url text,
  github_url text,
  documentation_url text,
  install_command text,
  author text,
  author_url text,
  license text,
  attribution text,
  pricing text not null default 'free',
  github_stars int,
  downloads int,
  views int not null default 0,
  favorites int not null default 0,
  renderable boolean not null default false,
  meta jsonb not null default '{}',
  source_hash text not null,
  search tsvector generated always as (
    setweight(to_tsvector('simple'::regconfig, coalesce(title, '')), 'A') ||
    setweight(to_tsvector('simple'::regconfig, library.tags_text(tags)), 'B') ||
    setweight(to_tsvector('simple'::regconfig, coalesce(description, '')), 'C')
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_synced_at timestamptz not null default now(),
  removed_at timestamptz,
  unique (source_id, external_id)
);
create index resources_search_idx on library.resources using gin (search);
create index resources_tags_idx on library.resources using gin (tags);
create index resources_title_trgm_idx on library.resources using gin (title extensions.gin_trgm_ops);
create index resources_browse_idx on library.resources (category, subcategory, created_at desc) where removed_at is null;
create index resources_recent_idx on library.resources (created_at desc, id desc) where removed_at is null;
create index resources_popular_idx on library.resources (favorites desc, views desc, id desc) where removed_at is null;
create index resources_framework_idx on library.resources (framework) where removed_at is null;
create index resources_source_idx on library.resources (source_id);

-- Code lives apart from the listing row, so browsing never reads it.
create table library.resource_files (
  resource_id bigint not null references library.resources (id) on delete cascade,
  path text not null,
  kind text not null,
  content text not null,
  primary key (resource_id, path)
);

create table library.icon_sets (
  prefix text primary key,
  name text not null,
  total int not null default 0,
  author text,
  author_url text,
  license text,
  license_spdx text,
  license_url text,
  category text,
  tags text[] not null default '{}',
  samples text[] not null default '{}',
  height int,
  palette boolean not null default false,
  imported int not null default 0,
  version text,
  source_hash text not null,
  last_synced_at timestamptz not null default now()
);

create table library.icons (
  prefix text not null references library.icon_sets (prefix) on delete cascade,
  name text not null,
  body text not null,
  width int not null default 24,
  height int not null default 24,
  primary key (prefix, name)
);
create index icons_name_trgm_idx on library.icons using gin (name extensions.gin_trgm_ops);

create table library.fonts (
  id text primary key,
  family text not null,
  category text,
  subsets text[] not null default '{}',
  weights int[] not null default '{}',
  styles text[] not null default '{}',
  def_subset text,
  variable boolean not null default false,
  license text,
  type text,
  last_modified date,
  source_hash text not null,
  last_synced_at timestamptz not null default now()
);
create index fonts_family_trgm_idx on library.fonts using gin (family extensions.gin_trgm_ops);
create index fonts_category_idx on library.fonts (category);

create table library.colors (
  id bigint generated always as identity primary key,
  name text not null unique,
  hex text not null,
  last_synced_at timestamptz not null default now()
);
create index colors_name_trgm_idx on library.colors using gin (name extensions.gin_trgm_ops);
create index colors_hex_idx on library.colors (hex);

create table library.favorites (
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('resource', 'icon', 'font', 'color')),
  item text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, kind, item)
);

create table library.collections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);
create index collections_user_idx on library.collections (user_id);

create table library.collection_items (
  collection_id uuid not null references library.collections (id) on delete cascade,
  kind text not null check (kind in ('resource', 'icon', 'font', 'color')),
  item text not null,
  added_at timestamptz not null default now(),
  primary key (collection_id, kind, item)
);

create table library.sync_runs (
  id bigint generated always as identity primary key,
  source_id text not null references library.sources (id),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  status text not null default 'running' check (status in ('running', 'ok', 'partial', 'failed')),
  version text,
  inserted int not null default 0,
  updated int not null default 0,
  unchanged int not null default 0,
  removed int not null default 0,
  failed int not null default 0,
  error text
);
create index sync_runs_source_idx on library.sync_runs (source_id, started_at desc);

-- Locked down even if the schema were ever exposed.
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'library' loop
    execute format('alter table library.%I enable row level security', t);
  end loop;
end $$;
grant all on all tables in schema library to service_role;
grant all on all sequences in schema library to service_role;

-- Categories (only populated ones are shown on the site).
insert into library.categories (slug, name, parent, position) values
  ('ui-components', 'UI Components', null, 1),
  ('website-design', 'Website Design', null, 2),
  ('mobile-design', 'Mobile Design', null, 3),
  ('ux-design', 'UX Design', null, 4),
  ('development', 'Development', null, 5),
  ('design-assets', 'Design Assets', null, 6);
insert into library.categories (slug, name, parent, position)
select s.slug, s.name, s.parent, s.pos from (values
  ('buttons','Buttons','ui-components',1),('cards','Cards','ui-components',2),('inputs','Inputs','ui-components',3),
  ('forms','Forms','ui-components',4),('checkboxes','Checkboxes','ui-components',5),('radio-buttons','Radio Buttons','ui-components',6),
  ('toggle-switches','Toggle Switches','ui-components',7),('loaders','Loaders','ui-components',8),('spinners','Spinners','ui-components',9),
  ('navigation-bars','Navigation Bars','ui-components',10),('sidebars','Sidebars','ui-components',11),('footers','Footers','ui-components',12),
  ('modals','Modals','ui-components',13),('tables','Tables','ui-components',14),('dropdowns','Dropdowns','ui-components',15),
  ('tooltips','Tooltips','ui-components',16),('accordion','Accordion','ui-components',17),('tabs','Tabs','ui-components',18),
  ('pricing-cards','Pricing Cards','ui-components',19),('authentication-forms','Authentication Forms','ui-components',20),
  ('notifications','Notifications','ui-components',21),('backgrounds','Backgrounds','ui-components',22),('patterns','Patterns','ui-components',23),
  ('charts','Charts','ui-components',24),('calendars','Calendars','ui-components',25),('component-libraries','Component Libraries','ui-components',26),
  ('other-components','Other Components','ui-components',27),
  ('landing-pages','Landing Pages','website-design',1),('saas','SaaS','website-design',2),('dashboards','Dashboards','website-design',3),
  ('e-commerce','E-commerce','website-design',4),('portfolio','Portfolio','website-design',5),('agency','Agency','website-design',6),
  ('blogs','Blogs','website-design',7),('admin-panels','Admin Panels','website-design',8),('website-templates','Website Templates','website-design',9),
  ('website-sections','Website Sections','website-design',10),
  ('android','Android','mobile-design',1),('ios','iOS','mobile-design',2),('react-native','React Native','mobile-design',3),
  ('onboarding','Onboarding','mobile-design',4),('mobile-authentication','Authentication','mobile-design',5),
  ('mobile-navigation','Mobile Navigation','mobile-design',6),('profile-screens','Profile Screens','mobile-design',7),
  ('mobile-components','Mobile Components','mobile-design',8),
  ('user-flows','User Flows','ux-design',1),('wireframes','Wireframes','ux-design',2),('prototyping','Prototyping','ux-design',3),
  ('ux-research','UX Research','ux-design',4),('accessibility','Accessibility','ux-design',5),('design-systems','Design Systems','ux-design',6),
  ('ux-patterns','UX Patterns','ux-design',7),
  ('react','React','development',1),('nextjs','Next.js','development',2),('vue','Vue.js','development',3),('nuxt','Nuxt.js','development',4),
  ('javascript','JavaScript','development',5),('typescript','TypeScript','development',6),('html','HTML','development',7),('css','CSS','development',8),
  ('tailwind-css','Tailwind CSS','development',9),('animation-libraries','Animation Libraries','development',10),
  ('developer-tools','Developer Tools','development',11),('apis','APIs','development',12),
  ('icons','Icons','design-assets',1),('svg','SVG','design-assets',2),('fonts','Fonts','design-assets',3),('typography','Typography','design-assets',4),
  ('illustrations','Illustrations','design-assets',5),('color-palettes','Color Palettes','design-assets',6),('gradients','Gradients','design-assets',7),
  ('shadows','Shadows','design-assets',8),('asset-backgrounds','Backgrounds','design-assets',9),('design-tokens','Design Tokens','design-assets',10)
) as s(slug, name, parent, pos);
