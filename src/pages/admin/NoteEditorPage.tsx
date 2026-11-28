import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Eye,
  ExternalLink,
  Plus,
  Save,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '../../lib/api';
import type { CurrentAffairsNote, Subject } from '../../../shared/types';

export function NoteEditorPage() {
  const { noteId } = useParams<{ noteId?: string }>();
  const [searchParams] = useSearchParams();
  const articleId = searchParams.get('articleId');
  const navigate = useNavigate();

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [generatingAI, setGeneratingAI] = useState(false);
  const [aiNotice, setAiNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [newFact, setNewFact] = useState('');

  const [form, setForm] = useState<Partial<CurrentAffairsNote>>({
    article_id: null,
    title: '',
    news_date: new Date().toISOString().slice(0, 10),
    subject: 'Polity and Governance',
    why_in_news: '',
    news_summary: '',
    important_facts: [],
    background: '',
    significance: '',
    challenges: '',
    way_forward: '',
    exam_relevance: '',
    prelims_facts: '',
    mains_perspective: '',
    source_name: '',
    source_url: '',
    source_article_title: '',
    status: 'draft',
  });

  // Track source article preview for AI draft
  const [articleMeta, setArticleMeta] = useState<{
    title: string;
    description: string;
    content_preview: string;
    source_name: string;
    source_url: string;
    published_at: string;
    subject_hint?: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const subjRes = await api.getSubjects();
        if (active) setSubjects(subjRes.subjects);

        if (noteId) {
          const res = await api.getAdminNoteById(noteId);
          if (active) setForm(res.note);
        } else if (articleId) {
          const res = await api.getArticleById(articleId);
          const a = res.article;
          if (active) {
            setArticleMeta({
              title: a.title,
              description: a.description,
              content_preview: a.content_preview,
              source_name: a.source_name,
              source_url: a.article_url,
              published_at: a.published_at,
              subject_hint: a.subject_hint,
            });
            setForm((prev) => ({
              ...prev,
              article_id: a.id,
              title: a.title,
              news_date: a.published_at.slice(0, 10),
              subject: a.subject_hint || prev.subject,
              why_in_news: a.description,
              news_summary: a.description,
              source_name: a.source_name,
              source_url: a.article_url,
              source_article_title: a.title,
            }));
          }
        }
      } catch (err) {
        if (active) setError((err as Error).message);
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, [noteId, articleId]);

  const handleGenerateAI = async () => {
    setGeneratingAI(true);
    setAiNotice(null);
    setError(null);
    try {
      const payload = articleMeta || {
        title: form.title || '',
        description: form.why_in_news || form.news_summary || '',
        content_preview: form.news_summary || '',
        source_name: form.source_name || '',
        source_url: form.source_url || '',
        published_at: form.news_date || new Date().toISOString().slice(0, 10),
        subject_hint: form.subject,
      };
      const res = await api.generateAIDraft(payload);
      setForm((prev) => ({
        ...prev,
        ...res.draft,
        article_id: prev.article_id,
        status: prev.status,
      }));
      setAiNotice(
        res.provider === 'gemini'
          ? 'AI draft generated via Gemini. Review and verify all facts before publishing.'
          : 'Structured template draft generated from article metadata (no AI key configured). Complete the analysis sections below.'
      );
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setGeneratingAI(false);
    }
  };

  const handleSave = async (targetStatus: 'draft' | 'published') => {
    if (!form.title?.trim()) {
      setError('Note title is required.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload = { ...form, status: targetStatus };
      if (noteId) {
        await api.updateNote(noteId, payload);
      } else {
        const res = await api.createNote(payload);
        navigate(`/admin/editor/${res.note.id}`, { replace: true });
      }
      setForm((prev) => ({ ...prev, status: targetStatus }));
      setAiNotice(
        targetStatus === 'published'
          ? 'Note published! It is now live on the public website.'
          : 'Draft saved privately.'
      );
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const addFact = () => {
    const trimmed = newFact.trim();
    if (!trimmed) return;
    setForm((prev) => ({
      ...prev,
      important_facts: [...(prev.important_facts || []), trimmed],
    }));
    setNewFact('');
  };

  const removeFact = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      important_facts: (prev.important_facts || []).filter((_, i) => i !== idx),
    }));
  };

  if (loading) {
    return (
      <div className="w-full px-4 py-12 sm:px-8">
        <div className="h-96 animate-pulse rounded-xl border border-slate-200 bg-white" />
      </div>
    );
  }

  return (
    <div className="w-full px-4 py-8 sm:px-8">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-5">
        <div>
          <Link
            to="/admin"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#0F172A]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Admin Desk
          </Link>
          <h1 className="editorial-heading mt-1 text-2xl font-bold text-[#0F172A]">
            {noteId ? 'Edit Current Affairs Note' : 'Make Current Affairs Notes'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleGenerateAI}
            disabled={generatingAI}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {generatingAI ? 'Generating...' : 'Generate AI Draft'}
          </button>

          <button
            type="button"
            onClick={() => setShowPreview(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Eye className="h-3.5 w-3.5" />
            Preview
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave('draft')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            Save Draft
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave('published')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-600 disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5 text-[#EA580C]" />
            Publish Note
          </button>
        </div>
      </div>

      {error && (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {error}
        </div>
      )}
      {aiNotice && (
        <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
          {aiNotice}
        </div>
      )}

      {/* Structured Editor Form */}
      <div className="mt-6 space-y-6 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        {/* 1, 2, 3: Title, Date, Subject */}
        <div className="grid gap-4 sm:grid-cols-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700">1. Title *</label>
            <input
              type="text"
              value={form.title || ''}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Concise, exam-oriented note title"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">2. Date</label>
            <input
              type="date"
              value={form.news_date || ''}
              onChange={(e) => setForm({ ...form, news_date: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">3. Subject</label>
            <select
              value={form.subject || ''}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.name}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 4. Why in News */}
        <div>
          <label className="block text-xs font-semibold text-slate-700">
            4. Why in News? <span className="font-normal text-slate-400">(1â€“3 sentences)</span>
          </label>
          <textarea
            rows={2}
            value={form.why_in_news || ''}
            onChange={(e) => setForm({ ...form, why_in_news: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
          />
        </div>

        {/* 5. News Summary */}
        <div>
          <label className="block text-xs font-semibold text-slate-700">
            5. News Summary <span className="font-normal text-slate-400">(3â€“6 concise sentences in simple language)</span>
          </label>
          <textarea
            rows={4}
            value={form.news_summary || ''}
            onChange={(e) => setForm({ ...form, news_summary: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
          />
        </div>

        {/* 6. Important Facts */}
        <div>
          <label className="block text-xs font-semibold text-slate-700">
            6. Important Facts <span className="font-normal text-slate-400">(Names, institutions, dates, schemes, constitutional provisions)</span>
          </label>
          <ul className="mt-2 space-y-2">
            {(form.important_facts || []).map((fact, idx) => (
              <li key={idx} className="flex items-start gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm">
                <span className="flex-1 text-[#0F172A]">â€¢ {fact}</span>
                <button
                  type="button"
                  onClick={() => removeFact(idx)}
                  className="text-slate-500 hover:text-red-600"
                  aria-label="Remove fact"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-2 flex gap-2">
            <input
              type="text"
              value={newFact}
              onChange={(e) => setNewFact(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addFact();
                }
              }}
              placeholder="Add a verified factual bullet point..."
              className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={addFact}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-100"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </div>
        </div>

        {/* 7, 8, 9, 10 */}
        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700">7. Background</label>
            <textarea
              rows={3}
              value={form.background || ''}
              onChange={(e) => setForm({ ...form, background: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              8. Significance <span className="font-normal text-slate-400">(Political, Economic, Social, Environmental, etc.)</span>
            </label>
            <textarea
              rows={3}
              value={form.significance || ''}
              onChange={(e) => setForm({ ...form, significance: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">9. Challenges or Concerns</label>
            <textarea
              rows={3}
              value={form.challenges || ''}
              onChange={(e) => setForm({ ...form, challenges: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">10. Way Forward</label>
            <textarea
              rows={3}
              value={form.way_forward || ''}
              onChange={(e) => setForm({ ...form, way_forward: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>

        {/* 11. Exam Relevance */}
        <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-4 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-amber-900">
            11. Exam Relevance
          </h2>
          <div className="grid gap-3 md:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700">Exam &amp; Syllabus Topic</label>
              <input
                type="text"
                value={form.exam_relevance || ''}
                onChange={(e) => setForm({ ...form, exam_relevance: e.target.value })}
                placeholder="e.g. UPSC GS-III Economy"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Prelims Relevance</label>
              <input
                type="text"
                value={form.prelims_facts || ''}
                onChange={(e) => setForm({ ...form, prelims_facts: e.target.value })}
                placeholder="Key terms / bodies for Prelims"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Mains Relevance</label>
              <input
                type="text"
                value={form.mains_perspective || ''}
                onChange={(e) => setForm({ ...form, mains_perspective: e.target.value })}
                placeholder="Analytical angle for Mains"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        {/* 12. Source */}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600">12. Source</h2>
          <div className="grid gap-3 md:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700">Original Article Title</label>
              <input
                type="text"
                value={form.source_article_title || ''}
                onChange={(e) => setForm({ ...form, source_article_title: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Source Name</label>
              <input
                type="text"
                value={form.source_name || ''}
                onChange={(e) => setForm({ ...form, source_name: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Original Article URL</label>
              <div className="mt-1 flex gap-1.5">
                <input
                  type="url"
                  value={form.source_url || ''}
                  onChange={(e) => setForm({ ...form, source_url: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                />
                {form.source_url && (
                  <a
                    href={form.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-2.5 text-slate-600 hover:text-[#0F172A]"
                    title="Open source URL"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Preview Modal */}
      {showPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 sm:p-8">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-[#EA580C]">
                Note Preview ({form.status})
              </span>
              <button
                type="button"
                onClick={() => setShowPreview(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-5 space-y-4">
              <div className="text-xs text-slate-400">
                <span className="font-semibold text-amber-900">{form.subject}</span> â€¢ {form.news_date}
              </div>
              <h2 className="editorial-heading text-2xl font-bold text-[#0F172A]">{form.title}</h2>
              {form.why_in_news && (
                <div>
                  <h3 className="text-xs font-bold uppercase text-[#EA580C]">Why in News?</h3>
                  <p className="mt-1 text-sm text-[#0F172A]">{form.why_in_news}</p>
                </div>
              )}
              {form.news_summary && (
                <div>
                  <h3 className="text-xs font-bold uppercase text-[#EA580C]">News Summary</h3>
                  <p className="mt-1 text-sm text-[#0F172A] whitespace-pre-line">{form.news_summary}</p>
                </div>
              )}
              {(form.important_facts || []).length > 0 && (
                <div>
                  <h3 className="text-xs font-bold uppercase text-[#EA580C]">Important Facts</h3>
                  <ul className="mt-1 list-disc pl-5 text-sm text-[#0F172A] space-y-1">
                    {(form.important_facts || []).map((f, i) => (
                      <li key={i}>{f}</li>
                    ))}
                  </ul>
                </div>
              )}
              {form.background && (
                <div>
                  <h3 className="text-xs font-bold uppercase text-[#EA580C]">Background</h3>
                  <p className="mt-1 text-sm text-[#0F172A]">{form.background}</p>
                </div>
              )}
              {form.significance && (
                <div>
                  <h3 className="text-xs font-bold uppercase text-[#EA580C]">Significance</h3>
                  <p className="mt-1 text-sm text-[#0F172A]">{form.significance}</p>
                </div>
              )}
              {form.challenges && (
                <div>
                  <h3 className="text-xs font-bold uppercase text-[#EA580C]">Challenges</h3>
                  <p className="mt-1 text-sm text-[#0F172A]">{form.challenges}</p>
                </div>
              )}
              {form.way_forward && (
                <div>
                  <h3 className="text-xs font-bold uppercase text-[#EA580C]">Way Forward</h3>
                  <p className="mt-1 text-sm text-[#0F172A]">{form.way_forward}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


