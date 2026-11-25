import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'AI Candidate Ranking for Recruiters',
  description:
    'Batch-upload candidate PDF resumes and rank them against any job description with objective 0–100 AI match scores, pros, and cons.',
  alternates: {
    canonical: '/ranking',
  },
  openGraph: {
    title: 'AI Candidate Ranking for Recruiters | Kestral AI Labs',
    description:
      'Batch-upload candidate PDF resumes and rank them against any job description with objective 0–100 AI match scores, pros, and cons.',
    url: '/ranking',
  },
};

export default function RankingLayout({ children }: { children: React.ReactNode }) {
  return children;
}
