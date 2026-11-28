import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import type {
  CurrentAffairsNote,
  MonthlyCompilation,
  NewsArticle,
  Subject,
} from '../shared/types.js';
import { SEED_COMPILATIONS, SEED_NOTES, SEED_SUBJECTS } from './mockData.js';
import { inferSubjectHint } from '../shared/topics.js';

export interface User {
  id: string;
  email: string;
  name: string;
  password_hash: string;
  created_at: string;
}

export interface UserNote {
  id: string;
  user_id: string;
  article_id?: string | null;
  article_title?: string | null;
  article_url?: string | null;
  article_source?: string | null;
  title: string;
  subject: string;
  news_date: string;
  personal_summary: string;
  important_points: string;
  background: string;
  my_understanding: string;
  exam_relevance: string;
  additional_notes: string;
  status: 'draft' | 'saved';
  created_at: string;
  updated_at: string;
}

export interface SchedulerLog {
  id: string;
  reason: string;
  status: 'success' | 'error';
  addedCount: number;
  duplicateCount: number;
  requestsMade: number;
  message: string;
  startedAt: string;
  completedAt: string;
}

interface LocalStoreData {
  subjects: Subject[];
  articles: NewsArticle[];
  notes: CurrentAffairsNote[];
  compilations: MonthlyCompilation[];
  users: User[];
  user_notes: UserNote[];
  scheduler_logs: SchedulerLog[];
}

const DATA_FILE = path.resolve(process.cwd(), 'server/data/store.json');

const istDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function getCurrentISTDateString(): string {
  return istDateFormatter.format(new Date());
}

export function toISTDateString(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return istDateFormatter.format(d);
}

function getSupabaseAdmin(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, { auth: { persistSession: false } });
}

export function isSupabaseMode(): boolean {
  return Boolean(process.env.SUPABASE_URL?.trim() && process.env.SUPABASE_SERVICE_ROLE_KEY?.trim());
}

function loadLocalStore(): LocalStoreData {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      return JSON.parse(raw) as LocalStoreData;
    }
  } catch (err) {
    console.warn('Could not read local store, re-seeding:', err);
  }
  const initial: LocalStoreData = {
    subjects: [...SEED_SUBJECTS],
    articles: [],
    notes: [...SEED_NOTES],
    compilations: [...SEED_COMPILATIONS],
    users: [],
    user_notes: [],
    scheduler_logs: [],
  };
  saveLocalStore(initial);
  return initial;
}

function saveLocalStore(data: LocalStoreData): void {
  const dir = path.dirname(DATA_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf-8');
}

// ============================================================
// SUBJECTS
// ============================================================

export async function listSubjects(): Promise<Subject[]> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb.from('subjects').select('*').order('name');
    if (error) throw new Error(error.message);
    return (data || []) as Subject[];
  }
  return loadLocalStore().subjects;
}

export async function createSubject(input: {
  name: string;
  slug: string;
  description: string;
}): Promise<Subject> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb.from('subjects').insert(input).select().single();
    if (error) throw new Error(error.message);
    return data as Subject;
  }
  const store = loadLocalStore();
  if (store.subjects.some((s) => s.slug === input.slug)) {
    throw new Error('Subject with this slug already exists.');
  }
  const created: Subject = { id: crypto.randomUUID(), ...input };
  store.subjects.push(created);
  saveLocalStore(store);
  return created;
}

// ============================================================
// NEWS ARTICLES
// ============================================================

