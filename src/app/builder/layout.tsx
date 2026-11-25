import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'AI ATS Resume Builder',
  description:
    'Upload your resume, tailor it to any job description with AI, edit live, and export pixel-perfect ATS-friendly vector PDFs.',
  alternates: {
    canonical: '/builder',
  },
  openGraph: {
    title: 'AI ATS Resume Builder | Kestral AI Labs',
    description:
      'Upload your resume, tailor it to any job description with AI, edit live, and export pixel-perfect ATS-friendly vector PDFs.',
    url: '/builder',
  },
};

export default function BuilderLayout({ children }: { children: React.ReactNode }) {
  return children;
}
