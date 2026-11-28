import { jsPDF } from 'jspdf';
import type { CurrentAffairsNote, MonthlyCompilation } from '../../shared/types';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function addWrappedSection(
  doc: jsPDF,
  heading: string,
  body: string | string[],
  state: { y: number },
  pageHeight: number,
  margin: number,
  maxWidth: number
) {
  const isArray = Array.isArray(body);
  const hasContent = isArray ? body.length > 0 : Boolean(body && body.trim());
  if (!hasContent) return;

  const ensureSpace = (needed: number) => {
    if (state.y + needed > pageHeight - margin) {
      doc.addPage();
      state.y = margin;
    }
  };

  ensureSpace(14);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(146, 64, 14); // amber-800
  doc.text(heading.toUpperCase(), margin, state.y);
  state.y += 5.5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(41, 37, 36); // stone-800

  if (isArray) {
    for (const item of body) {
      const lines = doc.splitTextToSize(`• ${item}`, maxWidth - 2);
      ensureSpace(lines.length * 4.8 + 2);
      doc.text(lines, margin + 2, state.y);
      state.y += lines.length * 4.8 + 1.5;
    }
    state.y += 2;
  } else {
    const lines = doc.splitTextToSize(body.trim(), maxWidth);
    ensureSpace(lines.length * 4.8 + 3);
    doc.text(lines, margin, state.y);
    state.y += lines.length * 4.8 + 4;
  }
}

function renderNoteToDoc(doc: jsPDF, note: CurrentAffairsNote, state: { y: number }) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 16;
  const maxWidth = pageWidth - margin * 2;

  if (state.y > pageHeight - 45) {
    doc.addPage();
    state.y = margin;
  }

  // Subject & Date
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(120, 113, 108);
  doc.text(`${note.subject.toUpperCase()}  |  ${note.news_date}`, margin, state.y);
  state.y += 6;

  // Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(28, 25, 23);
  const titleLines = doc.splitTextToSize(note.title, maxWidth);
  doc.text(titleLines, margin, state.y);
  state.y += titleLines.length * 6.2 + 4;

  addWrappedSection(doc, 'Why in News?', note.why_in_news, state, pageHeight, margin, maxWidth);
  addWrappedSection(doc, 'News Summary', note.news_summary, state, pageHeight, margin, maxWidth);
  addWrappedSection(doc, 'Important Facts', note.important_facts, state, pageHeight, margin, maxWidth);
  addWrappedSection(doc, 'Background', note.background, state, pageHeight, margin, maxWidth);
  addWrappedSection(doc, 'Significance', note.significance, state, pageHeight, margin, maxWidth);
  addWrappedSection(doc, 'Challenges / Concerns', note.challenges, state, pageHeight, margin, maxWidth);
  addWrappedSection(doc, 'Way Forward', note.way_forward, state, pageHeight, margin, maxWidth);
  addWrappedSection(doc, 'Exam Relevance', note.exam_relevance, state, pageHeight, margin, maxWidth);
  addWrappedSection(doc, 'Prelims Facts', note.prelims_facts, state, pageHeight, margin, maxWidth);
  addWrappedSection(doc, 'Mains Perspective', note.mains_perspective, state, pageHeight, margin, maxWidth);

  const sourceLine = `${note.source_article_title ? `${note.source_article_title} — ` : ''}${note.source_name || 'Original Source'} (${note.source_url || 'N/A'})`;
  addWrappedSection(doc, 'Source', sourceLine, state, pageHeight, margin, maxWidth);
}

export function exportSingleNotePdf(note: CurrentAffairsNote): void {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const margin = 16;
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(28, 25, 23);
  doc.text('The Daily Lens – Current Affairs & Exam Notes', margin, 14);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(120, 113, 108);
  doc.text('Read the News. Understand the Issue. Make Better Notes.', margin, 19);
  doc.setDrawColor(214, 211, 209);
  doc.line(margin, 22, pageWidth - margin, 22);

  const state = { y: 30 };
  renderNoteToDoc(doc, note, state);

  const safeSlug = note.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 50);
  doc.save(`TheDailyLens-${note.news_date}-${safeSlug || 'note'}.pdf`);
}

export function exportCompilationPdf(compilation: MonthlyCompilation): void {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const margin = 16;
  const pageWidth = doc.internal.pageSize.getWidth();
  const maxWidth = pageWidth - margin * 2;
  const monthLabel = `${MONTH_NAMES[(compilation.month - 1) % 12]} ${compilation.year}`;

  // Cover Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(28, 25, 23);
  doc.text('The Daily Lens – Current Affairs & Exam Notes', margin, 22);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(146, 64, 14);
  doc.text(`${compilation.title} (${monthLabel})`, margin, 31);

  if (compilation.description) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(87, 83, 78);
    const descLines = doc.splitTextToSize(compilation.description, maxWidth);
    doc.text(descLines, margin, 38);
  }

  doc.setDrawColor(214, 211, 209);
  doc.line(margin, 50, pageWidth - margin, 50);

  const notes = compilation.notes || [];
  const state = { y: 58 };

  notes.forEach((note, idx) => {
    if (idx > 0) {
      doc.addPage();
      state.y = margin;
    }
    renderNoteToDoc(doc, note, state);
  });

  doc.save(`TheDailyLens-Compilation-${monthLabel.replace(/\s+/g, '-')}.pdf`);
}
