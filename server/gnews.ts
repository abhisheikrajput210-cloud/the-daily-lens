import type { GNewsQuotaStatus, NewsArticle } from '../shared/types.js';
import { inferSubjectHint } from '../shared/topics.js';
import { MOCK_GNEWS_ARTICLES } from './mockData.js';

const GNEWS_BASE_URL = 'https://gnews.io/api/v4';
const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes
const DAILY_LIMIT = 100;

interface CacheEntry {
  expiresAt: number;
  articles: Omit<NewsArticle, 'id' | 'fetched_at' | 'created_at'>[];
}

const responseCache = new Map<string, CacheEntry>();

const SIX_HOURS_MS = 6 * 60 * 60 * 1000;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

let quotaDate = new Date().toISOString().slice(0, 10);
let requestsToday = 0;
let lastFetchedAt: string | null = null;
let lastBatchAt: string | null = null;
let batchToggle = 0;

function resetQuotaIfNewDay() {
  const today = new Date().toISOString().slice(0, 10);
  if (today !== quotaDate) {
    quotaDate = today;
    requestsToday = 0;
  }
}

export function getQuotaStatus(): GNewsQuotaStatus {
  resetQuotaIfNewDay();
  const hasKey = Boolean(process.env.GNEWS_API_KEY?.trim());
  return {
    mode: hasKey ? 'live' : 'mock',
    requestsToday,
    dailyLimit: DAILY_LIMIT,
    lastFetchedAt,
    lastBatchAt,
    nextBatchAt: lastBatchAt
      ? new Date(new Date(lastBatchAt).getTime() + SIX_HOURS_MS).toISOString()
      : null,
    cachedEntries: responseCache.size,
  };
}

export function isBatchDue(): boolean {
  if (!lastBatchAt) return true;
  return Date.now() - new Date(lastBatchAt).getTime() >= SIX_HOURS_MS;
}

function normalizeUrl(url: string): string {
  try {
    const parsed = new URL(url.trim());
    parsed.hash = '';
    return parsed.toString().replace(/\/+$/, '');
  } catch {
    return url.trim();
  }
}

function mapGNewsItem(
  item: Record<string, unknown>,
  defaults: { category: string; country: string; language: string; subjectHint?: string }
): Omit<NewsArticle, 'id' | 'fetched_at' | 'created_at'> {
  const source = (item.source as Record<string, unknown>) || {};
  const articleUrl = normalizeUrl(String(item.url || ''));
  const title = String(item.title || 'Untitled Article');
  const description = String(item.description || '');
  return {
    gnews_article_id: item.id ? String(item.id) : articleUrl,
    title,
    description,
    content_preview: String(item.content || description || ''),
    image_url: item.image ? String(item.image) : null,
    source_name: String(source.name || 'Unknown Source'),
    source_url: String(source.url || ''),
    article_url: articleUrl,
    published_at: String(item.publishedAt || new Date().toISOString()),
    category: defaults.category,
    country: defaults.country,
    language: defaults.language,
    subject_hint: defaults.subjectHint || inferSubjectHint(title, description),
    saved_for_later: false,
  };
}

export async function fetchFromGNewsTopHeadlines(params: {
  country?: string;
  category?: string;
  lang?: string;
  max?: number;
  page?: number;
  refresh?: boolean;
}): Promise<{
  articles: Omit<NewsArticle, 'id' | 'fetched_at' | 'created_at'>[];
  cached: boolean;
}> {
  const country = params.country || 'in';
  const category = params.category || 'general';
  const lang = params.lang || 'en';
  const max = Math.min(Math.max(params.max || 10, 1), 10);
  const page = Math.max(1, params.page || 1);

  const cacheKey = `top:${country}:${category}:${lang}:${max}:${page}`;
  if (!params.refresh) {
    const hit = responseCache.get(cacheKey);
    if (hit && hit.expiresAt > Date.now()) {
      return { articles: hit.articles, cached: true };
    }
  }

  const apiKey = process.env.GNEWS_API_KEY?.trim();
  if (!apiKey) {
    const filtered = MOCK_GNEWS_ARTICLES.filter((a) =>
      category === 'general' ? true : a.category === category
    );
    const result = (filtered.length > 0 ? filtered : MOCK_GNEWS_ARTICLES).slice(0, max);
    lastFetchedAt = new Date().toISOString();
    responseCache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, articles: result });
    return { articles: result, cached: false };
  }

  resetQuotaIfNewDay();
  if (requestsToday >= DAILY_LIMIT) {
    throw new Error('Daily GNews API free-tier quota (100 requests/day) reached. Use cached articles or try again tomorrow.');
  }

  const sp = new URLSearchParams({
    country,
    category,
    lang,
    max: String(max),
    page: String(page),
    apikey: apiKey,
  });

  const res = await fetch(`${GNEWS_BASE_URL}/top-headlines?${sp.toString()}`);
  requestsToday += 1;
  lastFetchedAt = new Date().toISOString();

  if (!res.ok) {
    const errBody = await res.text().catch(() => '');
    if (res.status === 429 || res.status === 403) {
      throw new Error(`GNews API quota or access error (${res.status}). Please check your GNEWS_API_KEY or daily limit.`);
    }
    throw new Error(`GNews API error (${res.status}): ${errBody.slice(0, 160)}`);
  }

  const data = (await res.json()) as { articles?: Record<string, unknown>[] };
  const mapped = (data.articles || []).map((item) =>
    mapGNewsItem(item, { category, country, language: lang })
  );

  responseCache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, articles: mapped });
  return { articles: mapped, cached: false };
}

