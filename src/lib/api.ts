import type {
  CurrentAffairsNote,
  GNewsQuotaStatus,
  MonthlyCompilation,
  NewsArticle,
  PublicUser,
  SchedulerLog,
  Subject,
  UserNote,
} from '../../shared/types';
import { supabase } from './supabase';

const LOCAL_TOKEN_KEY = 'newsadda_demo_token';
const USER_TOKEN_KEY = 'newsadda_user_token';

export function getStoredDemoToken(): string | null {
  return localStorage.getItem(LOCAL_TOKEN_KEY);
}

export function setStoredDemoToken(token: string | null): void {
  if (token) {
    localStorage.setItem(LOCAL_TOKEN_KEY, token);
  } else {
    localStorage.removeItem(LOCAL_TOKEN_KEY);
  }
}

export function getStoredUserToken(): string | null {
  return localStorage.getItem(USER_TOKEN_KEY);
}

export function setStoredUserToken(token: string | null): void {
  if (token) {
    localStorage.setItem(USER_TOKEN_KEY, token);
  } else {
    localStorage.removeItem(USER_TOKEN_KEY);
  }
}

async function getAuthHeaders(tokenType: 'admin' | 'user' = 'admin'): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (tokenType === 'user') {
    const userToken = getStoredUserToken();
    if (userToken) {
      headers['Authorization'] = `Bearer ${userToken}`;
    }
    return headers;
  }

  if (supabase) {
    const { data } = await supabase.auth.getSession();
    if (data.session?.access_token) {
      headers['Authorization'] = `Bearer ${data.session.access_token}`;
      return headers;
    }
  }

  const demoToken = getStoredDemoToken();
  if (demoToken) {
    headers['Authorization'] = `Bearer ${demoToken}`;
  }
  return headers;
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  tokenType: 'admin' | 'user' = 'admin'
): Promise<T> {
  const headers = await getAuthHeaders(tokenType);
  const res = await fetch(path, {
    ...options,
    headers: {
      ...headers,
      ...(options.headers as Record<string, string> | undefined),
    },
  });

  if (!res.ok) {
    let errMessage = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body?.error) errMessage = body.error;
    } catch {
      // ignore json parse errors
    }
    throw new Error(errMessage);
  }

  return res.json() as Promise<T>;
}

