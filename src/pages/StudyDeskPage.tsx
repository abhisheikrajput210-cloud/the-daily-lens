import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  CalendarDays,
  Clock,
  ExternalLink,
  FileEdit,
  FilePlus2,
  LogOut,
  Newspaper,
  Search,
  Trash2,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type { Subject, UserNote } from '../../shared/types';

export function StudyDeskPage() {
  const { user, userLogout } = useAuth();

  const [notes, setNotes] = useState<UserNote[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [q, setQ] = useState('');
  const [subject, setSubject] = useState('all');
  const [date, setDate] = useState('');
  const [tab, setTab] = useState<'all' | 'recent' | 'from-news'>('all');
  const [loading, setLoading] = useState(true);

  const loadNotes = async () => {
    setLoading(true);
    try {
      const res = await api.getUserNotes({
        q: q || undefined,
        subject: subject !== 'all' ? subject : undefined,
        date: date || undefined,
      });
      setNotes(res.notes);
    } catch (err) {
      console.error('Failed to load personal notes:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    api.getSubjects().then((res) => setSubjects(res.subjects)).catch(() => {});
  }, []);

  useEffect(() => {
    void loadNotes();
  }, [subject, date]);

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this personal note permanently?')) return;
    await api.deleteUserNote(id);
    setNotes((prev) => prev.filter((n) => n.id !== id));
  };

  const displayedNotes =
    tab === 'from-news'
      ? notes.filter((n) => Boolean(n.article_id || n.article_url))
      : tab === 'recent'
        ? notes.slice(0, 8)
        : notes;

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#EA580C]">
            <BookOpen className="h-4 w-4" />
            Private Personal Workspace
          </span>
          <h1 className="editorial-heading mt-1 text-3xl font-bold text-[#0F172A]">
            My Study Desk
          </h1>
          <p className="mt-0.5 text-xs text-slate-600">
            Signed in as <span className="font-semibold text-[#0F172A]">{user?.name}</span> ({user?.email}) • All notes here are private to your account.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/study-desk/editor"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#EA580C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C2410C] transition-colors"
          >
            <FilePlus2 className="h-4 w-4" />
            Create New Note
          </Link>
          <Link
            to="/news"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Newspaper className="h-3.5 w-3.5 text-[#EA580C]" />
            Browse News
          </Link>
          <button
            type="button"
            onClick={userLogout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            <LogOut className="h-3.5 w-3.5" />
            Logout
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setTab('all')}
          className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
            tab === 'all' ? 'bg-[#0F172A] text-white' : 'border border-slate-200 bg-white text-slate-600 hover:text-[#0F172A]'
          }`}
        >
          My Notes ({notes.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('recent')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
            tab === 'recent' ? 'bg-[#0F172A] text-white' : 'border border-slate-200 bg-white text-slate-600 hover:text-[#0F172A]'
          }`}
        >
          <Clock className="h-3.5 w-3.5" />
          Recently Edited
        </button>
        <button
          type="button"
          onClick={() => setTab('from-news')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
            tab === 'from-news' ? 'bg-[#0F172A] text-white' : 'border border-slate-200 bg-white text-slate-600 hover:text-[#0F172A]'
          }`}
        >
          <Newspaper className="h-3.5 w-3.5" />
          Notes from News Articles ({notes.filter((n) => Boolean(n.article_id || n.article_url)).length})
        </button>
      </div>

      {/* Search + Subject + Date Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void loadNotes();
          }}
          className="flex flex-1 min-w-[220px] items-center gap-2"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search my notes..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-[#0F172A] placeholder:text-slate-400 focus:border-[#EA580C] focus:bg-white focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-[#EA580C] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#C2410C]"
          >
            Search
          </button>
        </form>

        <select
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-[#0F172A]"
        >
          <option value="all">All Subjects</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.name}>
              {s.name}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-slate-400" />
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-[#0F172A]"
          />
          {(date || q || subject !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setDate('');
                setQ('');
                setSubject('all');
              }}
              className="text-xs font-semibold text-[#EA580C] hover:underline"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Notes Grid */}
      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-44 animate-pulse rounded-xl border border-slate-200 bg-white" />
          ))}
        </div>
      ) : displayedNotes.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <BookOpen className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-3 text-sm font-semibold text-[#0F172A]">No personal notes yet.</p>
          <p className="mt-1 text-xs text-slate-500">
            Create a blank note or open the Shared News feed and click &quot;Make My Notes&quot; on any article.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <Link
              to="/study-desk/editor"
              className="rounded-lg bg-[#EA580C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C2410C]"
            >
              Create New Note
            </Link>
            <Link
              to="/news"
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
            >
              Browse Shared News
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {displayedNotes.map((note) => (
            <div
              key={note.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs hover:border-slate-300 hover:shadow-md transition-all"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span
                    className={`rounded px-2 py-0.5 font-bold uppercase ${
                      note.status === 'saved'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                    }`}
                  >
                    {note.status}
                  </span>
                  <span className="text-slate-500">{note.news_date}</span>
                </div>
                <span className="mt-2 inline-block rounded border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-semibold uppercase text-blue-800">
                  {note.subject}
                </span>
                <h3 className="mt-2 text-base font-bold text-[#0F172A] line-clamp-2">{note.title}</h3>
                {note.personal_summary && (
                  <p className="mt-1.5 text-xs text-slate-600 line-clamp-2">{note.personal_summary}</p>
                )}
                {note.article_title && (
                  <p className="mt-2 text-[11px] text-slate-500 truncate">
                    Source: {note.article_source || 'News'} — {note.article_title}
                  </p>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <div className="flex items-center gap-2">
                  <Link
                    to={`/study-desk/editor/${note.id}`}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#0F172A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    <FileEdit className="h-3.5 w-3.5 text-orange-400" />
                    Edit
                  </Link>
                  {note.article_url && (
                    <a
                      href={note.article_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
                    >
                      Article <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(note.id)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                  aria-label="Delete note"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
