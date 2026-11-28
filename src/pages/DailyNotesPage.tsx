import { useEffect, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { api } from '../lib/api';
import { NoteCard } from '../components/NoteCard';
import type { CurrentAffairsNote } from '../../shared/types';

export function DailyNotesPage() {
  const [notes, setNotes] = useState<CurrentAffairsNote[]>([]);
  const [dateFilter, setDateFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getPublicNotes({ date: dateFilter || undefined, page, limit: 9 })
      .then((res) => {
        if (!active) return;
        setNotes(res.notes);
        setTotalPages(res.totalPages);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [dateFilter, page]);

  return (
    <div className="w-full px-4 py-10 sm:px-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <div className="flex items-center gap-2 text-[#EA580C] text-xs font-bold uppercase tracking-wider">
            <CalendarDays className="h-4 w-4" />
            Chronological Archive
          </div>
          <h1 className="mt-1 text-3xl font-extrabold text-[#0F172A]">Daily Current Affairs</h1>
          <p className="mt-1 text-sm text-slate-400">
            Published exam-oriented notes ordered from newest to oldest.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="daily-date" className="text-xs font-medium text-slate-400">
            Filter by date:
          </label>
          <input
            id="daily-date"
            type="date"
            value={dateFilter}
            onChange={(e) => {
              setDateFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-[#0F172A]"
          />
          {dateFilter && (
            <button
              type="button"
              onClick={() => {
                setDateFilter('');
                setPage(1);
              }}
              className="text-xs font-semibold text-[#EA580C] hover:underline"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-52 animate-pulse rounded-xl border border-slate-200 bg-white" />
          ))}
        </div>
      ) : notes.length === 0 ? (
        <div className="mt-10 rounded-xl border border-dashed border-slate-200 bg-white p-10 text-center text-sm text-slate-400">
          No published notes found for the selected date.
        </div>
      ) : (
        <>
          <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {notes.map((n) => (
              <NoteCard key={n.id} note={n} />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-3">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-[#0F172A] disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-xs text-slate-400">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-[#0F172A] disabled:opacity-40"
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

