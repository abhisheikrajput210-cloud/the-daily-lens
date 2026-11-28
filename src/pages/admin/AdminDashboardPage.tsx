import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bookmark,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  FileEdit,
  FilePlus2,
  FolderPlus,
  Globe,
  LogOut,
  Newspaper,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { DEFAULT_SUBJECTS } from '../../../shared/topics';
import type {
  CurrentAffairsNote,
  GNewsQuotaStatus,
  MonthlyCompilation,
  NewsArticle,
  SchedulerLog,
  Subject,
} from '../../../shared/types';

type Tab = 'collect' | 'notes' | 'compilations' | 'scheduler';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export function AdminDashboardPage() {
  const { adminEmail, logout } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>('collect');

  // Quota & News Collection
  const [quota, setQuota] = useState<GNewsQuotaStatus | null>(null);
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [fetchingNews, setFetchingNews] = useState(false);
  const [newsFeedback, setNewsFeedback] = useState<string | null>(null);
  const [newsError, setNewsError] = useState<string | null>(null);

  // News Filters
  const [searchQ, setSearchQ] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('general');
  const [countryFilter, setCountryFilter] = useState('in');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [savedOnly, setSavedOnly] = useState(false);
  const [scopeFilter, setScopeFilter] = useState<'all' | 'today' | 'historical'>('all');
  const [articleStats, setArticleStats] = useState<{
    total: number;
    todayCount: number;
    historicalCount: number;
    istToday: string;
  } | null>(null);

  // Notes Management
  const [notes, setNotes] = useState<CurrentAffairsNote[]>([]);
  const [noteStatusFilter, setNoteStatusFilter] = useState<'all' | 'draft' | 'published'>('all');
  const [noteSubjectFilter, setNoteSubjectFilter] = useState('all');
  const [noteSearch, setNoteSearch] = useState('');

  // Compilations & Subjects
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [compilations, setCompilations] = useState<MonthlyCompilation[]>([]);
  const [schedulerLogs, setSchedulerLogs] = useState<SchedulerLog[]>([]);
  const [compTitle, setCompTitle] = useState('');
  const [compMonth, setCompMonth] = useState(new Date().getMonth() + 1);
  const [compYear, setCompYear] = useState(new Date().getFullYear());
  const [compDesc, setCompDesc] = useState('');
  const [compSelectedNoteIds, setCompSelectedNoteIds] = useState<string[]>([]);
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newSubjectDesc, setNewSubjectDesc] = useState('');

  const loadArticles = async () => {
    const res = await api.getStoredArticles({
      q: searchQ || undefined,
      subject: subjectFilter !== 'all' ? subjectFilter : undefined,
      date: dateFilter || undefined,
      source: sourceFilter || undefined,
      savedOnly,
      scope: scopeFilter,
    });
    setArticles(res.articles);
    if (res.stats) setArticleStats(res.stats);
  };

  const loadNotes = async () => {
    const res = await api.getAdminNotes({
      status: noteStatusFilter !== 'all' ? noteStatusFilter : undefined,
      subject: noteSubjectFilter !== 'all' ? noteSubjectFilter : undefined,
      q: noteSearch || undefined,
    });
    setNotes(res.notes);
  };

  const loadCompilationsAndSubjects = async () => {
    const [subjRes, compRes] = await Promise.all([
      api.getSubjects(),
      api.getAdminCompilations(),
    ]);
    setSubjects(subjRes.subjects);
    setCompilations(compRes.compilations);
  };

  useEffect(() => {
    api.getNewsQuota().then(setQuota).catch(() => {});
    api.getSchedulerLogs().then((r) => setSchedulerLogs(r.logs)).catch(() => {});
    loadArticles();
    loadNotes();
    loadCompilationsAndSubjects();
  }, []);

  useEffect(() => {
    loadArticles();
  }, [subjectFilter, dateFilter, savedOnly, scopeFilter]);

  useEffect(() => {
    loadNotes();
  }, [noteStatusFilter, noteSubjectFilter]);

  const handleFetchBatch50 = async (refresh = false) => {
    setFetchingNews(true);
    setNewsError(null);
    setNewsFeedback(null);
    try {
      const res = await api.fetchBatch50(refresh);
      setQuota(res.quota);
      setNewsFeedback(
        `50-News Batch Complete (${res.requestsMade} API calls): ${res.addedCount} new articles added, ${res.duplicateCount} duplicates skipped.`
      );
      await loadArticles();
    } catch (err) {
      setNewsError((err as Error).message);
    } finally {
      setFetchingNews(false);
    }
  };

  const handleFetchHeadlines = async (refresh = false) => {
    setFetchingNews(true);
    setNewsError(null);
    setNewsFeedback(null);
    try {
      const res = await api.fetchTopHeadlines({
        country: countryFilter,
        category: categoryFilter,
        lang: 'en',
        max: 10,
        refresh,
      });
      setQuota(res.quota);
      setNewsFeedback(
        `${res.cached ? 'Loaded from cache' : 'Fetched from GNews'}: ${res.addedCount} new articles added, ${res.duplicateCount} duplicates skipped.`
      );
      await loadArticles();
    } catch (err) {
      setNewsError((err as Error).message);
    } finally {
      setFetchingNews(false);
    }
  };

  const handleSearchGNews = async (query: string, subjectHint?: string) => {
    if (!query.trim()) {
      await loadArticles();
      return;
    }
    setFetchingNews(true);
    setNewsError(null);
    setNewsFeedback(null);
    try {
      const res = await api.searchGNews({
        q: query,
        country: countryFilter,
        lang: 'en',
        max: 10,
        subjectHint,
      });
      setQuota(res.quota);
      setNewsFeedback(
        `Topic "${query}": ${res.addedCount} new articles added, ${res.duplicateCount} duplicates skipped.`
      );
      await loadArticles();
    } catch (err) {
      setNewsError((err as Error).message);
    } finally {
      setFetchingNews(false);
    }
  };

  const handleToggleSaveArticle = async (article: NewsArticle) => {
    const updated = await api.toggleSaveArticle(article.id, !article.saved_for_later);
    setArticles((prev) => prev.map((a) => (a.id === article.id ? updated.article : a)));
  };

  const handleToggleNotePublish = async (note: CurrentAffairsNote) => {
    const nextStatus = note.status === 'published' ? 'draft' : 'published';
    await api.updateNote(note.id, { status: nextStatus });
    await loadNotes();
  };

  const handleDeleteNote = async (id: string) => {
    if (!window.confirm('Delete this note permanently?')) return;
    await api.deleteNote(id);
    await loadNotes();
  };

  const handleCreateCompilation = async (status: 'draft' | 'published') => {
    if (!compTitle.trim()) return;
    await api.createCompilation({
      title: compTitle,
      month: compMonth,
      year: compYear,
      description: compDesc,
      note_ids: compSelectedNoteIds,
      status,
    });
    setCompTitle('');
    setCompDesc('');
    setCompSelectedNoteIds([]);
    await loadCompilationsAndSubjects();
  };

  const handleAddSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubjectName.trim()) return;
    await api.createSubject({
      name: newSubjectName,
      slug: newSubjectName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      description: newSubjectDesc,
    });
    setNewSubjectName('');
    setNewSubjectDesc('');
    await loadCompilationsAndSubjects();
  };

  const publishedNotes = notes.filter((n) => n.status === 'published');

  return (
    <div className="w-full px-4 py-8 sm:px-8">
      {/* Admin Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-black text-[#0F172A] sm:text-3xl uppercase tracking-tight">
            The Daily Lens Editorial Desk
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Signed in as <span className="font-semibold text-[#EA580C]">{adminEmail}</span>
            {quota && (
              <>
                {' '}
                Ã¢â‚¬Â¢{' '}GNews Mode:{' '}
                <span className="font-bold uppercase text-emerald-400">{quota.mode}</span>
                <span className="text-slate-400"> ({quota.requestsToday}/{quota.dailyLimit} req today)</span>
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/admin/editor"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#EA580C] px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 transition-colors"
          >
            <FilePlus2 className="h-3.5 w-3.5" />
            New Blank Note
          </Link>
          <button
            type="button"
            onClick={async () => {
              await logout();
              navigate('/');
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-[#0F172A] transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" />
            Logout
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-5 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setTab('collect')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
            tab === 'collect'
              ? 'bg-[#0F172A] text-white'
              : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Newspaper className="h-3.5 w-3.5" />
          Collect News ({articles.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('notes')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
            tab === 'notes'
              ? 'bg-[#0F172A] text-white'
              : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <BookOpen className="h-3.5 w-3.5" />
          Manage Notes ({notes.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('compilations')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
            tab === 'compilations'
              ? 'bg-[#0F172A] text-white'
              : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <FolderPlus className="h-3.5 w-3.5" />
          Compilations &amp; Subjects
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('scheduler');
            api.getSchedulerLogs().then((r) => setSchedulerLogs(r.logs)).catch(() => {});
          }}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
            tab === 'scheduler'
              ? 'bg-[#0F172A] text-white'
              : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Scheduler Logs ({schedulerLogs.length})
        </button>
      </div>

      {/* TAB 1: COLLECT NEWS */}
      {tab === 'collect' && (
        <div className="mt-6 space-y-6">
          {/* Archive & Fetch Stats Summary */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Total Stored Articles
              </div>
              <div className="mt-1 text-2xl font-bold text-[#0F172A]">
                {articleStats?.total ?? articles.length}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Today&apos;s Articles ({articleStats?.istToday || 'IST'})
              </div>
              <div className="mt-1 text-2xl font-bold text-emerald-700">
                {articleStats?.todayCount ?? 0}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Historical Articles
              </div>
              <div className="mt-1 text-2xl font-bold text-blue-700">
                {articleStats?.historicalCount ?? 0}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Latest Successful Fetch
              </div>
              <div className="mt-1 text-sm font-semibold text-[#0F172A]">
                {(() => {
                  const okLog = schedulerLogs.find((l) => l.status === 'success');
                  const ts = okLog?.completedAt || quota?.lastFetchedAt;
                  return ts ? new Date(ts).toLocaleString() : 'No fetch logged yet';
                })()}
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={fetchingNews}
                  onClick={() => handleFetchBatch50(false)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-700 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-800 disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${fetchingNews ? 'animate-spin' : ''}`} />
                  Fetch 50 News Batch
                </button>
                <button
                  type="button"
                  disabled={fetchingNews}
                  onClick={() => handleFetchHeadlines(false)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-600 disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${fetchingNews ? 'animate-spin' : ''}`} />
                  Fetch Latest (10)
                </button>
                <button
                  type="button"
                  disabled={fetchingNews}
                  onClick={() => handleFetchHeadlines(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  Force Refresh
                </button>
                {quota?.nextBatchAt && (
                  <span className="text-xs text-slate-400">
                    Next 6h auto-batch: {new Date(quota.nextBatchAt).toLocaleTimeString()}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={scopeFilter}
                  onChange={(e) => setScopeFilter(e.target.value as 'all' | 'today' | 'historical')}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-[#0F172A]"
                >
                  <option value="all">Scope: All Stored</option>
                  <option value="today">Scope: Today Only (IST)</option>
                  <option value="historical">Scope: Historical Only</option>
                </select>
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={savedOnly}
                    onChange={(e) => setSavedOnly(e.target.checked)}
                    className="rounded border-slate-200"
                  />
                  Saved for Later Only
                </label>
              </div>
            </div>

            {/* Search & Filters */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
              <div className="lg:col-span-2 flex gap-1.5">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                  <input
                    type="search"
                    value={searchQ}
                    onChange={(e) => setSearchQ(e.target.value)}
                    placeholder="Search GNews topic (e.g. RBI, ISRO)..."
                    className="w-full rounded-lg border border-slate-200 py-1.5 pl-8 pr-2 text-xs"
                  />
                </div>
                <button
                  type="button"
                  disabled={fetchingNews}
                  onClick={() => handleSearchGNews(searchQ)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-slate-100"
                >
                  Search
                </button>
              </div>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="general">Category: General</option>
                <option value="nation">Nation</option>
                <option value="world">World</option>
                <option value="business">Business / Economy</option>
                <option value="science">Science</option>
                <option value="technology">Technology</option>
              </select>

              <select
                value={countryFilter}
                onChange={(e) => setCountryFilter(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="in">Country: India (in)</option>
                <option value="us">USA (us)</option>
                <option value="gb">UK (gb)</option>
              </select>

              <select
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="all">Filter Subject: All</option>
                {DEFAULT_SUBJECTS.map((s) => (
                  <option key={s.slug} value={s.subject}>
                    {s.subject}
                  </option>
                ))}
              </select>

              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
              />
            </div>

            {/* Quick Exam Topic Presets */}
            <div className="border-t border-stone-100 pt-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Quick UPSC Topic Fetch (Click to search GNews)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {DEFAULT_SUBJECTS.map((group) =>
                  group.topics.slice(0, 3).map((topic) => (
                    <button
                      key={`${group.slug}-${topic}`}
                      type="button"
                      disabled={fetchingNews}
                      onClick={() => handleSearchGNews(topic, group.subject)}
                      className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-amber-700 hover:bg-amber-50 transition-colors"
                    >
                      {topic}
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>

          {newsFeedback && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
              {newsFeedback}
            </div>
          )}
          {newsError && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              {newsError}
            </div>
          )}

          {/* Articles List */}
          {articles.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-white p-10 text-center">
              <Globe className="mx-auto h-8 w-8 text-slate-500" />
              <p className="mt-2 text-sm font-medium text-slate-700">
                No fetched articles in your workspace yet.
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Click &ldquo;Fetch Latest News&rdquo; above to load current affairs articles.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {articles.map((article) => (
                <div
                  key={article.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-slate-700">{article.source_name}</span>
                      <span className="text-[11px]">
                        Pub: <strong className="text-slate-700">{article.published_at.slice(0, 10)}</strong> • Fetched: {article.fetched_at.slice(0, 10)}
                      </span>
                    </div>
                    <h3 className="editorial-heading mt-2 text-lg font-semibold text-[#0F172A]">
                      {article.title}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
                      {article.description}
                    </p>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-3">
                    <div className="flex items-center gap-2">
                      <Link
                        to={`/admin/article/${article.id}`}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-slate-50"
                      >
                        Read News
                      </Link>
                      <button
                        type="button"
                        onClick={() =>
                          navigate(`/admin/editor?articleId=${encodeURIComponent(article.id)}`)
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-[#0F172A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-600"
                      >
                        <FileEdit className="h-3 w-3 text-[#EA580C]" />
                        Make Notes
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleSaveArticle(article)}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium border ${
                          article.saved_for_later
                            ? 'border-amber-300 bg-amber-50 text-amber-900'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <Bookmark className="h-3 w-3" />
                        {article.saved_for_later ? 'Saved' : 'Save'}
                      </button>
                      <a
                        href={article.article_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 text-slate-500 hover:text-[#0F172A]"
                        title="Open original article"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: MANAGE NOTES */}
      {tab === 'notes' && (
        <div className="mt-6 space-y-5">
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4">
            <select
              value={noteStatusFilter}
              onChange={(e) => setNoteStatusFilter(e.target.value as 'all' | 'draft' | 'published')}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
            >
              <option value="all">All Statuses</option>
              <option value="published">Published Only</option>
              <option value="draft">Drafts Only</option>
            </select>

            <select
              value={noteSubjectFilter}
              onChange={(e) => setNoteSubjectFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
            >
              <option value="all">All Subjects</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.name}>
                  {s.name}
                </option>
              ))}
            </select>

            <div className="flex flex-1 gap-2 min-w-[200px]">
              <input
                type="search"
                value={noteSearch}
                onChange={(e) => setNoteSearch(e.target.value)}
                placeholder="Search notes..."
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={loadNotes}
                className="rounded-lg bg-[#0F172A] px-3 py-1.5 text-xs font-medium text-white"
              >
                Filter
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {notes.map((note) => (
              <div
                key={note.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs">
                    <span
                      className={`rounded-full px-2 py-0.5 font-semibold ${
                        note.status === 'published'
                          ? 'bg-emerald-50 text-emerald-800'
                          : 'bg-amber-50 text-[#EA580C]'
                      }`}
                    >
                      {note.status}
                    </span>
                    <span className="font-medium text-slate-700">{note.subject}</span>
                    <span className="text-slate-500">Ã¢â‚¬Â¢</span>
                    <span className="text-slate-400">{note.news_date}</span>
                  </div>
                  <h3 className="editorial-heading mt-1.5 text-lg font-semibold text-[#0F172A]">
                    {note.title}
                  </h3>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Link
                    to={`/admin/editor/${note.id}`}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-slate-50"
                  >
                    Edit
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleToggleNotePublish(note)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-slate-50"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
                    {note.status === 'published' ? 'Unpublish' : 'Publish'}
                  </button>
                  {note.status === 'published' && (
                    <Link
                      to={`/notes/${note.id}`}
                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-[#EA580C] hover:underline"
                    >
                      View Live
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDeleteNote(note.id)}
                    className="rounded-lg p-1.5 text-slate-500 hover:text-red-600"
                    title="Delete note"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: COMPILATIONS & SUBJECTS */}
      {tab === 'compilations' && (
        <div className="mt-6 grid gap-8 lg:grid-cols-2">
          {/* Create Monthly Compilation */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="editorial-heading text-xl font-bold text-[#0F172A]">
              Create Monthly Compilation
            </h2>
            <p className="text-xs text-slate-400">
              Only published notes can be included in a monthly compilation.
            </p>

            <input
              type="text"
              value={compTitle}
              onChange={(e) => setCompTitle(e.target.value)}
              placeholder="Compilation Title (e.g. November 2026 Current Affairs Digest)"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />

            <div className="grid grid-cols-2 gap-3">
              <select
                value={compMonth}
                onChange={(e) => setCompMonth(Number(e.target.value))}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                {MONTH_NAMES.map((m, idx) => (
                  <option key={m} value={idx + 1}>
                    {m}
                  </option>
                ))}
              </select>
              <input
                type="number"
                value={compYear}
                onChange={(e) => setCompYear(Number(e.target.value))}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <textarea
              rows={2}
              value={compDesc}
              onChange={(e) => setCompDesc(e.target.value)}
              placeholder="Brief description of this monthly digest..."
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />

            <div>
              <p className="text-xs font-semibold text-slate-700 mb-2">
                Select Published Notes ({compSelectedNoteIds.length} selected):
              </p>
              <div className="max-h-48 overflow-y-auto space-y-1.5 rounded-lg border border-slate-200 p-2.5">
                {publishedNotes.map((n) => (
                  <label key={n.id} className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={compSelectedNoteIds.includes(n.id)}
                      onChange={(e) => {
                        setCompSelectedNoteIds((prev) =>
                          e.target.checked ? [...prev, n.id] : prev.filter((id) => id !== n.id)
                        );
                      }}
                      className="mt-0.5 rounded border-slate-200"
                    />
                    <span>
                      <strong>[{n.subject}]</strong> {n.title} ({n.news_date})
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => handleCreateCompilation('draft')}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#0F172A]"
              >
                Save Draft
              </button>
              <button
                type="button"
                onClick={() => handleCreateCompilation('published')}
                className="rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white"
              >
                Publish Compilation
              </button>
            </div>

            {/* Existing Compilations */}
            <div className="border-t border-slate-200 pt-4 space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Existing Compilations
              </h3>
              {compilations.map((c) => (
                <div key={c.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs">
                  <div>
                    <span className="font-semibold text-[#0F172A]">{c.title}</span>
                    <span className="ml-2 text-slate-400">
                      ({MONTH_NAMES[(c.month - 1) % 12]} {c.year} Ã¢â‚¬Â¢ {c.status})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await api.deleteCompilation(c.id);
                      await loadCompilationsAndSubjects();
                    }}
                    className="text-slate-500 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Manage Subjects */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="editorial-heading text-xl font-bold text-[#0F172A]">Manage Subjects</h2>
            <form onSubmit={handleAddSubject} className="space-y-3">
              <input
                type="text"
                value={newSubjectName}
                onChange={(e) => setNewSubjectName(e.target.value)}
                placeholder="New Subject Name (e.g. Internal Security)"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={newSubjectDesc}
                onChange={(e) => setNewSubjectDesc(e.target.value)}
                placeholder="Short syllabus description"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white"
              >
                Add Subject
              </button>
            </form>

            <div className="border-t border-slate-200 pt-4 space-y-2">
              {subjects.map((s) => (
                <div key={s.id} className="rounded-lg bg-slate-50 px-3 py-2">
                  <div className="text-xs font-semibold text-[#0F172A]">{s.name}</div>
                  <div className="text-[11px] text-slate-400">{s.description}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: SCHEDULER LOGS */}
      {tab === 'scheduler' && (
        <div className="mt-6 rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-[#0F172A]">Automatic GNews Fetch Scheduler</h2>
              <p className="text-xs text-slate-400">
                Runs automatically twice daily at 6:00 AM IST (00:30 UTC) and 6:00 PM IST (12:30 UTC) without admin login.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  await api.triggerSchedulerRun();
                  setNewsFeedback('Scheduled fetch triggered in background.');
                  setTimeout(() => {
                    api.getSchedulerLogs().then((r) => setSchedulerLogs(r.logs)).catch(() => {});
                  }, 2500);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#EA580C] px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Trigger Scheduled Fetch Now
              </button>
              <button
                type="button"
                onClick={() => api.getSchedulerLogs().then((r) => setSchedulerLogs(r.logs)).catch(() => {})}
                className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Refresh Logs
              </button>
            </div>
          </div>

          {schedulerLogs.length === 0 ? (
            <p className="text-xs text-slate-400">No scheduled fetch runs logged yet.</p>
          ) : (
            <div className="space-y-2">
              {schedulerLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                          log.status === 'success'
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : 'bg-red-500/15 text-red-400'
                        }`}
                      >
                        {log.status}
                      </span>
                      <span className="font-bold text-[#0F172A]">{log.reason}</span>
                      <span className="text-slate-400">{new Date(log.startedAt).toLocaleString()}</span>
                    </div>
                    <p className="mt-1 text-slate-600">{log.message}</p>
                  </div>
                  <div className="text-right text-[11px] text-slate-400 shrink-0">
                    +{log.addedCount} added â€¢ {log.duplicateCount} dupes â€¢ {log.requestsMade} API req
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}


