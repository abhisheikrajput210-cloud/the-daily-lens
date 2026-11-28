export type NoteStatus = 'draft' | 'published';

export interface Subject {
  id: string;
  name: string;
  slug: string;
  description: string;
}

export interface NewsArticle {
  id: string;
  gnews_article_id?: string | null;
  title: string;
  description: string;
  content_preview: string;
  image_url: string | null;
  source_name: string;
  source_url: string;
  article_url: string;
  published_at: string;
  category: string;
  country: string;
  language: string;
  subject_hint?: string;
  saved_for_later?: boolean;
  fetched_at: string;
  created_at: string;
}

export interface CurrentAffairsNote {
  id: string;
  article_id?: string | null;
  title: string;
  news_date: string; // YYYY-MM-DD
  subject: string;
  why_in_news: string;
  news_summary: string;
  important_facts: string[]; // bullet points
  background: string;
  significance: string;
  challenges: string;
  way_forward: string;
  exam_relevance: string;
  prelims_facts: string;
  mains_perspective: string;
  source_name: string;
  source_url: string;
  source_article_title?: string;
  image_url?: string | null;
  status: NoteStatus;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
  published_at?: string | null;
}

export interface MonthlyCompilation {
  id: string;
  title: string;
  month: number; // 1-12
  year: number;
  description: string;
  status: NoteStatus;
  note_ids: string[];
  notes?: CurrentAffairsNote[];
  created_at: string;
  published_at?: string | null;
}

export interface GNewsQuotaStatus {
  mode: 'live' | 'mock';
  requestsToday: number;
  dailyLimit: number;
  lastFetchedAt: string | null;
  lastBatchAt?: string | null;
  nextBatchAt?: string | null;
  cachedEntries: number;
}

export interface PublicUser {
  id: string;
  email: string;
  name: string;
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
  why_in_news?: string;
  important_points: string;
  background: string;
  my_understanding: string;
  exam_relevance: string;
  quick_revision?: string;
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
