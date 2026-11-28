import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  CalendarDays,
  Cpu,
  ExternalLink,
  FileEdit,
  FileText,
  FlaskConical,
  Globe,
  Landmark,
  Layers,
  Leaf,
  MapPin,
  Megaphone,
  Palette,
  Search,
  TrendingUp,
  Users,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type { CurrentAffairsNote, NewsArticle, Subject } from '../../shared/types';

const SUBJECT_PASTELS: Record<string, { cardBg: string; iconColor: string; badgeBg: string; Icon: typeof Landmark }> = {
  'polity-and-governance': {
    cardBg: 'bg-[#EEF4FF] border-[#DCE7FE] hover:border-blue-300',
    iconColor: 'text-[#1E40AF]',
    badgeBg: 'bg-blue-50 text-blue-800 border-blue-200',
    Icon: Landmark,
  },
  economy: {
    cardBg: 'bg-[#FFF8EB] border-[#FDE8C8] hover:border-amber-300',
    iconColor: 'text-[#B45309]',
    badgeBg: 'bg-amber-50 text-amber-800 border-amber-200',
    Icon: TrendingUp,
  },
  environment: {
    cardBg: 'bg-[#ECFDF5] border-[#D1FAE5] hover:border-emerald-300',
    iconColor: 'text-[#15803D]',
    badgeBg: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    Icon: Leaf,
  },
  'international-relations': {
    cardBg: 'bg-[#EFF6FF] border-[#DBEAFE] hover:border-sky-300',
    iconColor: 'text-[#0369A1]',
    badgeBg: 'bg-sky-50 text-sky-800 border-sky-200',
    Icon: Globe,
  },
  'science-and-technology': {
    cardBg: 'bg-[#F5F3FF] border-[#EDE9FE] hover:border-purple-300',
    iconColor: 'text-[#6D28D9]',
    badgeBg: 'bg-purple-50 text-purple-800 border-purple-200',
    Icon: FlaskConical,
  },
  'social-issues': {
    cardBg: 'bg-[#FFF1F2] border-[#FFE4E6] hover:border-rose-300',
    iconColor: 'text-[#BE123C]',
    badgeBg: 'bg-rose-50 text-rose-800 border-rose-200',
    Icon: Users,
  },
  geography: {
    cardBg: 'bg-[#F0FDFA] border-[#CCFBF1] hover:border-teal-300',
    iconColor: 'text-[#0F766E]',
    badgeBg: 'bg-teal-50 text-teal-800 border-teal-200',
    Icon: MapPin,
  },
  'art-and-culture': {
    cardBg: 'bg-[#FFF7ED] border-[#FFEDD5] hover:border-orange-300',
    iconColor: 'text-[#C2410C]',
    badgeBg: 'bg-orange-50 text-orange-800 border-orange-200',
    Icon: Palette,
  },
};

function formatDisplayDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

function getBadgeClass(label?: string): string {
  const key = (label || '').toLowerCase();
  if (key.includes('economy')) return 'bg-amber-50 text-amber-800 border-amber-200';
  if (key.includes('environment')) return 'bg-emerald-50 text-emerald-800 border-emerald-200';
  if (key.includes('international')) return 'bg-sky-50 text-sky-800 border-sky-200';
  if (key.includes('science')) return 'bg-purple-50 text-purple-800 border-purple-200';
  if (key.includes('social')) return 'bg-rose-50 text-rose-800 border-rose-200';
  if (key.includes('geography')) return 'bg-teal-50 text-teal-800 border-teal-200';
  if (key.includes('art') || key.includes('culture')) return 'bg-orange-50 text-orange-800 border-orange-200';
  return 'bg-blue-50 text-blue-800 border-blue-200';
}

