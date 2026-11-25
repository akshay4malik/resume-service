/**
 * @file src/lib/seo.ts
 * @description Centralized SEO & AEO configuration, canonical URL helpers, and JSON-LD schemas.
 */

export const SITE_NAME = 'Kestral AI Labs';
export const SITE_TITLE = 'Kestral AI Labs - ATS Resume Builder & AI Candidate Ranking';
export const SITE_DESCRIPTION =
  'Design ATS-optimized resumes tailored to any job description and batch-rank candidates with explainable AI scoring.';

export function getSiteUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : '') ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '') ||
    'https://kestral.ai';

  return raw.replace(/\/+$/, '');
}

export const HOME_FAQS = [
  {
    question: 'What is Kestral AI Labs?',
    answer:
      'Kestral AI Labs is an AI-powered career and recruiting platform offering an ATS Resume Builder for job seekers and an AI Candidate Ranking engine for recruiters. Users can tailor resumes to specific job descriptions and export vector PDFs, or batch-score candidate resumes against a job description on a 0–100 scale.',
  },
  {
    question: 'How does the AI ATS Resume Builder work?',
    answer:
      'Upload an existing resume (PDF or DOCX) or start from a template, paste your target job description, and Kestral AI optimizes your bullet points, keywords, and formatting for Applicant Tracking Systems. You can edit every section live and download a clean vector PDF.',
  },
  {
    question: 'How much does Kestral AI Labs cost?',
    answer:
      'Kestral AI Labs uses a pay-as-you-go credit model with zero monthly subscriptions. New accounts receive 100 free starter credits on signup (enough for 2 free resume builds or 50 candidate resume ranks). Additional resume builds cost 50 credits ($1 / ₹50) and candidate ranking costs 2 credits ($0.04 / ₹2) per resume.',
  },
  {
    question: 'Are the resume templates ATS-friendly?',
    answer:
      'Yes. All resume templates use clean single- or structured-column layouts, standard machine-readable typography, and vector PDF rendering so Applicant Tracking Systems can accurately parse your contact details, work history, skills, and education.',
  },
];

export const RANKING_FAQS = [
  {
    question: 'How does Kestral AI Candidate Ranking score resumes?',
    answer:
      'You provide a job description and upload a batch of candidate resumes in PDF format. Kestral AI evaluates each candidate against the role requirements and returns an objective 0–100 match score along with explainable pros, cons, and key qualification remarks.',
  },
  {
    question: 'How many resumes can recruiters rank at once?',
    answer:
      'Recruiters can batch-upload multiple PDF resumes into a single project, process them in batches, and sort and review the ranked shortlist.',
  },
  {
    question: 'What does AI Candidate Ranking cost?',
    answer:
      'Candidate ranking costs 2 credits per resume ($0.04 USD or ₹2 INR per candidate). New users get 100 free starter credits on signup, allowing up to 50 free candidate evaluations with no subscription required.',
  },
];

export function buildOrganizationJsonLd(siteUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_NAME,
    url: siteUrl,
    logo: `${siteUrl}/images/kestral-logo.jpg`,
    description: SITE_DESCRIPTION,
  };
}

export function buildSoftwareApplicationJsonLd(siteUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: SITE_NAME,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    url: siteUrl,
    description: SITE_DESCRIPTION,
    offers: {
      '@type': 'Offer',
      price: '1.00',
      priceCurrency: 'USD',
      description: 'Pay-as-you-go credits starting at $1 per resume build and $0.04 per candidate rank; 100 free credits on signup.',
    },
    featureList: [
      'AI ATS Resume Builder & Keyword Tailoring',
      'Live Resume Editor with Vector PDF Export',
      'Batch AI Candidate Resume Ranking (0–100 Match Score)',
      'Explainable Candidate Pros, Cons, and Shortlist Export',
    ],
  };
}

export function buildFaqJsonLd(faqs: ReadonlyArray<{ question: string; answer: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}
