import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FolderOpen } from 'lucide-react';
import { api } from '../lib/api';
import { NoteCard } from '../components/NoteCard';
import type { CurrentAffairsNote, Subject } from '../../shared/types';

export function SubjectsPage() {
  const { slug } = useParams<{ slug?: string }>();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [notes, setNotes] = useState<CurrentAffairsNote[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getSubjects().then((res) => setSubjects(res.subjects));
  }, []);

  const activeSubject = slug ? subjects.find((s) => s.slug === slug) : undefined;

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getPublicNotes({
        subject: activeSubject?.name,
        limit: 30,
      })
      .then((res) => {
        if (active) setNotes(res.notes);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeSubject?.name, slug]);

  return (
    <div className="w-full px-4 py-10 sm:px-8">
      <div className="border-b border-slate-200 pb-6">
        <div className="flex items-center gap-2 text-[#EA580C] text-xs font-bold uppercase tracking-wider">
          <FolderOpen className="h-4 w-4" />
          Syllabus-Aligned Notes
        </div>
        <h1 className="mt-1 text-3xl font-extrabold text-[#0F172A]">
          {activeSubject ? activeSubject.name : 'Subject-wise Current Affairs'}
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          {activeSubject
            ? activeSubject.description
            : 'Select a subject below to filter published examination notes.'}
        </p>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        <Link
          to="/subjects"
          className={`rounded-full px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider border transition-colors ${
            !slug
              ? 'border-amber-500 bg-[#EA580C] text-slate-950'
              : 'border-slate-200 bg-white text-slate-600 hover:border-slate-500'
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
                ? 'border-amber-500 bg-[#EA580C] text-slate-950'
                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-500'
            }`}
          >
            {s.name}
          </Link>
        ))}
      </div>

      {loading ? (
        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-52 animate-pulse rounded-xl border border-slate-200 bg-white" />
          ))}
        </div>
      ) : notes.length === 0 ? (
        <div className="mt-10 rounded-xl border border-dashed border-slate-200 bg-white p-10 text-center text-sm text-slate-400">
          No published notes in this subject yet.
        </div>
      ) : (
        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {notes.map((n) => (
            <NoteCard key={n.id} note={n} />
          ))}
        </div>
      )}
    </div>
  );
}