export async function upsertArticles(
  incoming: Omit<NewsArticle, 'id' | 'fetched_at' | 'created_at'>[]
): Promise<{ articles: NewsArticle[]; addedCount: number; duplicateCount: number }> {
  const now = new Date().toISOString();
  const sb = getSupabaseAdmin();

  if (sb) {
    const urls = incoming.map((a) => a.article_url);
    const { data: existingRows } = await sb
      .from('news_articles')
      .select('article_url')
      .in('article_url', urls);

    const existingSet = new Set((existingRows || []).map((r) => r.article_url as string));
    const toInsert = incoming
      .filter((a) => !existingSet.has(a.article_url))
      .map((a) => ({ ...a, fetched_at: now }));

    if (toInsert.length > 0) {
      const { error } = await sb.from('news_articles').insert(toInsert);
      if (error) throw new Error(error.message);
    }

    const { data: allRows, error: fetchErr } = await sb
      .from('news_articles')
      .select('*')
      .in('article_url', urls)
      .order('published_at', { ascending: false });
    if (fetchErr) throw new Error(fetchErr.message);

    return {
      articles: (allRows || []) as NewsArticle[],
      addedCount: toInsert.length,
      duplicateCount: incoming.length - toInsert.length,
    };
  }

  const store = loadLocalStore();
  const existingUrls = new Set(store.articles.map((a) => a.article_url));
  let addedCount = 0;
  let duplicateCount = 0;

  for (const item of incoming) {
    if (existingUrls.has(item.article_url)) {
      duplicateCount += 1;
      continue;
    }
    const created: NewsArticle = {
      ...item,
      id: crypto.randomUUID(),
      fetched_at: now,
      created_at: now,
    };
    store.articles.unshift(created);
    existingUrls.add(item.article_url);
    addedCount += 1;
  }

  saveLocalStore(store);
  const incomingUrlSet = new Set(incoming.map((a) => a.article_url));
  const matched = store.articles.filter((a) => incomingUrlSet.has(a.article_url));
  return { articles: matched, addedCount, duplicateCount };
}

