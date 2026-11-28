-- ============================================================
-- The Daily Lens – Migration 002: Shared News, User Notes (RLS) & Scheduler Logs
-- Safe to re-run (idempotent)
-- ============================================================

-- 1. Allow public visitors to read shared news_articles
drop policy if exists "Authenticated admin can manage news_articles" on public.news_articles;
drop policy if exists "Public can read shared news_articles" on public.news_articles;
drop policy if exists "Service role or admin can manage news_articles" on public.news_articles;

create policy "Public can read shared news_articles"
  on public.news_articles for select
  using (true);

create policy "Service role or admin can manage news_articles"
  on public.news_articles for all
  to service_role
  using (true)
  with check (true);

-- 2. Personal User Notes table (private per authenticated user)
create table if not exists public.user_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  article_id uuid references public.news_articles(id) on delete set null,
  article_title text,
  article_url text,
  article_source text,
  title text not null,
  subject text not null default 'General',
  news_date date not null default current_date,
  personal_summary text not null default '',
  why_in_news text not null default '',
  important_points text not null default '',
  background text not null default '',
  my_understanding text not null default '',
  exam_relevance text not null default '',
  quick_revision text not null default '',
  additional_notes text not null default '',
  status text not null default 'draft' check (status in ('draft', 'saved')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.user_notes add column if not exists why_in_news text not null default '';
alter table public.user_notes add column if not exists quick_revision text not null default '';

create index if not exists idx_user_notes_user_updated on public.user_notes (user_id, updated_at desc);
create index if not exists idx_user_notes_user_subject on public.user_notes (user_id, subject);
create index if not exists idx_user_notes_user_date on public.user_notes (user_id, news_date desc);

alter table public.user_notes enable row level security;

drop policy if exists "Users can read only their own notes" on public.user_notes;
drop policy if exists "Users can create only their own notes" on public.user_notes;
drop policy if exists "Users can update only their own notes" on public.user_notes;
drop policy if exists "Users can delete only their own notes" on public.user_notes;

create policy "Users can read only their own notes"
  on public.user_notes for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Users can create only their own notes"
  on public.user_notes for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Users can update only their own notes"
  on public.user_notes for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete only their own notes"
  on public.user_notes for delete
  to authenticated
  using (auth.uid() = user_id);

-- 3. Scheduled Fetch Logs (system/admin monitoring)
create table if not exists public.scheduler_logs (
  id uuid primary key default gen_random_uuid(),
  reason text not null,
  status text not null check (status in ('success', 'error')),
  added_count integer not null default 0,
  duplicate_count integer not null default 0,
  requests_made integer not null default 0,
  message text not null default '',
  started_at timestamptz not null default now(),
  completed_at timestamptz not null default now()
);

alter table public.scheduler_logs enable row level security;

drop policy if exists "Service role can manage scheduler_logs" on public.scheduler_logs;

create policy "Service role can manage scheduler_logs"
  on public.scheduler_logs for all
  to service_role
  using (true)
  with check (true);