export async function searchGNewsArticles(params: {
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
}): Promise<{
  articles: Omit<NewsArticle, 'id' | 'fetched_at' | 'created_at'>[];
  cached: boolean;
}> {
  const q = params.q.trim();
  if (!q) throw new Error('Search query (q) is required.');

  const country = params.country || 'in';
  const lang = params.lang || 'en';
  const max = Math.min(Math.max(params.max || 10, 1), 10);
  const sortby = params.sortby || 'publishedAt';
  const page = params.page || 1;

  const cacheKey = `search:${q.toLowerCase()}:${country}:${lang}:${params.from || ''}:${params.to || ''}:${sortby}:${max}:${page}`;
  if (!params.refresh) {
    const hit = responseCache.get(cacheKey);
    if (hit && hit.expiresAt > Date.now()) {
      return { articles: hit.articles, cached: true };
    }
  }

  const apiKey = process.env.GNEWS_API_KEY?.trim();
  if (!apiKey) {
    const lowerQ = q.toLowerCase();
    const matched = MOCK_GNEWS_ARTICLES.filter(
      (a) =>
        a.title.toLowerCase().includes(lowerQ) ||
        a.description.toLowerCase().includes(lowerQ) ||
        (a.subject_hint && a.subject_hint.toLowerCase().includes(lowerQ))
    );
    const result = (matched.length > 0 ? matched : MOCK_GNEWS_ARTICLES).slice(0, max);
    lastFetchedAt = new Date().toISOString();
    responseCache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, articles: result });
    return { articles: result, cached: false };
  }

  resetQuotaIfNewDay();
  if (requestsToday >= DAILY_LIMIT) {
    throw new Error('Daily GNews API free-tier quota (100 requests/day) reached.');
  }

  const sp = new URLSearchParams({
    q,
    lang,
    country,
    sortby,
    max: String(max),
    page: String(page),
    apikey: apiKey,
  });
  if (params.from) sp.set('from', params.from);
  if (params.to) sp.set('to', params.to);

  const res = await fetch(`${GNEWS_BASE_URL}/search?${sp.toString()}`);
  requestsToday += 1;
  lastFetchedAt = new Date().toISOString();

  if (!res.ok) {
    const errBody = await res.text().catch(() => '');
    if (res.status === 429 || res.status === 403) {
      throw new Error(`GNews API quota or access error (${res.status}).`);
    }
    throw new Error(`GNews API search error (${res.status}): ${errBody.slice(0, 160)}`);
  }

  const data = (await res.json()) as { articles?: Record<string, unknown>[] };
  const mapped = (data.articles || []).map((item) =>
    mapGNewsItem(item, {
      category: 'search',
      country,
      language: lang,
      subjectHint: params.subjectHint,
    })
  );

  responseCache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, articles: mapped });
  return { articles: mapped, cached: false };
}

/**
 * Fetches up to 50 unique articles in one batch by making 5 sequential paginated
 * requests (page=1..5, max=10 each) in compliance with GNews Free Plan limits.
 */
export async function fetchBatch50Articles(refresh = false): Promise<{
  articles: Omit<NewsArticle, 'id' | 'fetched_at' | 'created_at'>[];
  requestsMade: number;
}> {
  const isFirstBatch = batchToggle % 2 === 0;
  batchToggle += 1;

  const query = isFirstBatch
    ? 'India'
    : 'India economy OR Parliament OR Supreme Court OR ISRO OR environment';

  const seenUrls = new Set<string>();
  const collected: Omit<NewsArticle, 'id' | 'fetched_at' | 'created_at'>[] = [];
  let requestsMade = 0;

  for (let page = 1; page <= 5; page += 1) {
    resetQuotaIfNewDay();
    if (requestsToday >= DAILY_LIMIT) {
      break;
    }

    const res = await searchGNewsArticles({
      q: query,
      country: 'in',
      lang: 'en',
      sortby: 'publishedAt',
      max: 10,
      page,
      refresh,
    });

    for (const article of res.articles) {
      if (!seenUrls.has(article.article_url)) {
        seenUrls.add(article.article_url);
        collected.push(article);
      }
    }

    if (!res.cached) {
      requestsMade += 1;
      if (page < 5) {
        await sleep(1100);
      }
    }
  }

  lastBatchAt = new Date().toISOString();
  return { articles: collected, requestsMade };
}