export async function listStoredArticles(filters: {
  q?: string;
  category?: string;
  subject?: string;
  date?: string;
  month?: number;
  year?: number;
  todayOnly?: boolean;
  scope?: 'all' | 'today' | 'historical';
  country?: string;
  source?: string;
  savedOnly?: boolean;
}): Promise<NewsArticle[]> {
  const sb = getSupabaseAdmin();
  let items: NewsArticle[] = [];

  if (sb) {
    const { data, error } = await sb
      .from('news_articles')
      .select('*')
      .order('published_at', { ascending: false })
      .limit(1000);
    if (error) throw new Error(error.message);
    items = (data || []) as NewsArticle[];
  } else {
    items = [...loadLocalStore().articles].sort((a, b) =>
      b.published_at.localeCompare(a.published_at)
    );
  }

  const istToday = getCurrentISTDateString();

  return items
    .map((a) => ({
      ...a,
      subject_hint: a.subject_hint || inferSubjectHint(a.title, a.description),
    }))
    .filter((a) => {
    const pubIstDate = toISTDateString(a.published_at);

    if (filters.todayOnly && pubIstDate !== istToday) return false;
    if (filters.scope === 'today' && pubIstDate !== istToday) return false;
    if (filters.scope === 'historical' && pubIstDate >= istToday) return false;

    if (filters.savedOnly && !a.saved_for_later) return false;
    if (filters.category && filters.category !== 'all' && a.category !== filters.category) return false;
    if (filters.subject && filters.subject !== 'all' && a.subject_hint?.toLowerCase() !== filters.subject.toLowerCase()) return false;
    if (filters.country && filters.country !== 'all' && a.country !== filters.country) return false;
    if (filters.source && !a.source_name.toLowerCase().includes(filters.source.toLowerCase())) return false;
    if (filters.date && pubIstDate !== filters.date) return false;
    if (filters.year && !pubIstDate.startsWith(String(filters.year))) return false;
    if (filters.month) {
      const mStr = String(filters.month).padStart(2, '0');
      if (pubIstDate.slice(5, 7) !== mStr) return false;
    }
    if (filters.q) {
      const q = filters.q.toLowerCase();
      const hay = `${a.title} ${a.description} ${a.source_name} ${a.subject_hint || ''} ${a.category || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export async function getArticleById(id: string): Promise<NewsArticle | null> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb.from('news_articles').select('*').eq('id', id).maybeSingle();
    if (error) throw new Error(error.message);
    return (data as NewsArticle) || null;
  }
  return loadLocalStore().articles.find((a) => a.id === id) || null;
}

export async function toggleArticleSaved(id: string, saved: boolean): Promise<NewsArticle> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb
      .from('news_articles')
      .update({ saved_for_later: saved })
      .eq('id', id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as NewsArticle;
  }
  const store = loadLocalStore();
  const idx = store.articles.findIndex((a) => a.id === id);
  if (idx === -1) throw new Error('Article not found');
  store.articles[idx].saved_for_later = saved;
  saveLocalStore(store);
  return store.articles[idx];
}

// ============================================================
// CURRENT AFFAIRS NOTES
// ============================================================

export async function listNotes(filters: {
  publicOnly?: boolean;
  status?: string;
  subject?: string;
  q?: string;
  date?: string;
  month?: number;
  year?: number;
  source?: string;
}): Promise<CurrentAffairsNote[]> {
  const sb = getSupabaseAdmin();
  let items: CurrentAffairsNote[] = [];

  if (sb) {
    let query = sb.from('current_affairs_notes').select('*').order('news_date', { ascending: false });
    if (filters.publicOnly) {
      query = query.eq('status', 'published');
    }
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    items = (data || []) as CurrentAffairsNote[];
  } else {
    items = [...loadLocalStore().notes].sort((a, b) => b.news_date.localeCompare(a.news_date));
  }

  return items.filter((n) => {
    if (filters.publicOnly && n.status !== 'published') return false;
    if (filters.status && filters.status !== 'all' && n.status !== filters.status) return false;
    if (filters.subject && filters.subject !== 'all' && n.subject.toLowerCase() !== filters.subject.toLowerCase()) {
      return false;
    }
    if (filters.date && n.news_date !== filters.date) return false;
    if (filters.year && !n.news_date.startsWith(String(filters.year))) return false;
    if (filters.month) {
      const mStr = String(filters.month).padStart(2, '0');
      if (n.news_date.slice(5, 7) !== mStr) return false;
    }
    if (filters.source && !n.source_name.toLowerCase().includes(filters.source.toLowerCase())) return false;
    if (filters.q) {
      const q = filters.q.toLowerCase();
      const hay = `${n.title} ${n.subject} ${n.why_in_news} ${n.news_summary} ${n.important_facts.join(' ')} ${n.source_name}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export async function getNoteById(id: string, publicOnly = false): Promise<CurrentAffairsNote | null> {
  const sb = getSupabaseAdmin();
  if (sb) {
    let query = sb.from('current_affairs_notes').select('*').eq('id', id);
    if (publicOnly) query = query.eq('status', 'published');
    const { data, error } = await query.maybeSingle();
    if (error) throw new Error(error.message);
    return (data as CurrentAffairsNote) || null;
  }
  const found = loadLocalStore().notes.find((n) => n.id === id) || null;
  if (publicOnly && found && found.status !== 'published') return null;
  return found;
}

export async function createNote(
  payload: Partial<CurrentAffairsNote>,
  adminUserId?: string | null
): Promise<CurrentAffairsNote> {
  const now = new Date().toISOString();
  const status = payload.status === 'published' ? 'published' : 'draft';
  const noteData = {
    article_id: payload.article_id || null,
    title: (payload.title || 'Untitled Note').trim(),
    news_date: payload.news_date || now.slice(0, 10),
    subject: payload.subject || 'Polity and Governance',
    why_in_news: payload.why_in_news || '',
    news_summary: payload.news_summary || '',
    important_facts: Array.isArray(payload.important_facts) ? payload.important_facts : [],
    background: payload.background || '',
    significance: payload.significance || '',
    challenges: payload.challenges || '',
    way_forward: payload.way_forward || '',
    exam_relevance: payload.exam_relevance || '',
    prelims_facts: payload.prelims_facts || '',
    mains_perspective: payload.mains_perspective || '',
    source_name: payload.source_name || '',
    source_url: payload.source_url || '',
    source_article_title: payload.source_article_title || '',
    status,
    created_by: adminUserId || null,
    published_at: status === 'published' ? now : null,
  };

  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb.from('current_affairs_notes').insert(noteData).select().single();
    if (error) throw new Error(error.message);
    return data as CurrentAffairsNote;
  }

  const store = loadLocalStore();
  const created: CurrentAffairsNote = {
    ...noteData,
    id: crypto.randomUUID(),
    created_at: now,
    updated_at: now,
  };
  store.notes.unshift(created);
  saveLocalStore(store);
  return created;
}

export async function updateNote(
  id: string,
  payload: Partial<CurrentAffairsNote>
): Promise<CurrentAffairsNote> {
  const now = new Date().toISOString();
  const sb = getSupabaseAdmin();

  if (sb) {
    const existing = await getNoteById(id, false);
    if (!existing) throw new Error('Note not found');
    const nextStatus = payload.status ?? existing.status;
    const updateData = {
      ...payload,
      status: nextStatus,
      updated_at: now,
      published_at:
        nextStatus === 'published'
          ? existing.published_at || now
          : null,
    };
    delete updateData.id;
    delete updateData.created_at;

    const { data, error } = await sb
      .from('current_affairs_notes')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as CurrentAffairsNote;
  }

  const store = loadLocalStore();
  const idx = store.notes.findIndex((n) => n.id === id);
  if (idx === -1) throw new Error('Note not found');
  const existing = store.notes[idx];
  const nextStatus = payload.status ?? existing.status;
  const updated: CurrentAffairsNote = {
    ...existing,
    ...payload,
    id: existing.id,
    created_at: existing.created_at,
    status: nextStatus,
    updated_at: now,
    published_at: nextStatus === 'published' ? existing.published_at || now : null,
  };
  store.notes[idx] = updated;
  saveLocalStore(store);
  return updated;
}

export async function deleteNote(id: string): Promise<void> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { error } = await sb.from('current_affairs_notes').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return;
  }
  const store = loadLocalStore();
  store.notes = store.notes.filter((n) => n.id !== id);
  saveLocalStore(store);
}

// ============================================================
// MONTHLY COMPILATIONS
// ============================================================

export async function listCompilations(publicOnly = false): Promise<MonthlyCompilation[]> {
  const sb = getSupabaseAdmin();
  let comps: MonthlyCompilation[] = [];

  if (sb) {
    let query = sb
      .from('monthly_compilations')
      .select('*')
      .order('year', { ascending: false })
      .order('month', { ascending: false });
    if (publicOnly) query = query.eq('status', 'published');
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    comps = (data || []) as MonthlyCompilation[];
  } else {
    comps = [...loadLocalStore().compilations]
      .filter((c) => (!publicOnly ? true : c.status === 'published'))
      .sort((a, b) => b.year - a.year || b.month - a.month);
  }
  return comps;
}

export async function getCompilationWithNotes(
  id: string,
  publicOnly = false
): Promise<MonthlyCompilation | null> {
  const sb = getSupabaseAdmin();
  let comp: MonthlyCompilation | null = null;

  if (sb) {
    let query = sb.from('monthly_compilations').select('*').eq('id', id);
    if (publicOnly) query = query.eq('status', 'published');
    const { data, error } = await query.maybeSingle();
    if (error) throw new Error(error.message);
    comp = (data as MonthlyCompilation) || null;
  } else {
    const found = loadLocalStore().compilations.find((c) => c.id === id) || null;
    if (publicOnly && found && found.status !== 'published') return null;
    comp = found;
  }

  if (!comp) return null;
  const allNotes = await listNotes({ publicOnly });
  const noteMap = new Map(allNotes.map((n) => [n.id, n]));
  const notes = comp.note_ids
    .map((nid) => noteMap.get(nid))
    .filter((n): n is CurrentAffairsNote => Boolean(n));

  return { ...comp, notes };
}

export async function createCompilation(payload: {
  title: string;
  month: number;
  year: number;
  description: string;
  note_ids: string[];
  status: 'draft' | 'published';
}): Promise<MonthlyCompilation> {
  const now = new Date().toISOString();
  // Enforce: only published notes can be included in a compilation
  const publishedNotes = await listNotes({ publicOnly: true });
  const publishedSet = new Set(publishedNotes.map((n) => n.id));
  const validNoteIds = (payload.note_ids || []).filter((id) => publishedSet.has(id));

  const record = {
    title: payload.title.trim(),
    month: payload.month,
    year: payload.year,
    description: payload.description || '',
    note_ids: validNoteIds,
    status: payload.status === 'published' ? ('published' as const) : ('draft' as const),
    published_at: payload.status === 'published' ? now : null,
  };

  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb.from('monthly_compilations').insert(record).select().single();
    if (error) throw new Error(error.message);
    return data as MonthlyCompilation;
  }

  const store = loadLocalStore();
  const created: MonthlyCompilation = {
    ...record,
    id: crypto.randomUUID(),
    created_at: now,
  };
  store.compilations.unshift(created);
  saveLocalStore(store);
  return created;
}

