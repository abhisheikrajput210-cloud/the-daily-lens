import { readFileSync, writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const storePath = join(__dirname, '../server/data/store.json');
const store = JSON.parse(readFileSync(storePath, 'utf8'));

const articles = store.articles || [];
const existingNotes = store.notes || [];

// Subject mapping by keyword
function guessSubject(title, desc) {
  const text = (title + ' ' + (desc || '')).toLowerCase();
  if (/rbi|repo|inflation|gdp|economy|budget|banking|rupee|gold|market|finance|fiscal/.test(text)) return 'Economy';
  if (/parliament|constitution|court|supreme|lok sabha|rajya|governance|bill|act|election|cbi|judiciary/.test(text)) return 'Polity and Governance';
  if (/climate|environment|pollution|wildlife|biodiversity|forest|water|conservation|wetland|species/.test(text)) return 'Environment';
  if (/india.*eu|india.*us|india.*china|treaty|diplomat|sanction|g20|un|nato|international|foreign|bilateral/.test(text)) return 'International Relations';
  if (/isro|space|satellite|ai|technology|cyber|quantum|nuclear|missile|defence|drdo/.test(text)) return 'Science and Technology';
  if (/education|health|women|child|poverty|social|tribal|scheduled|caste|welfare|scheme/.test(text)) return 'Social Issues';
  if (/geography|map|river|mountain|himalaya|monsoon|earthquake|disaster|flood/.test(text)) return 'Geography';
  if (/art|culture|heritage|monument|museum|classical|festival|literature|language/.test(text)) return 'Art and Culture';
  return 'Polity and Governance';
}

function subjectToSlug(s) {
  return s.toLowerCase().replace(/ and /g, '-and-').replace(/ /g, '-');
}

// Pick 12 diverse articles
const picked = articles.slice(0, 12);
const today = new Date().toISOString().split('T')[0];

const newNotes = picked.map((article, i) => {
  const subject = guessSubject(article.title, article.description);
  return {
    id: `auto-note-${Date.now()}-${i}`,
    title: article.title,
    subject: subject,
    subject_slug: subjectToSlug(subject),
    news_date: article.publishedAt ? article.publishedAt.split('T')[0] : today,
    status: 'published',
    source_url: article.url,
    source_name: article.source?.name || 'News Source',
    summary: article.description || article.title,
    content: `## Why in News\n${article.description || article.title}\n\n## Key Facts\n- Published by: ${article.source?.name || 'News Source'}\n- Date: ${article.publishedAt ? article.publishedAt.split('T')[0] : today}\n\n## Context\n${article.content || article.description || 'Read the full article for detailed information.'}\n\n## UPSC Relevance\nThis topic is relevant for GS Paper relevant to ${subject}.`,
    tags: [],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    published_at: new Date().toISOString(),
  };
});

store.notes = [...existingNotes, ...newNotes];
writeFileSync(storePath, JSON.stringify(store, null, 2));
console.log(`✅ Added ${newNotes.length} published notes. Total notes: ${store.notes.length}`);
newNotes.forEach(n => console.log(`  [${n.subject}] ${n.title.substring(0, 60)}`));
