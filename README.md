# NewsAdda – Current Affairs & Exam Notes

> **"Read the News. Understand the Issue. Make Better Notes."**

NewsAdda is a free, open-access Current Affairs **News-to-Notes** platform built for UPSC Civil Services and Indian competitive examination preparation.

## Core Workflow

1. **Collect News**: Fetch headlines and topic-specific news via the server-side GNews API v4 proxy (with 15-minute caching, 100 req/day quota tracking, duplicate URL detection, and automatic Mock News fallback when no API key is configured).
2. **Filter & Read**: Filter by date, keyword, subject, category, country, or source. Read the API preview with a clear reminder to open the original publisher's article for full reporting.
3. **Make Current Affairs Notes**: Transfer article metadata into the structured 12-section UPSC Note Editor (with optional AI draft assistance via Gemini or deterministic template fallback).
4. **Save & Publish**: Save drafts privately or publish notes to the public website. Notes are stored independently in PostgreSQL so they remain accessible even if the GNews API is unavailable.
5. **Revise & Export**: Students can read notes by date, subject, search keywords, browse Monthly Compilations, and export single notes or monthly digests as clean PDFs.

## Tech Stack

- **Frontend**: React, TypeScript, Vite, Tailwind CSS, Lucide Icons, jsPDF
- **Backend**: Node.js, Express (with Vercel Serverless entry at `api/index.ts`)
- **Database & Auth**: Supabase PostgreSQL + Supabase Auth with Row Level Security (automatic local JSON fallback for zero-config development)
- **News Provider**: GNews API v4 (`top-headlines` & `search`)

## Local Setup

```bash
npm install
cp .env.example .env
npm run dev
```

- Frontend runs at `http://localhost:5173`
- Backend API runs at `http://localhost:5000`

### Running Without API Keys (Demo / Mock Mode)
If `GNEWS_API_KEY` or `SUPABASE_*` variables are left empty in `.env`:
- **GNews Proxy** automatically serves realistic Indian Current Affairs mock articles.
- **Database** uses a local JSON store (`server/data/store.json`) pre-seeded with sample notes and a monthly compilation.
- **Admin Login** accepts the local demo credentials (`admin@newsadda.in` / `newsadda-admin`).

## Supabase Setup (Production)

1. Create a free project at [supabase.com](https://supabase.com).
2. Run the SQL migration in `supabase/migrations/001_initial_schema.sql` inside the Supabase SQL Editor.
3. Create an admin user in **Authentication → Users**.
4. Add `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `VITE_SUPABASE_URL`, and `VITE_SUPABASE_ANON_KEY` to `.env` (and Vercel Environment Variables). Never expose `SUPABASE_SERVICE_ROLE_KEY` or `GNEWS_API_KEY` in `VITE_*` variables.

## Deployment to Vercel

1. Push this repository to GitHub (`.env` is gitignored).
2. Import the repository in [Vercel](https://vercel.com).
3. Configure the environment variables from `.env.example` in Vercel Project Settings.
4. Deploy (`vercel.json` routes `/api/*` to `api/index.ts` and SPA routes to `index.html`).
