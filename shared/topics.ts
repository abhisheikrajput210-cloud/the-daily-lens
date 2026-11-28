export interface TopicGroup {
  subject: string;
  slug: string;
  description: string;
  topics: string[];
}

export const DEFAULT_SUBJECTS: TopicGroup[] = [
  {
    subject: 'Polity and Governance',
    slug: 'polity-and-governance',
    description: 'Constitution, Parliament, Supreme Court judgments, bills, acts, and governance reforms.',
    topics: [
      'Constitution',
      'Parliament',
      'Supreme Court of India',
      'Government policies',
      'Constitutional bodies',
      'Governance',
      'Important bills and acts',
    ],
  },
  {
    subject: 'Economy',
    slug: 'economy',
    description: 'RBI monetary policy, inflation, GDP, Union Budget, banking, and economic schemes.',
    topics: [
      'RBI',
      'Indian economy',
      'Inflation',
      'GDP',
      'Budget',
      'Banking',
      'Economic surveys',
      'Government economic schemes',
    ],
  },
  {
    subject: 'Environment',
    slug: 'environment',
    description: 'Climate change, biodiversity, national parks, wildlife conservation, and global conventions.',
    topics: [
      'Climate change',
      'Biodiversity',
      'National parks',
      'Wildlife',
      'Pollution',
      'Environmental conventions',
    ],
  },
  {
    subject: 'International Relations',
    slug: 'international-relations',
    description: 'India and neighbouring countries, global summits, treaties, and international organizations.',
    topics: [
      'India and neighbouring countries',
      'International organizations',
      'Treaties',
      'Summits',
      'Bilateral relations',
    ],
  },
  {
    subject: 'Science and Technology',
    slug: 'science-and-technology',
    description: 'ISRO space missions, artificial intelligence, defence technology, and biotechnology.',
    topics: [
      'Space missions',
      'Artificial intelligence',
      'Defence technology',
      'Biotechnology',
      'Scientific discoveries',
    ],
  },
  {
    subject: 'Social Issues',
    slug: 'social-issues',
    description: 'Education, public health, women and children welfare, poverty, and social justice.',
    topics: [
      'Education',
      'Health',
      'Women and children',
      'Poverty',
      'Social justice',
    ],
  },
  {
    subject: 'Geography',
    slug: 'geography',
    description: 'Monsoon, disasters, rivers, agriculture, mineral resources, and physical geography.',
    topics: [
      'Agriculture',
      'Monsoon and weather',
      'Natural disasters',
      'Rivers and water resources',
    ],
  },
  {
    subject: 'Art and Culture',
    slug: 'art-and-culture',
    description: 'Heritage sites, historical monuments, classical arts, and GI-tagged cultural traditions.',
    topics: [
      'Heritage',
      'Historical monuments',
      'Classical arts',
      'Cultural events',
    ],
  },
];

export const EXAM_AI_SYSTEM_PROMPT = `You are an expert Current Affairs educator and examination-oriented note-making assistant.

Your task is to convert a news article into concise, accurate, structured, and useful Current Affairs notes for Indian competitive examination preparation, especially UPSC Civil Services.

IMPORTANT INSTRUCTIONS:

1. Focus only on the actual news and its examination relevance.
2. Do not create a generic article summary.
3. Explain the news in simple, clear, student-friendly language.
4. Preserve the original meaning and important facts.
5. Never invent facts, dates, figures, institutions, government schemes, laws, or quotations.
6. If information is missing, write 'Not available in the provided article' or leave the field empty.
7. Distinguish clearly between:
   - Facts stated in the article
   - Background knowledge
   - Analysis or interpretation
8. Include only relevant background information.
9. Avoid unnecessary details, repetition, sensational language, and editorial bias.
10. Do not copy the entire original article.
11. Do not reproduce copyrighted article text.
12. Write original summaries and concise educational notes.
13. Include the original article source and URL.
14. Do not automatically publish the generated notes.
15. The generated content must remain editable by the administrator.`;


/** Infer a UPSC subject from article title and description when no explicit subject_hint is set. */
export function inferSubjectHint(title: string, description = ''): string {
  const text = `${title} ${description}`.toLowerCase();
  if (/\b(rbi|repo|bank|banks|banking|inflation|gdp|budget|economy|economic|rupee|sensex|nifty|stock|tax|gst|finance|fiscal|trade|tariff|export|import|sebi|loan)\b/.test(text)) {
    return 'Economy';
  }
  if (/\b(climate|environment|pollution|wildlife|biodiversity|forest|tiger|national park|carbon|emission|green|renewable|solar|hydrogen|species|wetland)\b/.test(text)) {
    return 'Environment';
  }
  if (/\b(isro|space|satellite|ai|artificial intelligence|tech|technology|cyber|quantum|nuclear|missile|defence|defense|drdo|science|robot|rocket|5g|6g)\b/.test(text)) {
    return 'Science and Technology';
  }
  if (/\b(india.*us|india.*china|india.*russia|india.*eu|treaty|summit|diplomat|foreign|bilateral|un|nato|g20|brics|ukraine|pakistan|bangladesh|nepal|china|trump|global)\b/.test(text)) {
    return 'International Relations';
  }
  if (/\b(heritage|monument|temple|museum|art|culture|classical|festival|literature|cinema|film|drama|music|dance|unesco|box office)\b/.test(text)) {
    return 'Art and Culture';
  }
  if (/\b(monsoon|weather|cyclone|flood|earthquake|river|mountain|himalaya|geography|landslide|drought|rainfall|map)\b/.test(text)) {
    return 'Geography';
  }
  if (/\b(education|health|hospital|women|child|children|poverty|social|tribal|welfare|scheme|marathon|sports|cricket|test match|medal|police)\b/.test(text)) {
    return 'Social Issues';
  }
  return 'Polity and Governance';
}
