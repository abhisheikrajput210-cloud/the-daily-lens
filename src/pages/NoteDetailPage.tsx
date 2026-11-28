import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Download, ExternalLink, BookOpen } from 'lucide-react';
import { api } from '../lib/api';
import { exportSingleNotePdf } from '../lib/pdfExport';
import { NoteCard } from '../components/NoteCard';
import type { CurrentAffairsNote } from '../../shared/types';

export function NoteDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [note, setNote] = useState<CurrentAffairsNote | null>(null);
  const [related, setRelated] = useState<CurrentAffairsNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    setError(null);

    api
      .getPublicNoteById(id)
      .then((res) => {
        if (!active) return;
        setNote(res.note);
        setRelated(res.related);
      })
      .catch((err) => {
        if (active) setError((err as Error).message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="w-full px-4 py-12 sm:px-8">
        <div className="h-96 animate-pulse rounded-xl border border-slate-200 bg-white" />
      </div>
    );
  }

  if (error || !note) {
    return (
      <div className="w-full px-4 py-16 text-center sm:px-8">
        <BookOpen className="mx-auto h-10 w-10 text-slate-500" />
        <h1 className="mt-3 text-2xl font-bold text-[#0F172A]">Note Not Found</h1>
        <p className="mt-2 text-sm text-slate-400">
          {error || 'This note may be unpublished or removed.'}
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-1.5 rounded-lg bg-[#EA580C] px-4 py-2 text-sm font-bold text-slate-950 hover:bg-amber-400"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Home
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full px-4 py-8 sm:px-8 sm:py-12">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/daily"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-400 hover:text-[#0F172A]"
        >
          <ArrowLeft className="h-4 w-4" /> All Current Affairs Notes
        </Link>
        <button
          type="button"
          onClick={() => exportSingleNotePdf(note)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-100"
        >
          <Download className="h-4 w-4 text-[#EA580C]" />
          Export PDF
        </button>
      </div>

      <article className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-10">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <Link
            to="/subjects"
            className="rounded-md bg-blue-500/15 px-2.5 py-1 font-bold uppercase tracking-wider text-blue-400"
          >
            {note.subject}
          </Link>
          <span className="inline-flex items-center gap-1 text-slate-400">
            <Calendar className="h-3.5 w-3.5" />
            {note.news_date}
          </span>
        </div>

        <h1 className="mt-4 text-2xl font-extrabold leading-tight text-[#0F172A] sm:text-4xl">
          {note.title}
        </h1>

        {note.image_url && (
          <div className="mt-5 max-h-80 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
            <img
              src={note.image_url}
              alt={note.title}
              className="h-full w-full object-cover"
              onError={(e) => {
                (e.currentTarget.parentElement as HTMLElement).style.display = 'none';
              }}
            />
          </div>
        )}

        <div className="mt-6 space-y-7 border-t border-slate-200 pt-6">
          {note.why_in_news && (
            <Section title="Why in News?">
              <p className="text-slate-700 leading-relaxed">{note.why_in_news}</p>
            </Section>
          )}

          {note.news_summary && (
            <Section title="News Summary">
              <p className="whitespace-pre-line text-slate-700 leading-relaxed">{note.news_summary}</p>
            </Section>
          )}

          {Array.isArray(note.important_facts) && note.important_facts.length > 0 && (
            <Section title="Important Facts">
              <ul className="list-disc space-y-1.5 pl-5 text-slate-700 leading-relaxed">
                {note.important_facts.map((fact, idx) => (
                  <li key={idx}>{fact}</li>
                ))}
              </ul>
            </Section>
          )}

          {note.background && (
            <Section title="Background">
              <p className="whitespace-pre-line text-slate-700 leading-relaxed">{note.background}</p>
            </Section>
          )}

          {note.significance && (
            <Section title="Significance">
              <p className="whitespace-pre-line text-slate-700 leading-relaxed">{note.significance}</p>
            </Section>
          )}

          {note.challenges && (
            <Section title="Challenges or Concerns">
              <p className="whitespace-pre-line text-slate-700 leading-relaxed">{note.challenges}</p>
            </Section>
          )}

          {note.way_forward && (
            <Section title="Way Forward">
              <p className="whitespace-pre-line text-slate-700 leading-relaxed">{note.way_forward}</p>
            </Section>
          )}

          {(note.exam_relevance || note.prelims_facts || note.mains_perspective) && (
            <div className="rounded-xl border border-amber-500/30 bg-orange-50 p-5 space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#EA580C]">
                Examination Relevance
              </h2>
              {note.exam_relevance && (
                <div>
                  <span className="text-xs font-semibold text-slate-600">Syllabus &amp; Exam Mapping: </span>
                  <span className="text-sm text-slate-700">{note.exam_relevance}</span>
                </div>
              )}
              {note.prelims_facts && (
                <div>
                  <span className="text-xs font-semibold text-slate-600">Prelims Focus: </span>
                  <span className="text-sm text-slate-700">{note.prelims_facts}</span>
                </div>
              )}
              {note.mains_perspective && (
                <div>
                  <span className="text-xs font-semibold text-slate-600">Mains Perspective: </span>
                  <span className="text-sm text-slate-700">{note.mains_perspective}</span>
                </div>
              )}
            </div>
          )}

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Original News Source
            </h2>
            <p className="mt-1.5 font-medium text-[#0F172A]">
              {note.source_article_title || note.title}
            </p>
            <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <span>Publisher: {note.source_name || 'News Source'}</span>
              {note.source_url && (
                <a
                  href={note.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-blue-400 hover:underline"
                >
                  Read Original Article <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>
        </div>
      </article>

      {related.length > 0 && (
        <section className="mt-12">
          <h2 className="text-lg font-extrabold uppercase tracking-wider text-[#0F172A] mb-4">
            Related Notes in {note.subject}
          </h2>
          <div className="grid gap-5 md:grid-cols-3">
            {related.map((r) => (
              <NoteCard key={r.id} note={r} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="text-xs font-bold uppercase tracking-wider text-[#EA580C] mb-2">{title}</h2>
      {children}
    </section>
  );
}

