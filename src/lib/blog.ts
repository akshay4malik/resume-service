/**
 * @file src/lib/blog.ts
 * @description Structured blog posts for Kestral AI Labs (SEO + AEO).
 */

export interface BlogSection {
  heading: string;
  /** Concise 40-60 word direct answer for AEO / featured snippets */
  summary: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface BlogPost {
  slug: string;
  title: string;
  description: string;
  publishedAt: string;
  readTime: string;
  category: 'Job Seekers' | 'Recruiters';
  keywords: string[];
  ctaLabel: string;
  ctaHref: string;
  secondaryCtaLabel: string;
  secondaryCtaHref: string;
  sections: BlogSection[];
  faqs: Array<{ question: string; answer: string }>;
}

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: 'how-kestral-ai-ats-resume-builder-works',
    title: 'How Kestral AI’s ATS Resume Builder Helps You Pass Screening and Land More Interviews',
    description:
      'Learn how Kestral AI Labs turns your existing resume into a tailored, ATS-ready PDF—preserving your projects, grades, and experience while upgrading every bullet for recruiter impact.',
    publishedAt: '2026-11-25',
    readTime: '5 min read',
    category: 'Job Seekers',
    keywords: [
      'AI ATS resume builder',
      'Google XYZ resume formula',
      'ATS-friendly PDF resume',
      'resume keyword optimization',
      'Kestral AI Labs resume builder',
    ],
    ctaLabel: 'Open AI Resume Builder',
    ctaHref: '/builder',
    secondaryCtaLabel: 'View Pricing (100 Free Credits)',
    secondaryCtaHref: '/#pricing',
    sections: [
      {
        heading: 'Why Most AI Resume Tools Hurt Your Application',
        summary:
          'Generic AI resume writers often invent buzzwords, drop important details like GPAs or projects, and export flattened PDFs that Applicant Tracking Systems struggle to read. Kestral AI Labs is built to preserve your real achievements, tailor them to the job description, and export clean, machine-readable PDFs.',
        paragraphs: [
          'If you have ever pasted your resume into a generic AI chat tool, you have probably seen two frustrating problems: either it invents skills and metrics you never had, or it quietly deletes your Projects and Certifications sections to make the text shorter.',
          'Even worse, many online resume builders export image-like PDFs. They may look polished to the human eye, but Applicant Tracking Systems (ATS) struggle to extract the text—causing qualified candidates to get filtered out before a recruiter ever reviews their profile.',
        ],
      },
      {
        heading: 'Step 1: Accurate Resume Parsing Without Losing Your History',
        summary:
          'When you upload your PDF resume to Kestral AI Labs, every section is extracted into a clean structure that preserves your exact dates, grades, certifications, and standalone projects—without inventing placeholder details.',
        paragraphs: [
          'Getting started takes seconds: upload your existing PDF resume, and Kestral AI organizes your background into structured sections ready for tailoring. Unlike tools that flatten or summarize away your details, our parser is built around strict accuracy:',
        ],
        bullets: [
          'No made-up details: Missing fields are left blank rather than filled with generic placeholder dates or locations.',
          'Exact academic records: Degrees, institutions, graduation years, and GPA or CGPA scores are preserved verbatim.',
          'Projects stay intact: Dedicated project sections remain distinct with their links and technical highlights instead of getting merged into work history.',
          'Hackathons and certifications respected: Short-term competitions are not mislabeled as ongoing jobs, and industry certifications (such as AWS, Google Cloud, or Azure) are always retained.',
        ],
      },
      {
        heading: 'Step 2: Review and Edit Live Before Spending Credits',
        summary:
          'Before running AI optimization, you can review and edit every section of your parsed resume in a live studio editor—ensuring your baseline facts are complete before you spend a single credit.',
        paragraphs: [
          'Once your resume is imported, you can inspect and update every detail—contact info, work experience, skills, projects, education, and awards—right inside the Resume Builder studio.',
          'You can also paste the exact Job Description you are targeting along with custom instructions (for example, highlighting backend systems or tailoring for an entry-level role), giving you full control over the final direction.',
        ],
      },
      {
        heading: 'Step 3: High-Impact Bullet Rewriting & Keyword Alignment',
        summary:
          'Kestral AI upgrades your experience and project bullets using the Google XYZ impact format—action verb, context, and measurable outcome—while naturally aligning relevant keywords from your target job description.',
        paragraphs: [
          'Recruiters spend only seconds scanning each resume. Kestral AI sharpens your wording so every line earns its space:',
        ],
        bullets: [
          'Results-driven phrasing: Bullets follow a clear Action Verb + What You Built + Measurable Impact structure.',
          'No passive filler: Weak phrases like "Responsible for", "Assisted with", and "Worked on" are replaced with direct, confident language.',
          'Tailored to the role: Relevant terms from your target Job Description are woven naturally into your skills and achievements without fabricating experience.',
          'Smart 1-page discipline: For students and early-career applicants, Kestral AI keeps summaries tight and focuses space on high-signal projects so everything fits cleanly on one page.',
        ],
      },
      {
        heading: 'Step 4: 7 Recruiter-Approved Templates & Clean PDF Export',
        summary:
          'Switch instantly between 7 ATS-ready resume templates—including Professional Classic, Modern Minimal, Academic CV, and Tech Startup—and download a crisp, selectable PDF ready for any job portal.',
        paragraphs: [
          'Every template in Kestral AI Labs is designed for both human readability and automated ATS parsing. Headings, bullet points, and clickable links remain crisp and selectable—never blurred or trapped inside images.',
          'Whether you are applying to corporate finance, software engineering, consulting, or academic research, you can preview your resume across all 7 layouts and download your PDF anytime.',
        ],
      },
      {
        heading: 'Simple Pay-As-You-Go Pricing With Zero Subscriptions',
        summary:
          'Every new account receives 100 free starter credits—enough for 2 full AI resume builds. Additional builds cost a flat 50 credits ($1 USD or ₹50 INR) with unlimited edits and downloads and no monthly subscription.',
        paragraphs: [
          'You shouldn’t have to pay a recurring monthly fee just to update your resume. With Kestral AI Labs, you get 100 free credits when you sign up, and only pay a flat $1 (₹50) per AI build when you need more.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Does Kestral AI invent fake metrics or drop my projects?',
        answer:
          'No. Your companies, job titles, dates, GPAs, certifications, and standalone projects are preserved, and job-description keywords are aligned strictly to your real background.',
      },
      {
        question: 'Are the exported PDFs compatible with major ATS platforms?',
        answer:
          'Yes. Resumes are exported as clean, text-selectable PDFs with clear section hierarchy so Applicant Tracking Systems can parse your details accurately.',
      },
      {
        question: 'How much does one AI resume build cost?',
        answer:
          'Each AI resume build costs 50 credits ($1 USD or ₹50 INR). Every new account starts with 100 free credits on signup—covering 2 full builds with no subscription required.',
      },
    ],
  },
  {
    slug: 'how-kestral-ai-candidate-ranking-works',
    title: 'Inside Kestral AI Candidate Ranking: How Recruiters Screen & Shortlist Resumes in Minutes',
    description:
      'See how Kestral AI Labs helps recruiters and hiring managers batch-upload candidate PDFs, score every applicant 0–100 against a job description, and review explainable shortlists.',
    publishedAt: '2026-11-25',
    readTime: '4 min read',
    category: 'Recruiters',
    keywords: [
      'AI candidate ranking',
      'batch resume screening',
      'ATS candidate scoring',
      'recruiter resume ranker',
      'Kestral AI Labs',
    ],
    ctaLabel: 'Explore AI Candidate Ranker',
    ctaHref: '/ranking',
    secondaryCtaLabel: 'Launch Ranker Workspace',
    secondaryCtaHref: '/ranking/app',
    sections: [
      {
        heading: 'The Problem With Manual Resume Screening',
        summary:
          'Hiring teams often receive hundreds of PDFs for a single role, spending hours skimming inconsistent formats. Kestral AI Candidate Ranking automates first-pass screening by scoring every resume 0–100 against your job description with clear written reasoning.',
        paragraphs: [
          'When an open role attracts 200+ applicants, manual screening quickly turns into guesswork. Strong candidates get missed due to unusual resume layouts, while keyword-stuffed resumes eat up valuable interview slots.',
          'Kestral AI Candidate Ranking is built for recruiters, founders, and hiring managers who want fast, consistent, and transparent candidate shortlists without complex enterprise software.',
        ],
      },
      {
        heading: 'Step 1: Anchor Every Search to Your Job Description',
        summary:
          'Each hiring workflow lives in its own project tied to your exact job description, ensuring every candidate resume is evaluated consistently against the same role requirements.',
        paragraphs: [
          'Inside the Candidate Ranker workspace, you create a project and paste your Job Description—including must-have skills, experience level, and domain expectations.',
          'Separating roles into dedicated projects lets you manage multiple openings at once, return to previous shortlists anytime, and evaluate every applicant against the exact same criteria.',
        ],
      },
      {
        heading: 'Step 2: Batch-Upload Candidate Resumes With Ease',
        summary:
          'Upload a batch of candidate PDF resumes in one go and track live progress as each applicant is evaluated—without losing your queue if you navigate away.',
        paragraphs: [
          'Instead of opening resumes one by one in separate tabs, simply drop your batch of candidate PDFs into the project.',
          'Your queue is saved securely in your workspace, and you can download any candidate’s original PDF directly from the results table whenever you are ready to reach out.',
        ],
      },
      {
        heading: 'Step 3: Objective 0–100 Scoring With Written Reasoning',
        summary:
          'Rather than giving you an unexplained "match" label, Kestral AI assigns every candidate a 0–100 score paired with concise, plain-English reasoning covering strengths and gaps against your job description.',
        paragraphs: [
          'A score alone isn’t enough to make a hiring decision. Every evaluated resume in Kestral AI includes:',
        ],
        bullets: [
          '0–100 Job Match Score: A clear, consistent benchmark across your entire applicant pool.',
          'Explainable Reasoning: A concise summary explaining why the candidate fits—or where key qualifications are missing.',
          'Fair, Reliable Billing: Files are tracked individually so you are never double-charged for the same resume during batch runs.',
          'Instant Shortlist Sorting: Surface your top-scoring candidates immediately and move straight to screening calls.',
        ],
      },
      {
        heading: 'Transparent Pricing: $0.04 (₹2) Per Candidate',
        summary:
          'Candidate ranking costs just 2 credits per resume ($0.04 USD or ₹2 INR), with 100 free starter credits on signup (50 free candidate evaluations) and zero monthly subscriptions.',
        paragraphs: [
          'Whether you are reviewing 20 applicants for a niche engineering role or 500 resumes for a campus hiring drive, you only pay for the exact resumes you rank. Evaluating 100 candidates costs just $4 (₹200)—saving hours of manual review.',
        ],
      },
    ],
    faqs: [
      {
        question: 'What does Kestral AI return for each ranked candidate?',
        answer:
          'Each candidate receives an objective 0–100 match score against your job description, plain-English reasoning highlighting strengths and gaps, and one-click access to download their original PDF.',
      },
      {
        question: 'Can I manage multiple open roles at the same time?',
        answer:
          'Yes. Each role is organized as its own project with its own job description, uploaded resumes, and ranked shortlist.',
      },
      {
        question: 'How many candidates can I rank for free?',
        answer:
          'New accounts receive 100 free starter credits upon signup. At 2 credits per resume, you can evaluate up to 50 candidate resumes completely free.',
      },
    ],
  },
];

export function getBlogPostBySlug(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((post) => post.slug === slug);
}
