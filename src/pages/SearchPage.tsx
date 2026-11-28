import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Calendar, ExternalLink, FileEdit, RotateCcw, Search } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { NoteCard } from '../components/NoteCard';
import type { CurrentAffairsNote, NewsArticle, Subject } from '../../shared/types';

export function SearchPage() {
  const { isUserLoggedIn } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [q, setQ] = useState(searchParams.get('q') || '');
  const [subject, setSubject] = useState(searchParams.get('subject') || 'all');
  const [date, setDate] = useState(searchParams.get('date') || '');
  const [source, setSource] = useState(searchParams.get('source') || '');
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [notes, setNotes] = useState<CurrentAffairsNote[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getSubjects().then((res) => setSubjects(res.subjects)).catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = {
      q: searchParams.get('q') || undefined,
      subject: searchParams.get('subject') || undefined,
      date: searchParams.get('date') || undefined,
      source: searchParams.get('source') || undefined,
    };

    Promise.all([
      api.getPublicNews({ ...params, limit: 30 }),
      api.getPublicNotes({ ...params, limit: 20 }),
    ])
      .then(([newsRes, notesRes]) => {
        if (!active) return;
        setArticles(newsRes.articles);
        setNotes(notesRes.notes);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [searchParams]);

  const applyFilters = (e: React.FormEvent) => {
    e.preventDefault();
    const next = new URLSearchParams();
    if (q.trim()) next.set('q', q.trim());
    if (subject && subject !== 'all') next.set('subject', subject);
    if (date) next.set('date', date);
    if (source.trim()) next.set('source', source.trim());
    setSearchParams(next);
  };

  const resetFilters = () => {
    setQ('');
    setSubject('all');
    setDate('');
    setSource('');
    setSearchParams(new URLSearchParams());
  };

  const handleMakeMyNotes = (articleId: string) => {
    const target = `/study-desk/editor?articleId=${encodeURIComponent(articleId)}`;
    if (!isUserLoggedIn) {
      navigate(`/login?redirect=${encodeURIComponent(target)}`);
      return;
    }
    navigate(target);
  };

  const activeDate = searchParams.get('date');

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-10 sm:px-8 space-y-8">
      <div>
        <h1 className="editorial-heading text-3xl font-bold text-[#0F172A]">
          Search Historical News &amp; Notes
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Searches across all stored historical news articles and published notes by headline, keyword, topic, subject, date, or source.
        </p>
      </div>

      <form
        onSubmit={applyFilters}
        className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs sm:grid-cols-2 lg:grid-cols-5"
      >
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Keyword, headline, topic..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#EA580C] focus:bg-white focus:outline-none"
          />
        </div>

        <select
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-[#0F172A]"
        >
          <option value="all">All Subjects</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.name}>
              {s.name}
            </option>
          ))}
        </select>

        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          aria-label="Filter by date"
          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-[#0F172A]"
        />

        <div className="flex gap-2">
          <input
            type="text"
            value={source}
            onChange={(e) => setSource(e.target.value)}
            placeholder="Source (e.g. Hindu)"
            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-[#0F172A] placeholder:text-slate-400"
          />
          <button
            type="submit"
            className="rounded-lg bg-[#EA580C] px-4 py-2 text-sm font-semibold text-white hover:bg-[#C2410C] shrink-0"
          >
            Search
          </button>
        </div>
      </form>

      {/* Historical News Results */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="editorial-heading text-xl font-bold text-[#0F172A]">
            News Articles ({articles.length})
          </h2>
          {(searchParams.toString() !== '') && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#EA580C] hover:underline"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Search
            </button>
          )}
        </div>

        {loading ? (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-52 animate-pulse rounded-xl border border-slate-200 bg-white" />
            ))}
          </div>
        ) : articles.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
            {activeDate ? 'No news found for this date.' : 'No historical news articles match your search criteria.'}
          </div>
        ) : (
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
                  <h3 className="mt-3 text-[15px] font-bold leading-snug text-[#0F172A] line-clamp-2">
                    {article.title}
                  </h3>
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
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#EA580C] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#C2410C]"
                  >
                    <FileEdit className="h-3.5 w-3.5" />
                    Make My Notes
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Published Notes Results */}
      {notes.length > 0 && (
        <section className="space-y-4">
          <h2 className="editorial-heading text-xl font-bold text-[#0F172A]">
            Published Notes ({notes.length})
          </h2>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {notes.map((note) => (
              <NoteCard key={note.id} note={note} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