export async function updateCompilation(
  id: string,
  payload: Partial<{
    title: string;
    month: number;
    year: number;
    description: string;
    note_ids: string[];
    status: 'draft' | 'published';
  }>
): Promise<MonthlyCompilation> {
  const now = new Date().toISOString();
  let validNoteIds = payload.note_ids;
  if (validNoteIds) {
    const publishedNotes = await listNotes({ publicOnly: true });
    const publishedSet = new Set(publishedNotes.map((n) => n.id));
    validNoteIds = validNoteIds.filter((nid) => publishedSet.has(nid));
  }

  const sb = getSupabaseAdmin();
  if (sb) {
    const updateData: Record<string, unknown> = { ...payload };
    if (validNoteIds) updateData.note_ids = validNoteIds;
    if (payload.status === 'published') updateData.published_at = now;
    const { data, error } = await sb
      .from('monthly_compilations')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as MonthlyCompilation;
  }

  const store = loadLocalStore();
  const idx = store.compilations.findIndex((c) => c.id === id);
  if (idx === -1) throw new Error('Compilation not found');
  const existing = store.compilations[idx];
  const updated: MonthlyCompilation = {
    ...existing,
    ...payload,
    note_ids: validNoteIds ?? existing.note_ids,
    published_at:
      payload.status === 'published' ? existing.published_at || now : payload.status === 'draft' ? null : existing.published_at,
  };
  store.compilations[idx] = updated;
  saveLocalStore(store);
  return updated;
}

