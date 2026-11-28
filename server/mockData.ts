import type { CurrentAffairsNote, MonthlyCompilation, NewsArticle, Subject } from '../shared/types.js';
import { DEFAULT_SUBJECTS } from '../shared/topics.js';

const today = new Date().toISOString().slice(0, 10);
const yesterdayDate = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
const currentMonth = new Date().getMonth() + 1;
const currentYear = new Date().getFullYear();

export const SEED_SUBJECTS: Subject[] = DEFAULT_SUBJECTS.map((s, idx) => ({
  id: `subj-${idx + 1}`,
  name: s.subject,
  slug: s.slug,
  description: s.description,
}));

export const MOCK_GNEWS_ARTICLES: Omit<NewsArticle, 'id' | 'fetched_at' | 'created_at'>[] = [
  {
    gnews_article_id: 'mock-rbi-mpc-2026',
    title: 'RBI Monetary Policy Committee Holds Repo Rate Steady Amid Core Inflation Watch',
    description:
      'The Reserve Bank of India Monetary Policy Committee voted to keep the benchmark repo rate unchanged while retaining a neutral stance to balance growth and food inflation.',
    content_preview:
      'The six-member Monetary Policy Committee (MPC) of the Reserve Bank of India concluded its bi-monthly review today, keeping the policy repo rate steady at 6.50 percent while emphasizing vigilance on food price volatility... [250 chars limit]',
    image_url: null,
    source_name: 'The Hindu BusinessLine',
    source_url: 'https://www.thehindubusinessline.com',
    article_url: 'https://www.thehindubusinessline.com/economy/rbi-mpc-repo-rate-review-sample',
    published_at: `${today}T08:30:00Z`,
    category: 'business',
    country: 'in',
    language: 'en',
    subject_hint: 'Economy',
    saved_for_later: false,
  },
  {
    gnews_article_id: 'mock-sc-article-21',
    title: 'Supreme Court Clarifies Procedural Safeguards Under Environmental Impact Assessment Rules',
    description:
      'A three-judge bench of the Supreme Court underscored that public consultation and independent appraisal are mandatory before granting ex-post-facto environmental clearances.',
    content_preview:
      'The Supreme Court of India reiterated that environmental jurisprudence rests on the precautionary principle and sustainable development, holding that post-facto clearances cannot bypass statutory public hearings... [250 chars limit]',
    image_url: null,
    source_name: 'Indian Express',
    source_url: 'https://indianexpress.com',
    article_url: 'https://indianexpress.com/article/india/sc-eia-safeguards-sample',
    published_at: `${today}T06:15:00Z`,
    category: 'nation',
    country: 'in',
    language: 'en',
    subject_hint: 'Polity and Governance',
    saved_for_later: false,
  },
  {
    gnews_article_id: 'mock-isro-space-docking',
    title: 'ISRO Completes Autonomous Orbit Precision Test Ahead of Next-Gen Space Station Module',
    description:
      'Indian Space Research Organisation engineers validated key autonomous rendezvous and docking algorithms required for future Bharatiya Antariksh Station missions.',
    content_preview:
      'ISRO scientists at the Space Applications Centre successfully demonstrated autonomous relative navigation sensors in orbit, marking a milestone toward Indiaâ€™s planned orbital station... [250 chars limit]',
    image_url: null,
    source_name: 'Press Information Bureau',
    source_url: 'https://pib.gov.in',
    article_url: 'https://pib.gov.in/PressReleasePage.aspx?PRID=mock-isro-docking',
    published_at: `${yesterdayDate}T11:45:00Z`,
    category: 'science',
    country: 'in',
    language: 'en',
    subject_hint: 'Science and Technology',
    saved_for_later: false,
  },
  {
    gnews_article_id: 'mock-ramsar-wetlands',
    title: 'Two Coastal Wetlands in Peninsular India Proposed for Ramsar Convention Designation',
    description:
      'The Ministry of Environment, Forest and Climate Change has forwarded ecological dossiers for two estuarine wetlands supporting migratory bird flyways.',
    content_preview:
      'India continues to expand its network of Ramsar sites under the 1971 Convention on Wetlands, with new nominations highlighting mangrove restoration and community-led fisheries... [250 chars limit]',
    image_url: null,
    source_name: 'Down To Earth',
    source_url: 'https://www.downtoearth.org.in',
    article_url: 'https://www.downtoearth.org.in/wildlife-biodiversity/ramsar-wetlands-sample',
    published_at: `${yesterdayDate}T09:20:00Z`,
    category: 'science',
    country: 'in',
    language: 'en',
    subject_hint: 'Environment',
    saved_for_later: false,
  },
  {
    gnews_article_id: 'mock-bimstec-maritime',
    title: 'BIMSTEC Member States Adopt Joint Framework for Maritime Transport and Blue Economy',
    description:
      'Foreign ministers from Bay of Bengal nations signed a regional maritime cooperation pact aimed at lowering port turnaround times and enhancing coastal resilience.',
    content_preview:
      'Member countries of BIMSTEC agreed to harmonize coastal shipping standards and establish a shared maritime information exchange network in the Bay of Bengal... [250 chars limit]',
    image_url: null,
    source_name: 'The Hindu',
    source_url: 'https://www.thehindu.com',
    article_url: 'https://www.thehindu.com/news/international/bimstec-maritime-framework-sample',
    published_at: `${yesterdayDate}T05:10:00Z`,
    category: 'world',
    country: 'in',
    language: 'en',
    subject_hint: 'International Relations',
    saved_for_later: false,
  },
  {
    gnews_article_id: 'mock-pm-poshan-audit',
    title: 'Parliamentary Committee Reviews Nutritional Outcomes Under PM POSHAN Scheme',
    description:
      'The Standing Committee recommended regular social audits, fortified millet inclusion, and timely honorarium disbursements for school cooks.',
    content_preview:
      'Reviewing implementation across rural districts, the Parliamentary Standing Committee emphasized decentralized procurement of local millets and real-time nutrition monitoring... [250 chars limit]',
    image_url: null,
    source_name: 'Livemint',
    source_url: 'https://www.livemint.com',
    article_url: 'https://www.livemint.com/news/india/pm-poshan-parliamentary-review-sample',
    published_at: `${today}T04:50:00Z`,
    category: 'nation',
    country: 'in',
    language: 'en',
    subject_hint: 'Social Issues',
    saved_for_later: false,
  },
];

