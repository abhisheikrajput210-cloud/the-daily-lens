import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, BookCopy, Download } from 'lucide-react';
import { api } from '../lib/api';
import { exportCompilationPdf } from '../lib/pdfExport';
import { NoteCard } from '../components/NoteCard';
import type { MonthlyCompilation } from '../../shared/types';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export function CompilationsPage() {
  const { id } = useParams<{ id?: string }>();
  const [compilations, setCompilations] = useState<MonthlyCompilation[]>([]);
  const [selected, setSelected] = useState<MonthlyCompilation | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    if (id) {
      api
        .getPublicCompilationById(id)
        .then((res) => {
          if (active) setSelected(res.compilation);
        })
        .catch(() => {
          if (active) setSelected(null);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    } else {
      api
        .getPublicCompilations()
        .then((res) => {
          if (active) setCompilations(res.compilations);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }
    return () => {
      active = false;
    };
  }, [id]);

  if (id) {
    if (loading) {
      return (
        <div className="w-full px-4 py-12 sm:px-8">
          <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white" />
        </div>
      );
    }
    if (!selected) {
      return (
        <div className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6">
          <h1 className="text-2xl font-bold text-[#0F172A]">Compilation Not Found</h1>
          <Link to="/compilations" className="mt-4 inline-flex items-center gap-1 text-sm text-[#EA580C] hover:underline">
            <ArrowLeft className="h-4 w-4" /> Back to Monthly Compilations
          </Link>
        </div>
      );
    }

    const monthLabel = `${MONTH_NAMES[(selected.month - 1) % 12]} ${selected.year}`;
    return (
      <div className="w-full px-4 py-10 sm:px-8">
        <Link
          to="/compilations"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-400 hover:text-[#0F172A]"
        >
          <ArrowLeft className="h-4 w-4" /> All Monthly Compilations
        </Link>

        <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <span className="inline-block rounded bg-[#EA580C]/15 px-2.5 py-0.5 text-xs font-bold text-[#EA580C]">
              {monthLabel}
            </span>
            <h1 className="mt-2 text-3xl font-extrabold text-[#0F172A]">{selected.title}</h1>
            <p className="mt-1 text-sm text-slate-400">{selected.description}</p>
          </div>
          <button
            type="button"
            onClick={() => exportCompilationPdf(selected)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#EA580C] px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400 shrink-0"
          >
            <Download className="h-4 w-4" />
            Download Monthly PDF
          </button>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {(selected.notes || []).map((note) => (
            <NoteCard key={note.id} note={note} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full px-4 py-10 sm:px-8">
      <div className="border-b border-slate-200 pb-6">
        <div className="flex items-center gap-2 text-[#EA580C] text-xs font-bold uppercase tracking-wider">
          <BookCopy className="h-4 w-4" />
          Revision Digests
        </div>
        <h1 className="mt-1 text-3xl font-extrabold text-[#0F172A]">
          Monthly Current Affairs Compilations
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Curated month-wise collections of published notes, ready for offline PDF revision.
        </p>
      </div>

      {loading ? (
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {[1, 2].map((i) => (
            <div key={i} className="h-44 animate-pulse rounded-xl border border-slate-200 bg-white" />
          ))}
        </div>
      ) : compilations.length === 0 ? (
        <div className="mt-10 rounded-xl border border-dashed border-slate-200 bg-white p-10 text-center text-sm text-slate-400">
          No monthly compilations published yet.
        </div>
      ) : (
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {compilations.map((comp) => (
            <Link
              key={comp.id}
              to={`/compilations/${comp.id}`}
              className="rounded-xl border border-slate-200 bg-white p-6 hover:border-slate-600 transition-colors"
            >
              <span className="inline-block rounded bg-[#EA580C]/15 px-2.5 py-0.5 text-xs font-bold text-[#EA580C]">
                {MONTH_NAMES[(comp.month - 1) % 12]} {comp.year}
              </span>
              <h2 className="mt-2.5 text-xl font-bold text-[#0F172A]">{comp.title}</h2>
              <p className="mt-1.5 text-sm text-slate-400">{comp.description}</p>
              <p className="mt-4 text-xs font-bold uppercase tracking-wider text-blue-400">
                {comp.note_ids.length} notes included â†’
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