export async function deleteCompilation(id: string): Promise<void> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { error } = await sb.from('monthly_compilations').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return;
  }
  const store = loadLocalStore();
  store.compilations = store.compilations.filter((c) => c.id !== id);
  saveLocalStore(store);
}


// ============================================================
// USERS
// ============================================================

export async function registerSupabaseUser(
  name: string,
  email: string,
  password: string
): Promise<{ id: string; email: string; name: string }> {
  const sb = getSupabaseAdmin();
  if (!sb) throw new Error('Supabase is not configured.');
  const { data, error } = await sb.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { name },
  });
  if (error) {
    if (error.message.toLowerCase().includes('already')) {
      throw new Error('An account with this email already exists.');
    }
    throw new Error(error.message);
  }
  if (!data.user) throw new Error('Could not create user account.');
  return {
    id: data.user.id,
    email: data.user.email || email,
    name: String(data.user.user_metadata?.name || name),
  };
}

export async function loginSupabaseUser(
  email: string,
  password: string
): Promise<{ id: string; email: string; name: string }> {
  const url = process.env.SUPABASE_URL?.trim();
  const anonKey = process.env.SUPABASE_ANON_KEY?.trim() || process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !anonKey) throw new Error('Supabase is not configured.');
  const sb = createClient(url, anonKey, { auth: { persistSession: false } });
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error || !data.user) {
    throw new Error('Invalid email or password.');
  }
  return {
    id: data.user.id,
    email: data.user.email || email,
    name: String(data.user.user_metadata?.name || email.split('@')[0]),
  };
}

