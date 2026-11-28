import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { requireAdmin, signDemoToken, type AuthenticatedRequest } from './auth.js';
import { requireUser, optionalUser, signUserToken, hashPassword, comparePassword, type UserRequest } from './userAuth.js';
import {
  fetchBatch50Articles,
  fetchFromGNewsTopHeadlines,
  getQuotaStatus,
  searchGNewsArticles,
} from './gnews.js';
import {
  createCompilation,
  createNote,
  createSubject,
  deleteCompilation,
  deleteNote,
  getArticleById,
  getCompilationWithNotes,
  getNoteById,
  isSupabaseMode,
  listCompilations,
  listNotes,
  listStoredArticles,
  getCurrentISTDateString,
  toISTDateString,
  listSubjects,
  toggleArticleSaved,
  updateCompilation,
  updateNote,
  upsertArticles,
  createUser,
  getUserByEmail,
  registerSupabaseUser,
  loginSupabaseUser,
  createUserNote,
  listUserNotes,
  getUserNoteById,
  updateUserNote,
  deleteUserNote,
  getSchedulerLogs,
} from './store.js';
import { generateNoteDraft } from './ai.js';
import { runScheduledFetch } from './scheduler.js';

export function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  // ============================================================
  // HEALTH
  // ============================================================
  app.get('/api/health', (_req, res) => {
    const quota = getQuotaStatus();
    res.json({
      ok: true,
      mode: isSupabaseMode() ? 'supabase' : 'local',
      gnewsMode: quota.mode,
    });
  });

  // ============================================================
  // AUTH
  // ============================================================
  app.post('/api/auth/demo-login', (req, res) => {
    if (isSupabaseMode()) {
      res.status(400).json({ error: 'Supabase Auth is active. Please sign in via Supabase.' });
      return;
    }
    const { email, password } = req.body as { email?: string; password?: string };
    const expectedEmail = process.env.ADMIN_DEMO_EMAIL || 'admin@newsadda.in';
    const expectedPassword = process.env.ADMIN_DEMO_PASSWORD || 'newsadda-admin';

    if (email?.trim() !== expectedEmail || password !== expectedPassword) {
      res.status(401).json({ error: 'Invalid admin email or password.' });
      return;
    }

    const token = signDemoToken(expectedEmail);
    res.json({ token, user: { email: expectedEmail, role: 'admin' } });
  });

  app.get('/api/auth/me', requireAdmin, (req: AuthenticatedRequest, res) => {
    res.json({
      authenticated: true,
      email: req.adminUser?.email,
      mode: req.adminUser?.mode,
    });
  });

  // ============================================================
  // PUBLIC READ ENDPOINTS (Published content only)
  // ============================================================
  app.get('/api/subjects', async (_req, res) => {
    try {
      const subjects = await listSubjects();
      res.json({ subjects });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.get('/api/notes', async (req, res) => {
    try {
      const { q, subject, date, month, year, source, page = '1', limit = '12' } = req.query as Record<
        string,
        string | undefined
      >;
      const all = await listNotes({
        publicOnly: true,
        q,
        subject,
        date,
        month: month ? Number(month) : undefined,
        year: year ? Number(year) : undefined,
        source,
      });

      const pageNum = Math.max(1, Number(page) || 1);
      const limitNum = Math.min(50, Math.max(1, Number(limit) || 12));
      const total = all.length;
      const totalPages = Math.max(1, Math.ceil(total / limitNum));
      const start = (pageNum - 1) * limitNum;
      const notes = all.slice(start, start + limitNum);

      res.json({ notes, total, page: pageNum, totalPages });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.get('/api/notes/:id', async (req, res) => {
    try {
      const note = await getNoteById(req.params.id, true);
      if (!note) {
        res.status(404).json({ error: 'Published note not found.' });
        return;
      }
      const sameSubject = await listNotes({ publicOnly: true, subject: note.subject });
      const related = sameSubject.filter((n) => n.id !== note.id).slice(0, 3);
      res.json({ note, related });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.get('/api/compilations', async (_req, res) => {
    try {
      const compilations = await listCompilations(true);
      res.json({ compilations });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.get('/api/compilations/:id', async (req, res) => {
    try {
      const compilation = await getCompilationWithNotes(req.params.id, true);
      if (!compilation) {
        res.status(404).json({ error: 'Published compilation not found.' });
        return;
      }
      res.json({ compilation });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // ============================================================
  // ADMIN: GNEWS COLLECTION & ARTICLES
  // ============================================================
  app.get('/api/news/quota', requireAdmin, (_req, res) => {
    res.json(getQuotaStatus());
  });

  app.get('/api/news/articles', requireAdmin, async (req, res) => {
    try {
      const { q, category, subject, date, country, source, savedOnly, scope } = req.query as Record<
        string,
        string | undefined
      >;
      const allStored = await listStoredArticles({});
      const istToday = getCurrentISTDateString();
      const todayCount = allStored.filter((a) => toISTDateString(a.published_at) === istToday).length;
      const historicalCount = allStored.length - todayCount;

      const articles = await listStoredArticles({
        q,
        category,
        subject,
        date,
        country,
        source,
        savedOnly: savedOnly === 'true',
        scope: scope === 'today' || scope === 'historical' ? scope : 'all',
      });
      res.json({
        articles,
        stats: {
          total: allStored.length,
          todayCount,
          historicalCount,
          istToday,
        },
      });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.get('/api/news/articles/:id', requireAdmin, async (req, res) => {
    try {
      const article = await getArticleById(String(req.params.id));
      if (!article) {
        res.status(404).json({ error: 'Article not found.' });
        return;
      }
      res.json({ article });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.post('/api/news/top-headlines', requireAdmin, async (req, res) => {
    try {
      const { country, category, lang, max, refresh } = req.body || {};
      const fetched = await fetchFromGNewsTopHeadlines({ country, category, lang, max, refresh });
      const stored = await upsertArticles(fetched.articles);
      res.json({
        articles: stored.articles,
        addedCount: stored.addedCount,
        duplicateCount: stored.duplicateCount,
        cached: fetched.cached,
        quota: getQuotaStatus(),
      });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.post('/api/news/fetch-batch-50', requireAdmin, async (req, res) => {
    try {
      const refresh = Boolean(req.body?.refresh);
      const batch = await fetchBatch50Articles(refresh);
      const stored = await upsertArticles(batch.articles);
      res.json({
        articles: stored.articles,
        addedCount: stored.addedCount,
        duplicateCount: stored.duplicateCount,
        requestsMade: batch.requestsMade,
        quota: getQuotaStatus(),
      });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.post('/api/news/search', requireAdmin, async (req, res) => {
    try {
      const { q, country, lang, from, to, sortby, max, page, subjectHint, refresh } = req.body || {};
      const fetched = await searchGNewsArticles({
        q: String(q || ''),
        country,
        lang,
        from,
        to,
        sortby,
        max,
        page,
        subjectHint,
        refresh,
      });
      const stored = await upsertArticles(fetched.articles);
      res.json({
        articles: stored.articles,
        addedCount: stored.addedCount,
        duplicateCount: stored.duplicateCount,
        cached: fetched.cached,
        quota: getQuotaStatus(),
      });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.patch('/api/news/articles/:id/save', requireAdmin, async (req, res) => {
    try {
      const saved = Boolean(req.body?.saved);
      const article = await toggleArticleSaved(String(req.params.id), saved);
      res.json({ article });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // ============================================================
  // ADMIN: NOTES CRUD & AI DRAFT
  // ============================================================
  app.get('/api/admin/notes', requireAdmin, async (req, res) => {
    try {
      const { status, subject, q } = req.query as Record<string, string | undefined>;
      const notes = await listNotes({ publicOnly: false, status, subject, q });
      res.json({ notes });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.get('/api/admin/notes/:id', requireAdmin, async (req, res) => {
    try {
      const note = await getNoteById(String(req.params.id), false);
      if (!note) {
        res.status(404).json({ error: 'Note not found.' });
        return;
      }
      res.json({ note });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.post('/api/admin/notes', requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.body?.title?.trim()) {
        res.status(400).json({ error: 'Note title is required.' });
        return;
      }
      const note = await createNote(req.body, req.adminUser?.id);
      res.status(201).json({ note });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.put('/api/admin/notes/:id', requireAdmin, async (req, res) => {
    try {
      const note = await updateNote(String(req.params.id), req.body);
      res.json({ note });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.delete('/api/admin/notes/:id', requireAdmin, async (req, res) => {
    try {
      await deleteNote(String(req.params.id));
      res.json({ deleted: true });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.post('/api/ai/generate-note', requireAdmin, async (req, res) => {
    try {
      const { title, description, content_preview, source_name, source_url, published_at, subject_hint } =
        req.body || {};
      if (!title) {
        res.status(400).json({ error: 'Article title is required to generate a draft.' });
        return;
      }
      const result = await generateNoteDraft({
        title,
        description: description || '',
        content_preview,
        source_name: source_name || '',
        source_url: source_url || '',
        published_at: published_at || new Date().toISOString(),
        subject_hint,
      });
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // ============================================================
  // ADMIN: SUBJECTS & COMPILATIONS
  // ============================================================
  app.post('/api/admin/subjects', requireAdmin, async (req, res) => {
    try {
      const { name, slug, description } = req.body || {};
      if (!name?.trim()) {
        res.status(400).json({ error: 'Subject name is required.' });
        return;
      }
      const finalSlug =
        slug?.trim() ||
        name
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '');
      const subject = await createSubject({
        name: name.trim(),
        slug: finalSlug,
        description: description || '',
      });
      res.status(201).json({ subject });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.get('/api/admin/compilations', requireAdmin, async (_req, res) => {
    try {
      const compilations = await listCompilations(false);
      res.json({ compilations });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.post('/api/admin/compilations', requireAdmin, async (req, res) => {
    try {
      const { title, month, year, description, note_ids, status } = req.body || {};
      if (!title?.trim()) {
        res.status(400).json({ error: 'Compilation title is required.' });
        return;
      }
      const compilation = await createCompilation({
        title,
        month: Number(month) || new Date().getMonth() + 1,
        year: Number(year) || new Date().getFullYear(),
        description: description || '',
        note_ids: Array.isArray(note_ids) ? note_ids : [],
        status: status === 'published' ? 'published' : 'draft',
      });
      res.status(201).json({ compilation });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.put('/api/admin/compilations/:id', requireAdmin, async (req, res) => {
    try {
      const compilation = await updateCompilation(String(req.params.id), req.body);
      res.json({ compilation });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.delete('/api/admin/compilations/:id', requireAdmin, async (req, res) => {
    try {
      await deleteCompilation(String(req.params.id));
      res.json({ deleted: true });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // ============================================================
  // USER AUTH (public registration & login)
  // ============================================================
  app.post('/api/user/register', async (req, res) => {
    try {
      const { email, name, password } = req.body as { email?: string; name?: string; password?: string };
      if (!email?.trim() || !name?.trim() || !password) {
        res.status(400).json({ error: 'Email, name, and password are required.' });
        return;
      }
      if (password.length < 6) {
        res.status(400).json({ error: 'Password must be at least 6 characters.' });
        return;
      }
      const cleanEmail = email.trim().toLowerCase();
      const cleanName = name.trim();

      if (isSupabaseMode()) {
        const user = await registerSupabaseUser(cleanName, cleanEmail, password);
        const token = signUserToken({ userId: user.id, email: user.email, name: user.name });
        res.status(201).json({ token, user });
        return;
      }

      const existing = await getUserByEmail(cleanEmail);
      if (existing) {
        res.status(409).json({ error: 'An account with this email already exists.' });
        return;
      }
      const password_hash = await hashPassword(password);
      const user = await createUser({ email: cleanEmail, name: cleanName, password_hash });
      const token = signUserToken({ userId: user.id, email: user.email, name: user.name });
      res.status(201).json({ token, user: { id: user.id, email: user.email, name: user.name } });
    } catch (err) {
      const msg = (err as Error).message;
      res.status(msg.includes('already exists') ? 409 : 400).json({ error: msg });
    }
  });

  app.post('/api/user/login', async (req, res) => {
    try {
      const { email, password } = req.body as { email?: string; password?: string };
      if (!email?.trim() || !password) {
        res.status(400).json({ error: 'Email and password are required.' });
        return;
      }
      const cleanEmail = email.trim().toLowerCase();

      if (isSupabaseMode()) {
        const user = await loginSupabaseUser(cleanEmail, password);
        const token = signUserToken({ userId: user.id, email: user.email, name: user.name });
        res.json({ token, user });
        return;
      }

      const user = await getUserByEmail(cleanEmail);
      if (!user) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }
      const valid = await comparePassword(password, user.password_hash);
      if (!valid) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }
      const token = signUserToken({ userId: user.id, email: user.email, name: user.name });
      res.json({ token, user: { id: user.id, email: user.email, name: user.name } });
    } catch (err) {
      res.status(401).json({ error: (err as Error).message });
    }
  });

  app.get('/api/user/me', requireUser as any, (req: UserRequest, res) => {
    res.json({ user: req.user });
  });

  // ============================================================
  // PUBLIC NEWS ARTICLES (visible without login)
  // ============================================================
  app.get('/api/news/public', async (req, res) => {
    try {
      const {
        q,
        subject,
        date,
        month,
        year,
        source,
        todayOnly,
        page = '1',
        limit = '20',
      } = req.query as Record<string, string | undefined>;
      const all = await listStoredArticles({
        q,
        subject,
        date,
        month: month ? Number(month) : undefined,
        year: year ? Number(year) : undefined,
        source,
        todayOnly: todayOnly === 'true',
      });
      const pageNum = Math.max(1, Number(page) || 1);
      const limitNum = Math.min(50, Math.max(1, Number(limit) || 20));
      const total = all.length;
      const totalPages = Math.max(1, Math.ceil(total / limitNum));
      const articles = all.slice((pageNum - 1) * limitNum, pageNum * limitNum);
      res.json({
        articles,
        total,
        page: pageNum,
        totalPages,
        istToday: getCurrentISTDateString(),
      });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.get('/api/news/public/:id', async (req, res) => {
    try {
      const article = await getArticleById(String(req.params.id));
      if (!article) {
        res.status(404).json({ error: 'Article not found.' });
        return;
      }
      res.json({ article });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // ============================================================
  // USER NOTES (personal, private â€” requires user login)
  // ============================================================
  app.get('/api/user/notes', requireUser as any, async (req: UserRequest, res) => {
    try {
      const { q, subject, status, date } = req.query as Record<string, string>;
      const notes = await listUserNotes(req.user!.userId, { q, subject, status, date });
      res.json({ notes });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.post('/api/user/notes', requireUser as any, async (req: UserRequest, res) => {
    try {
      if (!req.body?.title?.trim()) {
        res.status(400).json({ error: 'Note title is required.' });
        return;
      }
      const note = await createUserNote(req.user!.userId, req.body);
      res.status(201).json({ note });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.get('/api/user/notes/:id', requireUser as any, async (req: UserRequest, res) => {
    try {
      const note = await getUserNoteById(String(req.params.id), req.user!.userId);
      if (!note) {
        res.status(404).json({ error: 'Note not found.' });
        return;
      }
      res.json({ note });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.put('/api/user/notes/:id', requireUser as any, async (req: UserRequest, res) => {
    try {
      const note = await updateUserNote(String(req.params.id), req.user!.userId, req.body);
      res.json({ note });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.delete('/api/user/notes/:id', requireUser as any, async (req: UserRequest, res) => {
    try {
      await deleteUserNote(String(req.params.id), req.user!.userId);
      res.json({ deleted: true });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // ============================================================
  // SCHEDULER STATUS (admin only)
  // ============================================================
  app.get('/api/admin/scheduler/logs', requireAdmin, async (_req, res) => {
    try {
      const logs = await getSchedulerLogs();
      res.json({ logs });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.post('/api/admin/scheduler/run', requireAdmin, async (_req, res) => {
    try {
      void runScheduledFetch('manual-trigger');
      res.json({ message: 'Fetch started in background.' });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // ============================================================
  // VERCEL CRON ENDPOINTS (6:00 AM IST & 6:00 PM IST)
  // ============================================================
  const handleVercelCron = async (req: express.Request, res: express.Response, label: string) => {
    const cronSecret = process.env.CRON_SECRET?.trim();
    if (cronSecret && req.headers.authorization !== `Bearer ${cronSecret}`) {
      res.status(401).json({ error: 'Unauthorized cron request.' });
      return;
    }
    try {
      await runScheduledFetch(label);
      res.json({ ok: true, label });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  };

  app.get('/api/cron/fetch-news', (req, res) => handleVercelCron(req, res, 'vercel-cron-06:00-IST'));
  app.get('/api/cron/fetch-news-evening', (req, res) => handleVercelCron(req, res, 'vercel-cron-18:00-IST'));

  return app;
}