export function HomePage() {
  const { isUserLoggedIn } = useAuth();
  const navigate = useNavigate();

  const [searchInput, setSearchInput] = useState('');
  const [sharedNews, setSharedNews] = useState<NewsArticle[]>([]);
  const [notes, setNotes] = useState<CurrentAffairsNote[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [newsRes, notesRes, subjectsRes] = await Promise.all([
          api.getPublicNews({ todayOnly: true, limit: 8 }),
          api.getPublicNotes({ limit: 6 }),
          api.getSubjects(),
        ]);
        if (!active) return;
        setSharedNews(newsRes.articles);
        setNotes(notesRes.notes);
        setSubjects(subjectsRes.subjects);
      } catch (err) {
        console.error('Failed to load homepage data:', err);
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchInput.trim();
    navigate(q ? `/search?q=${encodeURIComponent(q)}` : '/search');
  };

  const handleMakeMyNotes = (articleId: string) => {
    const target = `/study-desk/editor?articleId=${encodeURIComponent(articleId)}`;
    if (!isUserLoggedIn) {
      navigate(`/login?redirect=${encodeURIComponent(target)}`);
      return;
    }
    navigate(target);
  };

  return (
    <div className="w-full">
      {/* 1. EDITORIAL HERO SECTION */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-r from-[#F8FAFC] via-[#F1F5F9] to-[#FFF7ED]">
        {/* Realistic Parliament House Illustration on the Right */}
        <div
          className="pointer-events-none absolute inset-y-0 right-0 hidden lg:block w-[58%] bg-cover bg-right bg-no-repeat"
          style={{ backgroundImage: 'url("/images/hero-parliament.jpg")' }}
        >
          <div className="absolute inset-0 bg-gradient-to-r from-[#F8FAFC] via-[#F8FAFC]/65 to-transparent" />
        </div>

        <div className="relative mx-auto max-w-[1400px] px-4 py-10 sm:px-8 sm:py-14">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            {/* Left Content */}
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-[#FFF7ED] px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#C2410C] shadow-2xs">
                <Megaphone className="h-3.5 w-3.5 text-[#EA580C]" />
                Current Affairs • Exam Preparation
              </div>

              <h1 className="editorial-heading text-4xl font-bold leading-[1.08] text-[#0F172A] sm:text-5xl lg:text-[54px]">
                Read the News. Understand the Issue. Make Better Notes.
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                Daily Current Affairs, meaningful news analysis, and personal study notes for competitive examinations.
              </p>

              <form
                onSubmit={handleHeroSearch}
                className="flex w-full max-w-xl items-center rounded-xl border border-slate-200 bg-white p-1.5 shadow-sm focus-within:border-[#EA580C]"
              >
                <Search className="ml-3 h-4 w-4 shrink-0 text-slate-400" />
                <input
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search current affairs, topics, or subjects..."
                  className="w-full bg-transparent px-3 py-2 text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none"
                />
                <button
                  type="submit"
                  className="shrink-0 rounded-lg bg-[#EA580C] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#C2410C] transition-colors"
                >
                  Search
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* MAIN CONTENT CONTAINER */}
      <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-8 space-y-10">
        {/* 2. TODAY'S CURRENT AFFAIRS (SHARED NEWS + MAKE MY NOTES) */}
        <section>
          <div className="mb-5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <CalendarDays className="h-5 w-5 text-[#EA580C]" />
              <h2 className="editorial-heading text-2xl font-bold text-[#0F172A]">
                Today&apos;s Current Affairs
              </h2>
            </div>
            <Link
              to="/news"
              className="inline-flex items-center gap-1 text-sm font-semibold text-[#EA580C] hover:text-[#C2410C]"
            >
              View all news <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {loading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-56 animate-pulse rounded-xl border border-slate-200 bg-white" />
              ))}
            </div>
          ) : sharedNews.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center space-y-2">
              <p className="text-sm font-medium text-slate-600">
                No news published for today&apos;s IST date yet.
              </p>
              <Link
                to="/news?archive=1"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#EA580C] hover:underline"
              >
                Browse Historical News Archive <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {sharedNews.slice(0, 4).map((article) => (
                <article
                  key={article.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:border-slate-300 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span
                        className={`inline-flex items-center rounded-md border px-2.5 py-0.5 font-semibold truncate max-w-[55%] ${getBadgeClass(
                          article.subject_hint || article.category
                        )}`}
                      >
                        {article.subject_hint || article.source_name || 'Current Affairs'}
                      </span>
                      <span className="inline-flex items-center gap-1 text-slate-500 shrink-0">
                        <Calendar className="h-3 w-3" />
                        {formatDisplayDate(article.published_at)}
                      </span>
                    </div>

                    <h3 className="mt-3 text-[15px] font-bold leading-snug text-[#0F172A] line-clamp-2">
                      {article.title}
                    </h3>

                    <p className="mt-2 text-xs leading-relaxed text-slate-600 line-clamp-2">
                      {article.description || article.content_preview}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
                    <a
                      href={article.article_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-900 hover:underline"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Read More
                    </a>
                    <button
                      type="button"
                      onClick={() => handleMakeMyNotes(article.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#EA580C] px-3 py-1.5 text-xs font-semibold text-white shadow-2xs hover:bg-[#C2410C] transition-colors"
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

        {/* 3. BROWSE BY SUBJECT (8 PASTEL CARDS) */}
        <section>
          <div className="mb-5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Layers className="h-5 w-5 text-[#EA580C]" />
              <h2 className="editorial-heading text-2xl font-bold text-[#0F172A]">
                Browse by Subject
              </h2>
            </div>
            <Link
              to="/subjects"
              className="inline-flex items-center gap-1 text-sm font-semibold text-[#EA580C] hover:text-[#C2410C]"
            >
              Explore All <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4 lg:grid-cols-8">
            {subjects.map((subj) => {
              const style = SUBJECT_PASTELS[subj.slug] || {
                cardBg: 'bg-slate-50 border-slate-200 hover:border-slate-300',
                iconColor: 'text-[#0F172A]',
                badgeBg: 'bg-slate-100 text-slate-700',
                Icon: Cpu,
              };
              const IconComp = style.Icon;
              return (
                <Link
                  key={subj.id}
                  to={`/subjects/${subj.slug}`}
                  className={`flex flex-col items-center justify-center rounded-xl border px-3 py-5 text-center transition-all hover:shadow-sm ${style.cardBg}`}
                >
                  <IconComp className={`h-6 w-6 ${style.iconColor}`} />
                  <span className="mt-2.5 text-xs font-bold leading-tight text-[#0F172A]">
                    {subj.name.replace(' and ', ' & ')}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* 4. LATEST PUBLISHED NOTES */}
        <section>
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-[#EA580C]" />
              <h2 className="editorial-heading text-2xl font-bold text-[#0F172A]">
                Latest Published Notes
              </h2>
            </div>
            <Link
              to="/daily"
              className="inline-flex items-center gap-1 text-sm font-semibold text-[#EA580C] hover:text-[#C2410C]"
            >
              View all notes <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {notes.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
              No published notes yet.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {notes.slice(0, 6).map((note) => (
                <Link
                  key={note.id}
                  to={`/notes/${note.id}`}
                  className="group flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-xs transition-all hover:border-slate-300 hover:shadow-md"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="flex h-14 w-16 shrink-0 items-center justify-center rounded-lg border border-orange-100 bg-[#FFF7ED] text-[#EA580C] overflow-hidden">
                      {note.image_url ? (
                        <img
                          src={note.image_url}
                          alt={note.title}
                          className="h-full w-full object-cover"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).style.display = 'none';
                          }}
                        />
                      ) : (
                        <FileText className="h-6 w-6" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <span
                          className={`rounded border px-2 py-0.5 font-semibold ${getBadgeClass(note.subject)}`}
                        >
                          {note.subject}
                        </span>
                        <span className="inline-flex items-center gap-1 text-slate-500">
                          <Calendar className="h-3 w-3" />
                          {formatDisplayDate(note.news_date)}
                        </span>
                      </div>
                      <h3 className="mt-1 truncate text-sm font-bold text-[#0F172A] group-hover:text-[#EA580C] transition-colors">
                        {note.title}
                      </h3>
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        {note.why_in_news || note.news_summary}
                      </p>
                    </div>
                  </div>

                  <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#EA580C]">
                    Read More <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
