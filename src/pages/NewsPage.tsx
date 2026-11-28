import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Archive, Calendar, CalendarDays, ExternalLink, FileEdit, Newspaper, RotateCcw, Search } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type { NewsArticle, Subject } from '../../shared/types';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export function NewsPage() {
  const { isUserLoggedIn } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [q, setQ] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [subject, setSubject] = useState('all');
  const [date, setDate] = useState('');
  const [month, setMonth] = useState('');
  const [year, setYear] = useState('');
  const [archiveMode, setArchiveMode] = useState(searchParams.get('archive') === '1');
  const [istToday, setIstToday] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getSubjects().then((res) => setSubjects(res.subjects)).catch(() => {});
  }, []);

  // Only restrict to today's IST date when in default Today view (no search, no date, no month/year, not in archiveMode)
  const isFilteringHistory = Boolean(archiveMode || q.trim() || date || month || year);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getPublicNews({
        q: q || undefined,
        subject: subject !== 'all' ? subject : undefined,
        date: date || undefined,
        month: month ? Number(month) : undefined,
        year: year ? Number(year) : undefined,
        todayOnly: !isFilteringHistory,
        page,
        limit: 12,
      })
      .then((res) => {
        if (!active) return;
        setArticles(res.articles);
        setTotalPages(res.totalPages);
        setTotal(res.total);
        if (res.istToday) setIstToday(res.istToday);
      })
      .catch((err) => console.error('Failed to load shared news:', err))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [q, subject, date, month, year, isFilteringHistory, page]);

  const handleMakeMyNotes = (articleId: string) => {
    const target = `/study-desk/editor?articleId=${encodeURIComponent(articleId)}`;
    if (!isUserLoggedIn) {
      navigate(`/login?redirect=${encodeURIComponent(target)}`);
      return;
    }
    navigate(target);
  };

  const resetToToday = () => {
    setArchiveMode(false);
    setDate('');
    setMonth('');
    setYear('');
    setQ('');
    setSearchInput('');
    setSubject('all');
    setPage(1);
  };

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <div className="flex items-center gap-2 text-[#EA580C] text-xs font-bold uppercase tracking-wider">
            <Newspaper className="h-4 w-4" />
            {isFilteringHistory
              ? `Historical News Archive (${total} Articles)`
              : `Today's News • IST ${istToday || ''} (${total} Articles)`}
          </div>
          <h1 className="editorial-heading mt-1 text-3xl font-bold text-[#0F172A]">
            {isFilteringHistory ? 'Current Affairs News Archive' : "Today's Current Affairs News"}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Default feed shows today&apos;s IST news. Search, select any date, or switch to the Historical Archive to browse older news and click{' '}
            <span className="text-[#EA580C] font-semibold">Make My Notes</span>.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setQ(searchInput);
            setPage(1);
          }}
          className="flex items-center gap-2"
        >
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search all historical news..."
              className="w-64 rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-[#0F172A] placeholder:text-slate-400 focus:border-[#EA580C] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-[#EA580C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C2410C]"
          >
            Search
          </button>
        </form>
      </div>

      {/* Mode Switch + Date/Month/Subject Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={resetToToday}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              !isFilteringHistory
                ? 'bg-[#0F172A] text-white'
                : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Newspaper className="h-3.5 w-3.5" />
            Today&apos;s News (IST)
          </button>
          <button
            type="button"
            onClick={() => {
              setArchiveMode(true);
              setPage(1);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              isFilteringHistory
                ? 'bg-[#EA580C] text-white'
                : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Archive className="h-3.5 w-3.5" />
            Historical Archive
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={subject}
            onChange={(e) => {
              setSubject(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-[#0F172A]"
          >
            <option value="all">All Subjects</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.name}>
                {s.name}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1.5">
            <CalendarDays className="h-4 w-4 text-slate-400" />
            <input
              type="date"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                setMonth('');
                setYear('');
                setPage(1);
              }}
              aria-label="Filter by date"
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-[#0F172A]"
            />
          </div>

          <select
            value={month}
            onChange={(e) => {
              setMonth(e.target.value);
              setDate('');
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-[#0F172A]"
          >
            <option value="">All Months</option>
            {MONTHS.map((m, idx) => (
              <option key={m} value={idx + 1}>
                {m}
              </option>
            ))}
          </select>

          <select
            value={year}
            onChange={(e) => {
              setYear(e.target.value);
              setDate('');
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-[#0F172A]"
          >
            <option value="">All Years</option>
            {[2026, 2025, 2024].map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>

          {isFilteringHistory && (
            <button
              type="button"
              onClick={resetToToday}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#EA580C] hover:underline"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Back to Today
            </button>
          )}
        </div>
      </div>

      {/* Articles Grid */}
      {loading ? (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div key={i} className="h-56 animate-pulse rounded-xl border border-slate-200 bg-white" />
          ))}
        </div>
      ) : articles.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center space-y-3">
          <p className="text-base font-semibold text-[#0F172A]">
            {date ? 'No news found for this date.' : 'No news articles matched your filters.'}
          </p>
          <p className="text-xs text-slate-500">
            Try selecting another date or return to today&apos;s news feed.
          </p>
          <button
            type="button"
            onClick={resetToToday}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#EA580C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C2410C]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Return to Today&apos;s News
          </button>
        </div>
      ) : (
        <>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {articles.map((article) => (
              <article
                key={article.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs hover:border-slate-300 hover:shadow-md transition-all"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 font-semibold text-blue-800 truncate max-w-[55%]">
                      {article.subject_hint || article.source_name}
                    </span>
                    <span className="inline-flex items-center gap-1 text-slate-500 shrink-0">
                      <Calendar className="h-3 w-3" />
                      {article.published_at.slice(0, 10)}
                    </span>
                  </div>
                  <h2 className="mt-3 text-[15px] font-bold leading-snug text-[#0F172A] line-clamp-2">
                    {article.title}
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600 line-clamp-3">
                    {article.description || article.content_preview}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <a
                    href={article.article_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Read More
                  </a>
                  <button
                    type="button"
                    onClick={() => handleMakeMyNotes(article.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#EA580C] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#C2410C] transition-colors"
                  >
                    <FileEdit className="h-3.5 w-3.5" />
                    Make My Notes
                  </button>
                </div>
              </article>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-3">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0F172A] disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-xs text-slate-500">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0F172A] disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
