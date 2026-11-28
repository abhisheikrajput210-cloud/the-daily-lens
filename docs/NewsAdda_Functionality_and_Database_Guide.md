# NewsAdda — Website Functionality and Database Architecture

> **Project:** NewsAdda (v1.0.0) | **Audience:** Website Owner & Developer | **Status:** Verified from actual source code & schema

---

## 1. Project Overview

**NewsAdda** is a Current Affairs reading and personal exam-note-making web application built for UPSC Civil Services and Indian competitive examination aspirants (*"Read the News. Understand the Issue. Make Better Notes."*).

- **Public Visitors (No Login Required):** Browse today's Indian Standard Time (IST) news on the homepage and News Feed, search all historical news, filter by date or month/year, read published editorial notes, and open original news publisher links.
- **Registered Users (Free Account):** Click **Make My Notes** on any today's or historical news article to open their private **Personal Note Editor** inside **My Study Desk** with the article's title, date, source, and link pre-filled. Users can write, autosave, edit, duplicate, print, export to PDF, and delete their own private notes.
- **Administrator:** Sign in to the **Admin Desk** (`/admin`) to view fetch statistics (total, today's IST, historical), monitor automatic scheduler logs, trigger GNews fetches or topic searches, publish curated editorial notes/compilations, and manage subjects. The admin does **not** manage users' private study notes.
- **Frontend ↔ Backend Connection:** The React frontend sends HTTP JSON requests to `/api/*` endpoints served by Express (`server/app.ts`). In development, Vite proxies `/api` to `http://localhost:5000`. On Vercel, `vercel.json` routes `/api/*` to `api/index.ts`.

---

## 2. Technology Structure

| Layer | Technology Used | Role in NewsAdda |
|---|---|---|
| **Frontend** | React 19, TypeScript, Vite 7, Tailwind CSS 4, React Router 7, Lucide Icons, jsPDF | Renders responsive pages and exports notes to PDF in the browser. |
| **Backend API** | Node.js + Express 5 (`server/app.ts`, `server/index.ts`) | Serves REST APIs, proxies GNews securely, verifies JWT/Supabase tokens, enforces per-user note ownership, and runs cron. |
| **Scheduler** | `node-cron` (`server/scheduler.ts`) | Automatically fetches 50 articles at **6:00 AM IST** and **6:00 PM IST** daily without admin login. |
| **News Source** | GNews API v4 (`server/gnews.ts`) | Supplies live news headlines, descriptions, images, and original URLs (falls back to mock data if no key is set). |
| **Database** | Supabase PostgreSQL (`supabase/migrations/`) + Local JSON fallback (`server/data/store.json`) | Stores news, notes, subjects, compilations, and logs. *(Currently running on `store.json` locally because `SUPABASE_*` env vars are not set in `.env`.)* |
| **Auth** | Users: `bcryptjs` + `jsonwebtoken` (JWT)<br>Admin: Supabase Auth or HMAC Demo Token | Keeps student accounts and personal notes separate from admin access. |
| **Hosting** | GitHub + Vercel (`vercel.json`, `api/index.ts`) | GitHub stores code; Vercel builds `dist/` and runs Express at `/api/index`. *(Live deployment: Needs verification.)* |

---

## 3. Database Structure

### A. News Database (`news_articles`)
- **Stored fields:** `id` (UUID), `gnews_article_id`, `title`, `description`, `content_preview`, `image_url`, `source_name`, `source_url`, `article_url` (**UNIQUE**), `published_at`, `fetched_at`, `category`, `country`, `language`, `subject_hint`, `saved_for_later`, `created_at`.
- **Duplicate prevention:** `article_url` has a `UNIQUE` constraint, and `upsertArticles()` checks existing URLs before inserting.
- **Retention:** Old news is **never deleted**. Historical articles are retrieved via `listStoredArticles()` using IST date matching, month/year filters, or keyword search.

### B. User Database
- **In Supabase Schema:** `user_notes.user_id` references Supabase `auth.users(id)` (`on delete cascade`).
- **In Current Local Mode:** `server/store.ts` stores user accounts in `users[]` inside `store.json` (`id`, `email`, `name`, `password_hash`, `created_at`) using `bcryptjs` + JWT (`server/userAuth.ts`). *(Direct Supabase Auth for regular students is not yet wired in `userAuth.ts`.)*

### C. Personal Notes Database (`user_notes`)
- **Ownership:** Every row has `user_id` (required) and optional `article_id` (`on delete set null`), plus `article_title`, `article_url`, `article_source`.
- **Fields:** `title`, `subject`, `news_date`, `personal_summary`, `why_in_news`, `important_points`, `background`, `my_understanding`, `exam_relevance`, `quick_revision`, `additional_notes`, `status` (`'draft' | 'saved'`), `created_at`, `updated_at`.
- **Protection:** `/api/user/notes*` requires a valid user JWT and filters by `user_id = req.user.userId`. In Supabase, RLS enforces `auth.uid() = user_id`.

### D. Other Tables
- `subjects`: 8 UPSC GS categories (public read).
- `current_affairs_notes`: Admin-published editorial notes (`published` notes are public).
- `monthly_compilations`: Curated monthly PDF bundles.
- `scheduler_logs`: Automatic & manual GNews fetch run logs.

---

## 4. GNews API Functioning

`GNews API → Fetch News (5 sequential pages, max=10) → Express Backend → Deduplicate & Store → Website News Feed`

- **API Key Protection:** `GNEWS_API_KEY` stays strictly server-side in `.env` (`server/gnews.ts`).
- **Automatic Schedule:** `server/scheduler.ts` runs at `30 0 * * *` (**06:00 AM IST**) and `30 12 * * *` (**06:00 PM IST**) in UTC without admin login.
- **Pagination & Quota:** Free plan allows 100 requests/day and max 10 articles/request. `fetchBatch50Articles()` makes 5 sequential requests (`page=1..5`, `max=10`) with a 250ms delay (~10 requests/day for two scheduled runs, reserving ~90 for searches/manual refreshes).
- **Caching & Errors:** 15-minute in-memory cache; failures/rate limits are logged to `scheduler_logs`.

---

## 5. Daily News vs. Historical News

- **Storage vs. Display:** All news stays in the database forever. Only the **display** is filtered.
- **Today's News:** Homepage (`HomePage.tsx`) and default News Feed (`NewsPage.tsx`) pass `todayOnly=true`. The backend converts `published_at` to `Asia/Kolkata` (IST) and returns only articles matching today's IST date.
- **Search & Date Picker:** `/search` and Historical Archive search across **all stored historical news**. Selecting a date with no articles shows *"No news found for this date."* with a button to return to today's news.

---

## 6. User Functionality (Step-by-Step)

1. User opens NewsAdda and reads today's news without logging in.
2. User clicks **Make My Notes** → if not logged in, redirects to `/login?redirect=/study-desk/editor?articleId=...`.
3. After login/signup, JWT is saved in `localStorage` (`newsadda_user_token`).
4. Personal Note Editor opens pre-filled with the article's title, date, source, and link.
5. Changes autosave (1.5s debounce) to `POST /api/user/notes` or `PUT /api/user/notes/:id` under the user's `user_id`.
6. After logout and re-login, **My Study Desk** (`/study-desk`) loads only that user's saved notes.

---

## 7. Admin Functionality

- **Implemented:** Admin Login (`/admin/login`), Admin Dashboard (`/admin`) with Total/Today/Historical counts, GNews fetch controls, Historical/Today scope filters, Published Notes/Compilations/Subjects management, and Scheduler Logs monitoring.
- **Not Implemented:** User Management (Admin cannot view, edit, or delete registered user accounts or their private study notes).

---

## 8. Website Deployment

- **GitHub:** Stores code (`.env` is gitignored).
- **Vercel:** Builds `dist/` via `vite build` and routes `/api/*` to `api/index.ts` via `vercel.json`.
- **Supabase:** Hosts PostgreSQL + RLS once `SUPABASE_*` env vars are added.
- **Serverless Cron Note:** `node-cron` works on a persistent Node server (`server/index.ts`). On Vercel Serverless Functions, use **Vercel Cron** or **Supabase `pg_cron`** for the 6 AM / 6 PM IST schedule.

---

## 9. Storage and Future Growth

- `news_articles` grows by ~50–100 unique articles/day; `users` and `user_notes` grow with active users.
- Check actual database size, row counts, and egress in **Supabase Dashboard → Settings → Usage**, and check GNews daily requests in **Admin Desk**.

---

## 10. Security & Pre-Launch Checklist

- **Protected:** `GNEWS_API_KEY` is server-side only; `user_notes` enforces `user_id` isolation in Express and `auth.uid() = user_id` RLS in `002_user_notes_and_scheduler.sql`.
- **Needs Action Before Public Launch:**
  1. Set a strong `USER_JWT_SECRET` in `.env` / Vercel (currently using dev fallback).
  2. Configure `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `VITE_SUPABASE_*`, and run `001_initial_schema.sql` + `002_user_notes_and_scheduler.sql`.
  3. Tighten `001_initial_schema.sql` `to authenticated` admin policies before enabling Supabase Auth for public students.
  4. Wire `createUser`/`getUserByEmail` in `store.ts` to Supabase Auth or a Supabase `users` table for multi-user serverless production.