export const api = {
  // Public
  getHealth: () => request<{ ok: boolean; mode: 'supabase' | 'local'; gnewsMode: 'live' | 'mock' }>('/api/health'),
  getSubjects: () => request<{ subjects: Subject[] }>('/api/subjects'),
  getPublicNotes: (params?: {
    q?: string;
    subject?: string;
    date?: string;
    month?: number;
    year?: number;
    source?: string;
    page?: number;
    limit?: number;
  }) => {
    const sp = new URLSearchParams();
    if (params?.q) sp.set('q', params.q);
    if (params?.subject) sp.set('subject', params.subject);
    if (params?.date) sp.set('date', params.date);
    if (params?.month) sp.set('month', String(params.month));
    if (params?.year) sp.set('year', String(params.year));
    if (params?.source) sp.set('source', params.source);
    if (params?.page) sp.set('page', String(params.page));
    if (params?.limit) sp.set('limit', String(params.limit));
    const qs = sp.toString();
    return request<{ notes: CurrentAffairsNote[]; total: number; page: number; totalPages: number }>(
      `/api/notes${qs ? `?${qs}` : ''}`
    );
  },
  getPublicNoteById: (id: string) =>
    request<{ note: CurrentAffairsNote; related: CurrentAffairsNote[] }>(`/api/notes/${id}`),
  getPublicCompilations: () =>
    request<{ compilations: MonthlyCompilation[] }>('/api/compilations'),
  getPublicCompilationById: (id: string) =>
    request<{ compilation: MonthlyCompilation }>(`/api/compilations/${id}`),

  // Admin Auth (Demo mode fallback)
  demoLogin: (email: string, password: string) =>
    request<{ token: string; user: { email: string; role: string } }>('/api/auth/demo-login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  verifyAdmin: () => request<{ authenticated: boolean; email: string; mode: string }>('/api/auth/me'),

  // Admin News Collection (GNews proxy + DB)
  getNewsQuota: () => request<GNewsQuotaStatus>('/api/news/quota'),
  getStoredArticles: (params?: {
    q?: string;
    category?: string;
    subject?: string;
    date?: string;
    country?: string;
    source?: string;
    savedOnly?: boolean;
    scope?: 'all' | 'today' | 'historical';
  }) => {
    const sp = new URLSearchParams();
    if (params?.q) sp.set('q', params.q);
    if (params?.category) sp.set('category', params.category);
    if (params?.subject) sp.set('subject', params.subject);
    if (params?.date) sp.set('date', params.date);
    if (params?.country) sp.set('country', params.country);
    if (params?.source) sp.set('source', params.source);
    if (params?.savedOnly) sp.set('savedOnly', 'true');
    if (params?.scope) sp.set('scope', params.scope);
    const qs = sp.toString();
    return request<{
      articles: NewsArticle[];
      stats?: { total: number; todayCount: number; historicalCount: number; istToday: string };
    }>(`/api/news/articles${qs ? `?${qs}` : ''}`);
  },
  getArticleById: (id: string) => request<{ article: NewsArticle }>(`/api/news/articles/${id}`),
  fetchTopHeadlines: (params?: {
    country?: string;
    category?: string;
    lang?: string;
    max?: number;
    refresh?: boolean;
  }) =>
    request<{
      articles: NewsArticle[];
      addedCount: number;
      duplicateCount: number;
      cached: boolean;
      quota: GNewsQuotaStatus;
    }>('/api/news/top-headlines', {
      method: 'POST',
      body: JSON.stringify(params || {}),
    }),
  fetchBatch50: (refresh = false) =>
    request<{
      articles: NewsArticle[];
      addedCount: number;
      duplicateCount: number;
      requestsMade: number;
      quota: GNewsQuotaStatus;
    }>('/api/news/fetch-batch-50', {
      method: 'POST',
      body: JSON.stringify({ refresh }),
    }),
  searchGNews: (params: {
    q: string;
    country?: string;
    lang?: string;
    from?: string;
    to?: string;
    sortby?: 'publishedAt' | 'relevance';
    max?: number;
    page?: number;
    subjectHint?: string;
    refresh?: boolean;
  }) =>
    request<{
      articles: NewsArticle[];
      addedCount: number;
      duplicateCount: number;
      cached: boolean;
      quota: GNewsQuotaStatus;
    }>('/api/news/search', {
      method: 'POST',
      body: JSON.stringify(params),
    }),
  toggleSaveArticle: (id: string, saved: boolean) =>
    request<{ article: NewsArticle }>(`/api/news/articles/${id}/save`, {
      method: 'PATCH',
      body: JSON.stringify({ saved }),
    }),

  // Admin Notes CRUD
  getAdminNotes: (params?: { status?: string; subject?: string; q?: string }) => {
    const sp = new URLSearchParams();
    if (params?.status) sp.set('status', params.status);
    if (params?.subject) sp.set('subject', params.subject);
    if (params?.q) sp.set('q', params.q);
    const qs = sp.toString();
    return request<{ notes: CurrentAffairsNote[] }>(`/api/admin/notes${qs ? `?${qs}` : ''}`);
  },
  getAdminNoteById: (id: string) =>
    request<{ note: CurrentAffairsNote }>(`/api/admin/notes/${id}`),
  createNote: (payload: Partial<CurrentAffairsNote>) =>
    request<{ note: CurrentAffairsNote }>('/api/admin/notes', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateNote: (id: string, payload: Partial<CurrentAffairsNote>) =>
    request<{ note: CurrentAffairsNote }>(`/api/admin/notes/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteNote: (id: string) =>
    request<{ deleted: boolean }>(`/api/admin/notes/${id}`, {
      method: 'DELETE',
    }),

  // AI Note Draft
  generateAIDraft: (article: {
    title: string;
    description: string;
    content_preview?: string;
    source_name: string;
    source_url: string;
    published_at: string;
    subject_hint?: string;
  }) =>
    request<{ draft: Partial<CurrentAffairsNote>; provider: 'gemini' | 'structured-template' }>(
      '/api/ai/generate-note',
      {
        method: 'POST',
        body: JSON.stringify(article),
      }
    ),

  // Admin Subjects & Compilations
  createSubject: (payload: { name: string; slug: string; description: string }) =>
    request<{ subject: Subject }>('/api/admin/subjects', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getAdminCompilations: () =>
    request<{ compilations: MonthlyCompilation[] }>('/api/admin/compilations'),
  createCompilation: (payload: {
    title: string;
    month: number;
    year: number;
    description: string;
    note_ids: string[];
    status: 'draft' | 'published';
  }) =>
    request<{ compilation: MonthlyCompilation }>('/api/admin/compilations', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateCompilation: (
    id: string,
    payload: Partial<{
      title: string;
      month: number;
      year: number;
      description: string;
      note_ids: string[];
      status: 'draft' | 'published';
    }>
  ) =>
    request<{ compilation: MonthlyCompilation }>(`/api/admin/compilations/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteCompilation: (id: string) =>
    request<{ deleted: boolean }>(`/api/admin/compilations/${id}`, {
      method: 'DELETE',
    }),

  // Public Shared News (no login required)
  getPublicNews: (params?: {
    q?: string;
    subject?: string;
    date?: string;
    month?: number;
    year?: number;
    source?: string;
    todayOnly?: boolean;
    page?: number;
    limit?: number;
  }) => {
    const sp = new URLSearchParams();
    if (params?.q) sp.set('q', params.q);
    if (params?.subject) sp.set('subject', params.subject);
    if (params?.date) sp.set('date', params.date);
    if (params?.month) sp.set('month', String(params.month));
    if (params?.year) sp.set('year', String(params.year));
    if (params?.source) sp.set('source', params.source);
    if (params?.todayOnly) sp.set('todayOnly', 'true');
    if (params?.page) sp.set('page', String(params.page));
    if (params?.limit) sp.set('limit', String(params.limit));
    const qs = sp.toString();
    return request<{
      articles: NewsArticle[];
      total: number;
      page: number;
      totalPages: number;
      istToday: string;
    }>(`/api/news/public${qs ? `?${qs}` : ''}`);
  },
  getPublicArticleById: (id: string) =>
    request<{ article: NewsArticle }>(`/api/news/public/${id}`),

  // User Auth (Public accounts, separate from Admin)
  userRegister: (name: string, email: string, password: string) =>
    request<{ token: string; user: PublicUser }>(
      '/api/user/register',
      { method: 'POST', body: JSON.stringify({ name, email, password }) },
      'user'
    ),
  userLogin: (email: string, password: string) =>
    request<{ token: string; user: PublicUser }>(
      '/api/user/login',
      { method: 'POST', body: JSON.stringify({ email, password }) },
      'user'
    ),
  userMe: () =>
    request<{ user: { userId: string; email: string; name: string } }>('/api/user/me', {}, 'user'),

  // Personal User Notes (requires user token)
  getUserNotes: (params?: { q?: string; subject?: string; status?: string; date?: string }) => {
    const sp = new URLSearchParams();
    if (params?.q) sp.set('q', params.q);
    if (params?.subject) sp.set('subject', params.subject);
    if (params?.status) sp.set('status', params.status);
    if (params?.date) sp.set('date', params.date);
    const qs = sp.toString();
    return request<{ notes: UserNote[] }>(`/api/user/notes${qs ? `?${qs}` : ''}`, {}, 'user');
  },
  getUserNoteById: (id: string) =>
    request<{ note: UserNote }>(`/api/user/notes/${id}`, {}, 'user'),
  createUserNote: (payload: Partial<UserNote>) =>
    request<{ note: UserNote }>(
      '/api/user/notes',
      { method: 'POST', body: JSON.stringify(payload) },
      'user'
    ),
  updateUserNote: (id: string, payload: Partial<UserNote>) =>
    request<{ note: UserNote }>(
      `/api/user/notes/${id}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      'user'
    ),
  deleteUserNote: (id: string) =>
    request<{ deleted: boolean }>(`/api/user/notes/${id}`, { method: 'DELETE' }, 'user'),

  // Admin Scheduler Monitoring
  getSchedulerLogs: () => request<{ logs: SchedulerLog[] }>('/api/admin/scheduler/logs'),
  triggerSchedulerRun: () =>
    request<{ message: string }>('/api/admin/scheduler/run', { method: 'POST' }),
};
