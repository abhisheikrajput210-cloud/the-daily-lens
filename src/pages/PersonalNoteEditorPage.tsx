import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { jsPDF } from 'jspdf';
import {
  AlignLeft,
  ArrowLeft,
  BarChart3,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileText,
  GraduationCap,
  Info,
  Lightbulb,
  Link2,
  List,
  ListOrdered,
  Loader2,
  Newspaper,
  Pencil,
  Plus,
  Printer,
  RefreshCw,
  Rocket,
  Save,
  Target,
  Trash2,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { api } from '../lib/api';
import type { Subject, UserNote } from '../../shared/types';

type SectionKey =
  | 'personal_summary'
  | 'why_in_news'
  | 'important_points'
  | 'background'
  | 'my_understanding'
  | 'exam_relevance'
  | 'quick_revision'
  | 'additional_notes';

interface SectionConfig {
  key: SectionKey;
  title: string;
  subtitle: string;
  placeholder: string;
  Icon: typeof Info;
}

const SECTIONS: SectionConfig[] = [
  {
    key: 'personal_summary',
    title: 'News in Brief',
    subtitle: 'Summarize the news in your own words...',
    placeholder: 'Write a concise summary of the news article in your own words...',
    Icon: Info,
  },
  {
    key: 'why_in_news',
    title: 'Why Is It in the News?',
    subtitle: 'Explain the importance...',
    placeholder: 'Why is this event or policy decision significant right now?',
    Icon: Lightbulb,
  },
  {
    key: 'important_points',
    title: 'Key Facts and Data',
    subtitle: 'Add important facts, figures and data...',
    placeholder: '• Repo rate / key numbers\n• Constitutional articles, committees, or dates...',
    Icon: BarChart3,
  },
  {
    key: 'background',
    title: 'Background and Context',
    subtitle: 'Provide necessary background...',
    placeholder: 'Historical, legal, or policy background needed to understand the issue...',
    Icon: FileText,
  },
  {
    key: 'my_understanding',
    title: 'My Understanding and Analysis',
    subtitle: 'Write your analysis...',
    placeholder: 'Pros, cons, challenges, way forward, and your personal analysis...',
    Icon: BookOpen,
  },
  {
    key: 'exam_relevance',
    title: 'Exam Relevance',
    subtitle: 'How is this useful for exams?...',
    placeholder: 'Prelims focus & Mains GS Paper linkage (GS1 / GS2 / GS3 / GS4)...',
    Icon: Target,
  },
  {
    key: 'quick_revision',
    title: 'Quick Revision',
    subtitle: '3-5 important points...',
    placeholder: '• Key takeaway 1\n• Key takeaway 2\n• Key takeaway 3',
    Icon: RefreshCw,
  },
  {
    key: 'additional_notes',
    title: 'Additional Personal Notes',
    subtitle: 'Any extra points...',
    placeholder: 'Extra references, PYQ connections, or revision reminders...',
    Icon: Plus,
  },
];

export function PersonalNoteEditorPage() {
  const { noteId } = useParams<{ noteId?: string }>();
  const [searchParams] = useSearchParams();
  const articleIdParam = searchParams.get('articleId');
  const navigate = useNavigate();

  const [currentNoteId, setCurrentNoteId] = useState<string | undefined>(noteId);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [saveMessage, setSaveMessage] = useState('Auto-saved just now');

  const [openSections, setOpenSections] = useState<Record<SectionKey, boolean>>({
    personal_summary: true,
    why_in_news: false,
    important_points: true,
    background: false,
    my_understanding: false,
    exam_relevance: false,
    quick_revision: true,
    additional_notes: false,
  });
  const [activeSection, setActiveSection] = useState<SectionKey>('personal_summary');
  const [showRevisionPanel, setShowRevisionPanel] = useState(true);
  const [showPreview, setShowPreview] = useState(false);
  const [articleSnippet, setArticleSnippet] = useState('');

  const [form, setForm] = useState({
    title: '',
    article_id: '' as string | null,
    article_title: '',
    article_url: '',
    article_source: '',
    subject: 'Polity and Governance',
    news_date: new Date().toISOString().slice(0, 10),
    personal_summary: '',
    why_in_news: '',
    important_points: '',
    background: '',
    my_understanding: '',
    exam_relevance: '',
    quick_revision: '',
    additional_notes: '',
    status: 'draft' as 'draft' | 'saved',
  });

  const dirtyRef = useRef(false);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const subjRes = await api.getSubjects();
        if (active) setSubjects(subjRes.subjects);

        if (noteId) {
          const res = await api.getUserNoteById(noteId);
          if (!active) return;
          const n = res.note;
          setForm({
            title: n.title,
            article_id: n.article_id || null,
            article_title: n.article_title || '',
            article_url: n.article_url || '',
            article_source: n.article_source || '',
            subject: n.subject,
            news_date: n.news_date,
            personal_summary: n.personal_summary || '',
            why_in_news: n.why_in_news || '',
            important_points: n.important_points || '',
            background: n.background || '',
            my_understanding: n.my_understanding || '',
            exam_relevance: n.exam_relevance || '',
            quick_revision: n.quick_revision || '',
            additional_notes: n.additional_notes || '',
            status: n.status,
          });
          setSaveState('saved');
          setSaveMessage('Auto-saved just now');
        } else if (articleIdParam) {
          const res = await api.getPublicArticleById(articleIdParam);
          if (!active) return;
          const a = res.article;
          setArticleSnippet(a.description || a.content_preview || '');
          setForm((prev) => ({
            ...prev,
            title: a.title,
            article_id: a.id,
            article_title: a.title,
            article_url: a.article_url,
            article_source: a.source_name,
            subject: a.subject_hint || 'Economy',
            news_date: a.published_at ? a.published_at.slice(0, 10) : prev.news_date,
            personal_summary: a.description || '',
          }));
        }
      } catch (err) {
        setSaveState('error');
        setSaveMessage((err as Error).message);
      } finally {
        if (active) setLoading(false);
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, [noteId, articleIdParam]);

  const updateField = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
    dirtyRef.current = true;
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const persistNote = async (targetStatus?: 'draft' | 'saved') => {
    if (!form.title.trim()) return;
    setSaveState('saving');
    setSaveMessage('Saving...');
    try {
      const payload: Partial<UserNote> = {
        ...form,
        status: targetStatus ?? form.status,
      };
      if (currentNoteId) {
        const res = await api.updateUserNote(currentNoteId, payload);
        setForm((prev) => ({ ...prev, status: res.note.status }));
      } else {
        const res = await api.createUserNote(payload);
        setCurrentNoteId(res.note.id);
        setForm((prev) => ({ ...prev, status: res.note.status }));
        window.history.replaceState(null, '', `/study-desk/editor/${res.note.id}`);
      }
      dirtyRef.current = false;
      setSaveState('saved');
      setSaveMessage('Auto-saved just now');
    } catch (err) {
      setSaveState('error');
      setSaveMessage((err as Error).message);
    }
  };

  useEffect(() => {
    if (loading || !dirtyRef.current || !form.title.trim()) return;
    const timer = setTimeout(() => {
      void persistNote();
    }, 1500);
    return () => clearTimeout(timer);
  }, [form, loading]);

  const wordCount = useMemo(() => {
    const allText = [
      form.title,
      form.personal_summary,
      form.why_in_news,
      form.important_points,
      form.background,
      form.my_understanding,
      form.exam_relevance,
      form.quick_revision,
      form.additional_notes,
    ]
      .join(' ')
      .trim();
    if (!allText) return 0;
    return allText.split(/\s+/).filter(Boolean).length;
  }, [form]);

  const quickRevisionItems = useMemo(() => {
    const sourceText = form.quick_revision.trim() || form.important_points.trim();
    if (!sourceText) return [];
    return sourceText
      .split(/\r?\n/)
      .map((line) => line.replace(/^[-•*]\s*/, '').trim())
      .filter(Boolean)
      .slice(0, 5);
  }, [form.quick_revision, form.important_points]);

  const insertFormat = (prefix: string, suffix = '') => {
    setOpenSections((prev) => ({ ...prev, [activeSection]: true }));
    const current = form[activeSection] || '';
    const next = current ? `${current}\n${prefix}${suffix}` : `${prefix}${suffix}`;
    updateField(activeSection, next);
  };

  const handleDuplicate = async () => {
    const res = await api.createUserNote({
      ...form,
      title: `${form.title || 'Untitled Note'} (Copy)`,
      status: 'draft',
    });
    navigate(`/study-desk/editor/${res.note.id}`);
  };

  const handleExportPdf = () => {
    const doc = new jsPDF();
    let y = 18;
    doc.setFontSize(16);
    doc.text(form.title || 'Personal Study Note', 14, y);
    y += 8;
    doc.setFontSize(10);
    doc.text(`${form.subject} | ${form.news_date}${form.article_source ? ` | Source: ${form.article_source}` : ''}`, 14, y);
    y += 10;

    for (const sec of SECTIONS) {
      const val = form[sec.key]?.trim();
      if (!val) continue;
      if (y > 265) {
        doc.addPage();
        y = 18;
      }
      doc.setFontSize(12);
      doc.text(sec.title, 14, y);
      y += 6;
      doc.setFontSize(10);
      const lines = doc.splitTextToSize(val, 180) as string[];
      for (const line of lines) {
        if (y > 278) {
          doc.addPage();
          y = 18;
        }
        doc.text(line, 14, y);
        y += 5;
      }
      y += 5;
    }

    doc.save(`${(form.title || 'personal-note').slice(0, 40).replace(/[^a-z0-9]+/gi, '-')}.pdf`);
  };

  const handleDelete = async () => {
    if (!currentNoteId) {
      navigate('/study-desk');
      return;
    }
    if (!window.confirm('Delete this personal note permanently?')) return;
    await api.deleteUserNote(currentNoteId);
    navigate('/study-desk');
  };

  const toggleQuickNoteMode = () => {
    setOpenSections({
      personal_summary: true,
      why_in_news: false,
      important_points: true,
      background: false,
      my_understanding: false,
      exam_relevance: false,
      quick_revision: true,
      additional_notes: false,
    });
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-[1400px] px-4 py-10 sm:px-8">
        <div className="h-96 animate-pulse rounded-xl border border-slate-200 bg-white" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-8 space-y-5">
      {/* Top Action Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            to="/study-desk"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#0F172A]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to My Study Desk
          </Link>
          <div className="mt-1 flex items-center gap-2.5">
            <FileText className="h-6 w-6 text-[#0F172A]" />
            <h1 className="editorial-heading text-2xl font-bold text-[#0F172A] sm:text-3xl">
              {currentNoteId ? 'Edit Personal Note' : 'New Personal Note'}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {saveState === 'saving' && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Saving...
            </span>
          )}
          {saveState !== 'saving' && saveState !== 'error' && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              {saveMessage}
            </span>
          )}
          {saveState === 'error' && (
            <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-medium text-red-700">
              {saveMessage}
            </span>
          )}

          <button
            type="button"
            onClick={toggleQuickNoteMode}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
          >
            <Zap className="h-3.5 w-3.5 text-[#EA580C]" />
            Quick Note
          </button>
          <button
            type="button"
            onClick={() => setShowPreview(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
          >
            <Eye className="h-3.5 w-3.5 text-slate-600" />
            Preview
          </button>
          <button
            type="button"
            onClick={() => void persistNote('saved')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#EA580C] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#C2410C] transition-colors"
          >
            <Save className="h-3.5 w-3.5" />
            Save Note
          </button>
        </div>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* LEFT COLUMN (8 Cols): Title Card + Accordion Editor */}
        <div className="lg:col-span-8 space-y-5">
          {/* Note Title & Meta Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-orange-200 bg-[#FFF7ED] text-[#EA580C]">
                <Newspaper className="h-6 w-6" />
              </div>
              <div className="min-w-0 flex-1 space-y-2.5">
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => updateField('title', e.target.value)}
                  placeholder="Enter note title..."
                  className="editorial-heading w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2 text-xl font-bold text-[#0F172A] placeholder:text-slate-400 focus:border-[#EA580C] focus:bg-white focus:outline-none"
                />

                <div className="flex flex-wrap items-center gap-2.5 text-xs">
                  <div className="inline-flex items-center gap-1.5 rounded-md border border-orange-200 bg-[#FFF7ED] px-2.5 py-1 text-[#C2410C]">
                    <BarChart3 className="h-3.5 w-3.5" />
                    <select
                      value={form.subject}
                      onChange={(e) => updateField('subject', e.target.value)}
                      className="bg-transparent font-semibold focus:outline-none"
                    >
                      {subjects.map((s) => (
                        <option key={s.id} value={s.name}>
                          {s.name}
                        </option>
                      ))}
                      <option value="General">General</option>
                    </select>
                  </div>

                  <div className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-slate-600">
                    <Calendar className="h-3.5 w-3.5 text-slate-500" />
                    <input
                      type="date"
                      value={form.news_date}
                      onChange={(e) => updateField('news_date', e.target.value)}
                      className="bg-transparent font-medium focus:outline-none"
                    />
                  </div>

                  {form.article_source && (
                    <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-slate-600">
                      <Link2 className="h-3.5 w-3.5 text-slate-400" />
                      From: <strong className="text-[#0F172A]">{form.article_source}</strong>
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* "Your Note" Accordion Card */}
          <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Pencil className="h-4 w-4 text-[#EA580C]" />
                <span className="text-sm font-bold text-[#0F172A]">Your Note</span>
              </div>
              <span className="text-xs font-semibold text-slate-500">
                Words: <span className="text-[#0F172A]">{wordCount}</span>
              </span>
            </div>

            {/* Formatting Toolbar */}
            <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 bg-slate-50/70 px-4 py-2 text-slate-600">
              <button
                type="button"
                onClick={() => insertFormat('**bold text**')}
                className="rounded px-2 py-1 text-xs font-bold hover:bg-slate-200/70"
                title="Bold"
              >
                B
              </button>
              <button
                type="button"
                onClick={() => insertFormat('*italic text*')}
                className="rounded px-2 py-1 text-xs italic font-serif hover:bg-slate-200/70"
                title="Italic"
              >
                I
              </button>
              <button
                type="button"
                onClick={() => insertFormat('### Heading')}
                className="rounded px-2 py-1 text-xs font-semibold hover:bg-slate-200/70"
                title="Heading"
              >
                H1
              </button>
              <div className="mx-1 h-4 w-px bg-slate-300" />
              <button
                type="button"
                onClick={() => insertFormat('• ')}
                className="rounded p-1.5 hover:bg-slate-200/70"
                title="Bullet List"
              >
                <List className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => insertFormat('1. ')}
                className="rounded p-1.5 hover:bg-slate-200/70"
                title="Numbered List"
              >
                <ListOrdered className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => insertFormat('Key Point: ')}
                className="rounded p-1.5 hover:bg-slate-200/70"
                title="Paragraph"
              >
                <AlignLeft className="h-3.5 w-3.5" />
              </button>
              <span className="ml-auto text-[11px] text-slate-400">
                Active: {SECTIONS.find((s) => s.key === activeSection)?.title}
              </span>
            </div>

            {/* Accordion Sections */}
            <div className="divide-y divide-slate-200">
              {SECTIONS.map((sec) => {
                const isOpen = openSections[sec.key];
                const IconComp = sec.Icon;
                const val = form[sec.key] || '';
                return (
                  <div key={sec.key} className="bg-white">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveSection(sec.key);
                        setOpenSections((prev) => ({ ...prev, [sec.key]: !prev[sec.key] }));
                      }}
                      className="flex w-full items-center justify-between px-5 py-3.5 text-left hover:bg-slate-50/80 transition-colors"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-orange-200 bg-[#FFF7ED] text-[#EA580C]">
                          <IconComp className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-[#0F172A]">{sec.title}</span>
                            {val.trim() && (
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                            )}
                          </div>
                          <p className="text-xs text-slate-500 truncate">{sec.subtitle}</p>
                        </div>
                      </div>
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4 shrink-0 text-slate-400" />
                      ) : (
                        <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                      )}
                    </button>

                    {isOpen && (
                      <div className="px-5 pb-4 pt-1">
                        <textarea
                          rows={4}
                          value={val}
                          onFocus={() => setActiveSection(sec.key)}
                          onChange={(e) => updateField(sec.key, e.target.value)}
                          placeholder={sec.placeholder}
                          className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-3 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#EA580C] focus:bg-white focus:outline-none"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* RIGHT SIDEBAR (4 Cols) */}
        <aside className="lg:col-span-4 space-y-5">
          {/* 1. Source Article Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0F172A]">
                <Newspaper className="h-4 w-4 text-slate-600" />
                Source Article
              </div>
              {form.article_url && (
                <a
                  href={form.article_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-100"
                >
                  Open in New Tab <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>

            {form.article_title ? (
              <>
                <h3 className="editorial-heading text-base font-bold leading-snug text-[#0F172A]">
                  {form.article_title}
                </h3>
                {(articleSnippet || form.personal_summary) && (
                  <p className="text-xs leading-relaxed text-slate-600 line-clamp-3">
                    {articleSnippet || form.personal_summary}
                  </p>
                )}
                {form.article_url && (
                  <a
                    href={form.article_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:underline"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Read Original Article →
                  </a>
                )}
              </>
            ) : (
              <p className="text-xs text-slate-500">
                This is a standalone personal note. To link a news article, click{' '}
                <span className="font-semibold text-[#EA580C]">Make My Notes</span> on any article in the News Feed.
              </p>
            )}
          </div>

          {/* 2. Quick Revision Panel */}
          <div className="rounded-2xl border border-emerald-200 bg-[#ECFDF5] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0F172A]">
                <Rocket className="h-4 w-4 text-emerald-700" />
                Quick Revision Panel
              </div>
              <button
                type="button"
                onClick={() => setShowRevisionPanel((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-[#0F172A]"
              >
                {showRevisionPanel ? 'Hide' : 'Show'}
                {showRevisionPanel ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              </button>
            </div>

            {showRevisionPanel && (
              quickRevisionItems.length > 0 ? (
                <ul className="space-y-2">
                  {quickRevisionItems.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-xs font-medium text-[#0F172A]">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-emerald-800/80">
                  Add bullet points in <strong>Quick Revision</strong> or <strong>Key Facts and Data</strong> to see your revision checklist here.
                </p>
              )
            )}
          </div>

          {/* 3. Note Tools */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-[#0F172A]">
              <Wrench className="h-4 w-4 text-slate-600" />
              Note Tools
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => void handleDuplicate()}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
              >
                <Copy className="h-3.5 w-3.5 text-slate-500" />
                Duplicate
              </button>
              <button
                type="button"
                onClick={handleExportPdf}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5 text-slate-500" />
                Export PDF
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
              >
                <Printer className="h-3.5 w-3.5 text-slate-500" />
                Print
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            </div>
          </div>

          {/* 4. Remember Card */}
          <div className="relative overflow-hidden rounded-2xl border border-amber-200 bg-[#FFFBEB] p-5">
            <div className="flex items-center gap-2 text-sm font-bold text-[#0F172A]">
              <GraduationCap className="h-4 w-4 text-[#EA580C]" />
              Remember
            </div>
            <p className="mt-1.5 text-xs text-slate-700">
              Revise regularly. You&apos;re closer to your goal!
            </p>
            <Target className="pointer-events-none absolute -bottom-3 -right-3 h-16 w-16 text-amber-300/50" />
          </div>
        </aside>
      </div>

      {/* Preview Modal */}
      {showPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="max-h-[85vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xl space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <span className="rounded bg-orange-50 px-2.5 py-0.5 text-xs font-semibold text-[#EA580C]">
                  {form.subject} • {form.news_date}
                </span>
                <h2 className="editorial-heading mt-2 text-2xl font-bold text-[#0F172A]">
                  {form.title || 'Untitled Note'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowPreview(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#0F172A]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {SECTIONS.map((sec) => {
              const val = form[sec.key]?.trim();
              if (!val) return null;
              return (
                <div key={sec.key}>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#EA580C]">
                    {sec.title}
                  </h3>
                  <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                    {val}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
