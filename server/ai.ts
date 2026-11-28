import type { CurrentAffairsNote } from '../shared/types.js';
import { EXAM_AI_SYSTEM_PROMPT } from '../shared/topics.js';

interface ArticleInput {
  title: string;
  description: string;
  content_preview?: string;
  source_name: string;
  source_url: string;
  published_at: string;
  subject_hint?: string;
}

function buildTemplateDraft(article: ArticleInput): Partial<CurrentAffairsNote> {
  const newsDate = (article.published_at || new Date().toISOString()).slice(0, 10);
  const subject = article.subject_hint || 'Polity and Governance';
  const desc = (article.description || '').trim();
  const preview = (article.content_preview || '').trim();

  const facts: string[] = [];
  if (article.source_name) facts.push(`Reported by: ${article.source_name} (${newsDate}).`);
  if (desc) facts.push(`Key detail from article: ${desc}`);

  return {
    title: article.title,
    news_date: newsDate,
    subject,
    why_in_news: desc || `Recent development reported by ${article.source_name}: ${article.title}.`,
    news_summary:
      preview && preview !== desc
        ? `${desc}\n\n${preview.replace(/\[\d+\s*chars\]/gi, '').trim()}`
        : desc || 'Not available in the provided article preview. Please read the original source and summarize in 3â€“6 concise sentences.',
    important_facts: facts,
    background: '',
    significance: '',
    challenges: '',
    way_forward: '',
    exam_relevance: `Subject: ${subject}. Review syllabus linkage for UPSC Prelims & Mains.`,
    prelims_facts: '',
    mains_perspective: '',
    source_name: article.source_name,
    source_url: article.source_url,
    source_article_title: article.title,
  };
}

export async function generateNoteDraft(
  article: ArticleInput
): Promise<{ draft: Partial<CurrentAffairsNote>; provider: 'gemini' | 'structured-template' }> {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  if (!geminiKey) {
    return { draft: buildTemplateDraft(article), provider: 'structured-template' };
  }

  const userPrompt = `Convert the following news article metadata into structured Current Affairs notes. Return ONLY valid JSON matching these keys:
title, news_date, subject, why_in_news, news_summary, important_facts (array of strings), background, significance, challenges, way_forward, exam_relevance, prelims_facts, mains_perspective.

Article Metadata:
Headline: ${article.title}
Date: ${(article.published_at || '').slice(0, 10)}
Suggested Subject: ${article.subject_hint || 'General'}
Source Name: ${article.source_name}
Source URL: ${article.source_url}
Description: ${article.description}
Content Preview: ${article.content_preview || 'Not available'}`;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: EXAM_AI_SYSTEM_PROMPT }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.2,
          },
        }),
      }
    );

    if (!res.ok) {
      console.warn('Gemini API error, falling back to structured template:', res.status);
      return { draft: buildTemplateDraft(article), provider: 'structured-template' };
    }

    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return { draft: buildTemplateDraft(article), provider: 'structured-template' };
    }

    const parsed = JSON.parse(rawText) as Partial<CurrentAffairsNote>;
    return {
      provider: 'gemini',
      draft: {
        ...buildTemplateDraft(article),
        ...parsed,
        important_facts: Array.isArray(parsed.important_facts) ? parsed.important_facts : [],
        source_name: article.source_name,
        source_url: article.source_url,
        source_article_title: article.title,
      },
    };
  } catch (err) {
    console.warn('AI draft generation failed, using template fallback:', err);
    return { draft: buildTemplateDraft(article), provider: 'structured-template' };
  }
}