export async function createUser(input: { email: string; name: string; password_hash: string }): Promise<User> {
  const store = loadLocalStore();
  if (!store.users) store.users = [];
  if (store.users.some((u) => u.email.toLowerCase() === input.email.toLowerCase())) {
    throw new Error('An account with this email already exists.');
  }
  const now = new Date().toISOString();
  const user: User = { id: crypto.randomUUID(), ...input, created_at: now };
  store.users.push(user);
  saveLocalStore(store);
  return user;
}

export async function getUserByEmail(email: string): Promise<User | null> {
  const store = loadLocalStore();
  if (!store.users) return null;
  return store.users.find((u) => u.email.toLowerCase() === email.toLowerCase()) || null;
}

export async function getUserById(id: string): Promise<User | null> {
  const store = loadLocalStore();
  if (!store.users) return null;
  return store.users.find((u) => u.id === id) || null;
}

// ============================================================
// USER NOTES (personal, private per user)
// ============================================================

export async function createUserNote(userId: string, payload: Partial<UserNote>): Promise<UserNote> {
  const now = new Date().toISOString();
  const noteData = {
    user_id: userId,
    article_id: payload.article_id || null,
    article_title: payload.article_title || null,
    article_url: payload.article_url || null,
    article_source: payload.article_source || null,
    title: (payload.title || 'Untitled Note').trim(),
    subject: payload.subject || 'General',
    news_date: payload.news_date || now.slice(0, 10),
    personal_summary: payload.personal_summary || '',
    important_points: payload.important_points || '',
    background: payload.background || '',
    my_understanding: payload.my_understanding || '',
    exam_relevance: payload.exam_relevance || '',
    additional_notes: payload.additional_notes || '',
    status: payload.status === 'saved' ? ('saved' as const) : ('draft' as const),
  };

  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb.from('user_notes').insert(noteData).select().single();
    if (error) throw new Error(error.message);
    return data as UserNote;
  }

  const note: UserNote = {
    id: crypto.randomUUID(),
    ...noteData,
    created_at: now,
    updated_at: now,
  };
  const store = loadLocalStore();
  if (!store.user_notes) store.user_notes = [];
  store.user_notes.unshift(note);
  saveLocalStore(store);
  return note;
}

export async function listUserNotes(userId: string, filters?: {
  q?: string;
  subject?: string;
  status?: string;
  date?: string;
}): Promise<UserNote[]> {
  const sb = getSupabaseAdmin();
  let items: UserNote[] = [];

  if (sb) {
    const { data, error } = await sb
      .from('user_notes')
      .select('*')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false });
    if (error) throw new Error(error.message);
    items = (data || []) as UserNote[];
  } else {
    const store = loadLocalStore();
    if (!store.user_notes) return [];
    items = store.user_notes
      .filter((n) => n.user_id === userId)
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  }

  if (filters?.status && filters.status !== 'all') {
    items = items.filter((n) => n.status === filters.status);
  }
  if (filters?.subject && filters.subject !== 'all') {
    items = items.filter((n) => n.subject.toLowerCase() === filters.subject.toLowerCase());
  }
  if (filters?.date) {
    items = items.filter((n) => n.news_date === filters.date);
  }
  if (filters?.q) {
    const q = filters.q.toLowerCase();
    items = items.filter((n) =>
      `${n.title} ${n.subject} ${n.personal_summary} ${n.important_points} ${n.article_title || ''}`.toLowerCase().includes(q)
    );
  }
  return items;
}

