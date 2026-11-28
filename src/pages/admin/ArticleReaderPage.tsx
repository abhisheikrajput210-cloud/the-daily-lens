import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Calendar, ExternalLink, FileEdit } from 'lucide-react';
import { api } from '../../lib/api';
import type { NewsArticle } from '../../../shared/types';

export function ArticleReaderPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [article, setArticle] = useState<NewsArticle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    api
      .getArticleById(id)
      .then((res) => setArticle(res.article))
      .catch((err) => setError((err as Error).message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="w-full px-4 py-12 sm:px-8">
        <div className="h-80 animate-pulse rounded-xl border border-slate-200 bg-white" />
      </div>
    );
  }

  if (error || !article) {
    return (
      <div className="w-full px-4 py-16 text-center sm:px-8">
        <h1 className="editorial-heading text-2xl font-bold text-[#0F172A]">Article Not Found</h1>
        <p className="mt-2 text-sm text-slate-600">{error}</p>
        <Link to="/admin" className="mt-4 inline-flex items-center gap-1 text-sm text-[#EA580C] hover:underline">
          <ArrowLeft className="h-4 w-4" /> Back to News Collection
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full px-4 py-8 sm:px-8">
      <Link
        to="/admin"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0F172A]"
      >
        <ArrowLeft className="h-4 w-4" /> Back to News Collection
      </Link>

      <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-6 sm:p-10">
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
          <span className="rounded bg-slate-100 px-2.5 py-0.5 font-semibold text-[#0F172A]">
            {article.source_name}
          </span>
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5" />
            {article.published_at.slice(0, 10)}
          </span>
          {article.subject_hint && (
            <span className="rounded bg-amber-50 px-2 py-0.5 font-medium text-amber-900">
              {article.subject_hint}
            </span>
          )}
          <span className="rounded bg-slate-50 px-2 py-0.5 text-slate-400 border border-slate-200">
            Unpublished API Article
          </span>
        </div>

        <h1 className="editorial-heading mt-4 text-2xl font-bold leading-snug text-[#0F172A] sm:text-3xl">
          {article.title}
        </h1>

        {article.image_url && (
          <img
            src={article.image_url}
            alt={article.title}
            className="mt-6 max-h-80 w-full rounded-xl object-cover border border-slate-200"
          />
        )}

        <div className="mt-6 space-y-4 text-[#0F172A]">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
              Description (from GNews)
            </h2>
            <p className="leading-relaxed">{article.description || 'No description provided.'}</p>
          </div>

          {article.content_preview && article.content_preview !== article.description && (
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Content Preview (Truncated by API)
              </h2>
              <p className="leading-relaxed text-slate-700">{article.content_preview}</p>
            </div>
          )}
        </div>

        {/* Free-plan 250-char notice */}
        <div className="mt-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-950">
          <AlertCircle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Short API Preview Notice</p>
            <p className="mt-0.5 leading-relaxed">
              The GNews API returns only a short summary/preview (up to 250 characters on the free plan). Please read the complete report on the original publisher&apos;s website before writing your Current Affairs notes.
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-slate-200 pt-6">
          <button
            type="button"
            onClick={() => navigate(`/admin/editor?articleId=${encodeURIComponent(article.id)}`)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0F172A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-600"
          >
            <FileEdit className="h-4 w-4 text-[#EA580C]" />
            Make Current Affairs Notes
          </button>

          <a
            href={article.article_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-[#0F172A] hover:bg-slate-50"
          >
            Open Original Article <ExternalLink className="h-4 w-4" />
          </a>
        </div>
      </div>
    </div>
  );
}