export const SEED_NOTES: CurrentAffairsNote[] = [
  {
    id: 'note-seed-1',
    article_id: null,
    title: 'RBI Monetary Policy Framework & Repo Rate Decision',
    news_date: today,
    subject: 'Economy',
    why_in_news:
      'The Reserve Bank of India (RBI) Monetary Policy Committee (MPC) retained the policy repo rate and maintained a neutral stance amid evolving food inflation and domestic growth indicators.',
    news_summary:
      'The six-member Monetary Policy Committee reviewed macroeconomic conditions and voted to keep the benchmark repo rate unchanged. The central bank noted that while core inflation remains moderate, seasonal food price pressures require close monitoring. Liquidity management measures will continue to align overnight money market rates with the policy rate.',
    important_facts: [
      'MPC consists of 6 members: 3 from RBI (including the Governor as ex-officio Chairperson) and 3 external members appointed by the Central Government.',
      'Statutory basis: Section 45ZB of the Reserve Bank of India Act, 1934 (amended in 2016).',
      'Inflation target under the Flexible Inflation Targeting (FIT) framework: 4% CPI inflation with a +/- 2% tolerance band.',
      'Repo rate is the rate at which the RBI lends short-term funds to commercial banks against government securities.',
    ],
    background:
      'India formally adopted the Flexible Inflation Targeting (FIT) framework in 2016 based on the Urjit Patel Committee recommendations. Under this framework, the Government of India, in consultation with the RBI, notifies the inflation target every five years.',
    significance:
      'Economic: Stable policy rates provide predictability for corporate borrowing, MSME credit, and home loan EMIs while anchoring inflation expectations.',
    challenges:
      'Supply-side shocks from erratic monsoon patterns, global crude oil volatility, and vegetable price spikes can keep headline CPI elevated even when core inflation cools.',
    way_forward:
      'Coordinate monetary policy with supply-side fiscal measures such as buffer stock releases, cold-chain infrastructure investment, and agricultural market reforms.',
    exam_relevance:
      'UPSC Prelims (Monetary Policy tools, MPC composition) and Mains GS Paper III (Indian Economy, Inclusive Growth, Inflation Management).',
    prelims_facts:
      'RBI Governor holds a casting vote in case of a tie in MPC. Decisions are taken by majority vote.',
    mains_perspective:
      'Evaluate the effectiveness of the Flexible Inflation Targeting framework in balancing price stability with post-pandemic growth.',
    source_name: 'The Hindu BusinessLine',
    source_url: 'https://www.thehindubusinessline.com/economy/rbi-mpc-repo-rate-review-sample',
    source_article_title: 'RBI Monetary Policy Committee Holds Repo Rate Steady Amid Core Inflation Watch',
    status: 'published',
    created_by: 'admin',
    created_at: `${today}T09:00:00Z`,
    updated_at: `${today}T09:00:00Z`,
    published_at: `${today}T09:00:00Z`,
  },
  {
    id: 'note-seed-2',
    article_id: null,
    title: 'Environmental Impact Assessment (EIA) & Precautionary Principle',
    news_date: yesterdayDate,
    subject: 'Polity and Governance',
    why_in_news:
      'The Supreme Court reiterated that mandatory public consultation and prior environmental appraisal under the EIA Notification cannot be bypassed through routine ex-post-facto clearances.',
    news_summary:
      'A three-judge bench emphasized that environmental clearance is a statutory safeguard under the Environment (Protection) Act, 1986. Granting retrospective approval to industrial projects undermines public participation and ecological accountability. The Court directed regulatory authorities to strictly enforce prior assessment norms.',
    important_facts: [
      'Statutory basis: Environment (Protection) Act, 1986; EIA Notification, 2006.',
      'Key stages of EIA: Screening, Scoping, Public Consultation, and Appraisal.',
      'Constitutional provisions: Article 21 (Right to clean environment), Article 48A (DPSP), and Article 51A(g) (Fundamental Duty).',
      'National Green Tribunal (NGT) Act, 2010 empowers NGT to hear environmental disputes.',
    ],
    background:
      'The EIA Notification, 2006 classifies projects into Category A (appraised at the national level by MoEFCC) and Category B (appraised at the state level by SEIAA).',
    significance:
      'Governance & Environmental: Strengthens rule of law, participatory democracy through gram sabhas/public hearings, and sustainable infrastructure planning.',
    challenges:
      'Delays in appraisal timelines, lack of independent baseline ecological data, and weak post-clearance compliance monitoring.',
    way_forward:
      'Digitize environmental compliance tracking via the PARIVESH portal while preserving rigorous independent scientific scrutiny.',
    exam_relevance:
      'UPSC Prelims (EIA 2006 categories, Article 48A/51A(g)) and Mains GS Paper II (Governance, Judiciary) & GS Paper III (Environmental Conservation).',
    prelims_facts:
      'Category A projects require prior clearance from the Central Government (MoEFCC) and cannot skip scoping/public hearing unless specifically exempted.',
    mains_perspective:
      'Balancing ease of doing business with the precautionary principle in environmental governance.',
    source_name: 'Indian Express',
    source_url: 'https://indianexpress.com/article/india/sc-eia-safeguards-sample',
    source_article_title: 'Supreme Court Clarifies Procedural Safeguards Under Environmental Impact Assessment Rules',
    status: 'published',
    created_by: 'admin',
    created_at: `${yesterdayDate}T12:00:00Z`,
    updated_at: `${yesterdayDate}T12:00:00Z`,
    published_at: `${yesterdayDate}T12:00:00Z`,
  },
];

export const SEED_COMPILATIONS: MonthlyCompilation[] = [
  {
    id: 'comp-seed-1',
    title: `Monthly Current Affairs Digest`,
    month: currentMonth,
    year: currentYear,
    description:
      'Curated revision compilation of key Economy, Polity, Environment, and Science & Tech notes published this month.',
    status: 'published',
    note_ids: ['note-seed-1', 'note-seed-2'],
    created_at: `${today}T10:00:00Z`,
    published_at: `${today}T10:00:00Z`,
  },
];
