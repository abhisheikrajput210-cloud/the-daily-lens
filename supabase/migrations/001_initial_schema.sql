-- ============================================================
-- NewsAdda – Initial PostgreSQL Schema & Row Level Security
-- ============================================================

-- Enable UUID extension
create extension if not exists "pgcrypto";

-- 1. SUBJECTS
create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  description text not null default '',
  created_at timestamptz not null default now()
);

-- 2. NEWS_ARTICLES (Fetched from GNews API - private/admin workspace)
create table if not exists public.news_articles (
  id uuid primary key default gen_random_uuid(),
  gnews_article_id text,
  title text not null,
  description text not null default '',
  content_preview text not null default '',
  image_url text,
  source_name text not null default '',
  source_url text not null default '',
  article_url text not null unique,
  published_at timestamptz not null default now(),
  category text not null default 'general',
  country text not null default 'in',
  language text not null default 'en',
  subject_hint text,
  saved_for_later boolean not null default false,
  fetched_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_news_articles_published_at on public.news_articles (published_at desc);
create index if not exists idx_news_articles_category on public.news_articles (category);
create index if not exists idx_news_articles_saved on public.news_articles (saved_for_later);

-- 3. CURRENT_AFFAIRS_NOTES (Independent of GNews API once created)
create table if not exists public.current_affairs_notes (
  id uuid primary key default gen_random_uuid(),
  article_id uuid references public.news_articles(id) on delete set null,
  title text not null,
  news_date date not null,
  subject text not null,
  why_in_news text not null default '',
  news_summary text not null default '',
  important_facts jsonb not null default '[]'::jsonb,
  background text not null default '',
  significance text not null default '',
  challenges text not null default '',
  way_forward text not null default '',
  exam_relevance text not null default '',
  prelims_facts text not null default '',
  mains_perspective text not null default '',
  source_name text not null default '',
  source_url text not null default '',
  source_article_title text not null default '',
  status text not null default 'draft' check (status in ('draft', 'published')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);

create index if not exists idx_notes_status_date on public.current_affairs_notes (status, news_date desc);
create index if not exists idx_notes_subject on public.current_affairs_notes (subject);

-- 4. MONTHLY_COMPILATIONS
create table if not exists public.monthly_compilations (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  month integer not null check (month between 1 and 12),
  year integer not null check (year >= 2020),
  description text not null default '',
  note_ids jsonb not null default '[]'::jsonb,
  status text not null default 'draft' check (status in ('draft', 'published')),
  created_at timestamptz not null default now(),
  published_at timestamptz
);

create index if not exists idx_compilations_year_month on public.monthly_compilations (year desc, month desc);

-- ============================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================

alter table public.subjects enable row level security;
alter table public.news_articles enable row level security;
alter table public.current_affairs_notes enable row level security;
alter table public.monthly_compilations enable row level security;

-- Public read access for subjects
create policy "Public can read subjects"
  on public.subjects for select
  using (true);

create policy "Authenticated admin can manage subjects"
  on public.subjects for all
  to authenticated
  using (true)
  with check (true);

-- News articles: strictly authenticated admin only (never public)
create policy "Authenticated admin can manage news_articles"
  on public.news_articles for all
  to authenticated
  using (true)
  with check (true);

-- Current Affairs Notes: public can read ONLY published notes
create policy "Public can read published notes"
  on public.current_affairs_notes for select
  using (status = 'published');

create policy "Authenticated admin can manage all notes"
  on public.current_affairs_notes for all
  to authenticated
  using (true)
  with check (true);

-- Monthly Compilations: public can read ONLY published compilations
create policy "Public can read published compilations"
  on public.monthly_compilations for select
  using (status = 'published');

create policy "Authenticated admin can manage all compilations"
  on public.monthly_compilations for all
  to authenticated
  using (true)
  with check (true);

-- Seed default UPSC subjects
insert into public.subjects (name, slug, description) values
  ('Polity and Governance', 'polity-and-governance', 'Constitution, Parliament, Supreme Court judgments, bills, acts, and governance reforms.'),
  ('Economy', 'economy', 'RBI monetary policy, inflation, GDP, Union Budget, banking, and economic schemes.'),
  ('Environment', 'environment', 'Climate change, biodiversity, national parks, wildlife conservation, and global conventions.'),
  ('International Relations', 'international-relations', 'India and neighbouring countries, global summits, treaties, and international organizations.'),
  ('Science and Technology', 'science-and-technology', 'ISRO space missions, artificial intelligence, defence technology, and biotechnology.'),
  ('Social Issues', 'social-issues', 'Education, public health, women and children welfare, poverty, and social justice.'),
  ('Geography', 'geography', 'Monsoon, disasters, rivers, agriculture, mineral resources, and physical geography.'),
  ('Art and Culture', 'art-and-culture', 'Heritage sites, historical monuments, classical arts, and GI-tagged cultural traditions.')
on conflict (slug) do nothing;
