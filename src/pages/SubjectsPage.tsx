import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Calendar, ExternalLink, FileEdit, FolderOpen, Newspaper } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { NoteCard } from '../components/NoteCard';
import type { CurrentAffairsNote, NewsArticle, Subject } from '../../shared/types';

export function SubjectsPage() {
  const { slug } = useParams<{ slug?: string }>();
  const { isUserLoggedIn } = useAuth();
  const navigate = useNavigate();

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [notes, setNotes] = useState<CurrentAffairsNote[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getSubjects().then((res) => setSubjects(res.subjects)).catch(() => {});
  }, []);

  const activeSubject = slug ? subjects.find((s) => s.slug === slug) : undefined;

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      api.getPublicNews({
        subject: activeSubject?.name,
        limit: 24,
      }),
      api.getPublicNotes({
        subject: activeSubject?.name,
        limit: 24,
      }),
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
  }, [activeSubject?.name, slug]);

  const handleMakeMyNotes = (articleId: string) => {
    const target = `/study-desk/editor?articleId=${encodeURIComponent(articleId)}`;
    if (!isUserLoggedIn) {
      navigate(`/login?redirect=${encodeURIComponent(target)}`);
      return;
    }
    navigate(target);
  };

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-10 sm:px-8">
      <div className="border-b border-slate-200 pb-6">
        <div className="flex items-center gap-2 text-[#EA580C] text-xs font-bold uppercase tracking-wider">
          <FolderOpen className="h-4 w-4" />
          Syllabus-Aligned Current Affairs
        </div>
        <h1 className="editorial-heading mt-1 text-3xl font-bold text-[#0F172A]">
          {activeSubject ? activeSubject.name : 'Subject-wise Current Affairs'}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {activeSubject
            ? activeSubject.description
            : 'Select a subject below to browse related news articles and examination notes.'}
        </p>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        <Link
          to="/subjects"
          className={`rounded-full px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider border transition-colors ${
            !slug
              ? 'border-[#EA580C] bg-[#EA580C] text-white'
              : 'border-slate-200 bg-white text-slate-600 hover:border-slate-400'
          }`}
        >
          All Subjects
        </Link>
        {subjects.map((s) => (
          <Link
            key={s.id}
            to={`/subjects/${s.slug}`}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider border transition-colors ${
              slug === s.slug
                ? 'border-[#EA580C] bg-[#EA580C] text-white'
                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-400'
            }`}
          >
            {s.name}
          </Link>
        ))}
      </div>

      {loading ? (
        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-52 animate-pulse rounded-xl border border-slate-200 bg-white" />
          ))}
        </div>
      ) : articles.length === 0 && notes.length === 0 ? (
        <div className="mt-10 rounded-xl border border-dashed border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          No news articles or notes in this subject yet.
        </div>
      ) : (
        <div className="mt-8 space-y-10">
          {/* Subject-wise News Articles */}
          {articles.length > 0 && (
            <section>
              <div className="mb-4 flex items-center gap-2">
                <Newspaper className="h-5 w-5 text-[#EA580C]" />
                <h2 className="editorial-heading text-xl font-bold text-[#0F172A]">
                  News Articles ({articles.length})
                </h2>
              </div>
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
            </section>
          )}

          {/* Published Notes */}
          {notes.length > 0 && (
            <section>
              <h2 className="editorial-heading mb-4 text-xl font-bold text-[#0F172A]">
                Published Notes ({notes.length})
              </h2>
              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {notes.map((n) => (
                  <NoteCard key={n.id} note={n} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
