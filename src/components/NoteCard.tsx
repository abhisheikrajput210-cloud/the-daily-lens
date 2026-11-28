import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, ExternalLink } from 'lucide-react';
import type { CurrentAffairsNote } from '../../shared/types';

interface NoteCardProps {
  note: CurrentAffairsNote;
}

const SUBJECT_BADGE_COLORS: Record<string, string> = {
  economy: 'bg-amber-50 text-amber-800 border-amber-200',
  environment: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  'international relations': 'bg-sky-50 text-sky-800 border-sky-200',
  'science and technology': 'bg-purple-50 text-purple-800 border-purple-200',
  'polity and governance': 'bg-blue-50 text-blue-800 border-blue-200',
  'social issues': 'bg-rose-50 text-rose-800 border-rose-200',
  geography: 'bg-teal-50 text-teal-800 border-teal-200',
  'art and culture': 'bg-orange-50 text-orange-800 border-orange-200',
};

export function NoteCard({ note }: NoteCardProps) {
  const badgeClass =
    SUBJECT_BADGE_COLORS[note.subject.toLowerCase()] ||
    'bg-slate-100 text-slate-700 border-slate-200';

  return (
    <article className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:border-slate-300 hover:shadow-md">
      <div>
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className={`inline-flex items-center rounded-md border px-2.5 py-0.5 font-semibold ${badgeClass}`}>
            {note.subject}
          </span>
          <span className="inline-flex items-center gap-1 text-slate-500 shrink-0">
            <Calendar className="h-3 w-3" />
            {note.news_date}
          </span>
        </div>

        <Link to={`/notes/${note.id}`} className="mt-3 block">
          <h3 className="text-base font-bold leading-snug text-[#0F172A] group-hover:text-[#EA580C] transition-colors line-clamp-2">
            {note.title}
          </h3>
        </Link>

        <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-slate-600">
          {note.why_in_news || note.news_summary}
        </p>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
        <span className="inline-flex items-center gap-1 text-slate-500 truncate max-w-[60%]">
          <ExternalLink className="h-3 w-3 shrink-0" />
          <span className="truncate">{note.source_name || 'Original Source'}</span>
        </span>
        <Link
          to={`/notes/${note.id}`}
          className="inline-flex items-center gap-1 font-semibold text-[#EA580C] hover:text-[#C2410C]"
        >
          Read More
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </article>
  );
}