export async function getUserNoteById(id: string, userId: string): Promise<UserNote | null> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb
      .from('user_notes')
      .select('*')
      .eq('id', id)
      .eq('user_id', userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return (data as UserNote) || null;
  }
  const store = loadLocalStore();
  if (!store.user_notes) return null;
  const note = store.user_notes.find((n) => n.id === id);
  if (!note || note.user_id !== userId) return null;
  return note;
}

export async function updateUserNote(id: string, userId: string, payload: Partial<UserNote>): Promise<UserNote> {
  const now = new Date().toISOString();
  const sb = getSupabaseAdmin();
  if (sb) {
    const updateData = { ...payload, updated_at: now };
    delete updateData.id;
    delete updateData.user_id;
    delete updateData.created_at;
    const { data, error } = await sb
      .from('user_notes')
      .update(updateData)
      .eq('id', id)
      .eq('user_id', userId)
      .select()
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) throw new Error('Note not found or access denied');
    return data as UserNote;
  }

  const store = loadLocalStore();
  if (!store.user_notes) throw new Error('Note not found');
  const idx = store.user_notes.findIndex((n) => n.id === id && n.user_id === userId);
  if (idx === -1) throw new Error('Note not found or access denied');
  store.user_notes[idx] = { ...store.user_notes[idx], ...payload, id, user_id: userId, updated_at: now };
  saveLocalStore(store);
  return store.user_notes[idx];
}

export async function deleteUserNote(id: string, userId: string): Promise<void> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { error } = await sb
      .from('user_notes')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);
    if (error) throw new Error(error.message);
    return;
  }
  const store = loadLocalStore();
  if (!store.user_notes) return;
  const idx = store.user_notes.findIndex((n) => n.id === id && n.user_id === userId);
  if (idx === -1) throw new Error('Note not found or access denied');
  store.user_notes.splice(idx, 1);
  saveLocalStore(store);
}

// ============================================================
// SCHEDULER LOGS
// ============================================================

export async function addSchedulerLog(log: Omit<SchedulerLog, 'id' | 'completedAt'>): Promise<void> {
  const completedAt = new Date().toISOString();
  const sb = getSupabaseAdmin();
  if (sb) {
    await sb.from('scheduler_logs').insert({
      reason: log.reason,
      status: log.status,
      added_count: log.addedCount,
      duplicate_count: log.duplicateCount,
      requests_made: log.requestsMade,
      message: log.message,
      started_at: log.startedAt,
      completed_at: completedAt,
    });
    return;
  }
  const store = loadLocalStore();
  if (!store.scheduler_logs) store.scheduler_logs = [];
  store.scheduler_logs.unshift({
    ...log,
    id: crypto.randomUUID(),
    completedAt,
  });
  store.scheduler_logs = store.scheduler_logs.slice(0, 50);
  saveLocalStore(store);
}

export async function getSchedulerLogs(): Promise<SchedulerLog[]> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb
      .from('scheduler_logs')
      .select('*')
      .order('started_at', { ascending: false })
      .limit(50);
    if (error) throw new Error(error.message);
    return (data || []).map((row: Record<string, unknown>) => ({
      id: String(row.id),
      reason: String(row.reason),
      status: row.status === 'error' ? 'error' : 'success',
      addedCount: Number(row.added_count || 0),
      duplicateCount: Number(row.duplicate_count || 0),
      requestsMade: Number(row.requests_made || 0),
      message: String(row.message || ''),
      startedAt: String(row.started_at),
      completedAt: String(row.completed_at),
    }));
  }
  const store = loadLocalStore();
  return store.scheduler_logs || [];
}
