import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Candidate Ranker Workspace',
  robots: {
    index: false,
    follow: false,
  },
};

export default function RankingAppLayout({ children }: { children: React.ReactNode }) {
  return children;
}
