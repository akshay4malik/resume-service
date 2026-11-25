import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, BookOpen, Clock, Sparkles } from 'lucide-react';
import { BLOG_POSTS } from '@/lib/blog';

export const metadata: Metadata = {
  title: 'Blog — ATS Resume Optimization & AI Recruiting Guides',
  description:
    'Deep dives into how Kestral AI Labs builds ATS-friendly vector resumes and ranks candidate batches with explainable AI.',
  alternates: {
    canonical: '/blog',
  },
  openGraph: {
    title: 'Blog | Kestral AI Labs',
    description:
      'Deep dives into how Kestral AI Labs builds ATS-friendly vector resumes and ranks candidate batches with explainable AI.',
    url: '/blog',
  },
};

export default function BlogIndexPage() {
  return (
    <div className="min-h-screen bg-canvas text-ink font-sans antialiased flex flex-col justify-between">
      <div>
        <header className="sticky top-0 z-50 bg-canvas/90 backdrop-blur-md border-b border-sand-border">
          <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-3 group">
              <div className="w-8 h-8 rounded-xl overflow-hidden border border-sand-border bg-white">
                <img
                  src="/images/kestral-logo.jpg"
                  alt="Kestral AI Labs"
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="font-bold text-base tracking-tight text-ink-dark">
                Kestral AI Labs
              </span>
            </Link>

            <nav className="flex items-center gap-6 text-xs sm:text-sm font-medium text-ink-muted">
              <Link href="/builder" className="hover:text-ink-dark transition-colors">
                Resume Builder
              </Link>
              <Link href="/ranking" className="hover:text-ink-dark transition-colors">
                For Recruiters
              </Link>
              <Link
                href="/builder"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-ink-dark hover:bg-slate-800 text-white text-xs font-semibold transition"
              >
                <span>Get Started</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </nav>
          </div>
        </header>

        <main className="max-w-5xl mx-auto px-6 py-16">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-canvas-card border border-sand-border text-xs font-semibold text-ink-muted mb-5">
              <BookOpen className="w-3.5 h-3.5 text-sky-600" />
              <span>Engineering &amp; Product Guides</span>
            </div>
            <h1 className="text-4xl sm:text-5xl font-extrabold text-ink-dark tracking-tight">
              Kestral AI Labs Blog
            </h1>
            <p className="mt-4 text-base text-ink-muted leading-relaxed">
              Learn how our ATS Resume Builder and AI Candidate Ranking engine work under the hood—and how to get better hiring and job-search outcomes.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {BLOG_POSTS.map((post) => (
              <article
                key={post.slug}
                className="group rounded-2xl border border-sand-border bg-canvas-card p-7 shadow-2xs hover:border-sky-500/60 transition flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-ink-muted mb-4">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sky-50 text-sky-700 font-semibold border border-sky-200/70">
                      <Sparkles className="w-3 h-3" />
                      {post.category}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {post.readTime}
                    </span>
                  </div>

                  <h2 className="text-xl font-bold text-ink-dark leading-snug group-hover:text-sky-700 transition-colors">
                    <Link href={`/blog/${post.slug}`}>{post.title}</Link>
                  </h2>

                  <p className="mt-3 text-sm text-ink-muted leading-relaxed">
                    {post.description}
                  </p>
                </div>

                <div className="mt-6 pt-5 border-t border-sand-border flex items-center justify-between text-xs">
                  <time dateTime={post.publishedAt} className="text-ink-subtle">
                    {post.publishedAt}
                  </time>
                  <Link
                    href={`/blog/${post.slug}`}
                    className="inline-flex items-center gap-1.5 font-semibold text-sky-700 hover:text-sky-800"
                  >
                    <span>Read article</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </main>
      </div>

      <footer className="bg-canvas border-t border-sand-border py-10 px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between text-xs text-ink-muted gap-4">
          <div>© {new Date().getFullYear()} Kestral AI Labs. All rights reserved.</div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link href="/" className="hover:text-ink-dark transition">Home</Link>
            <Link href="/builder" className="hover:text-ink-dark transition">Resume Builder</Link>
            <Link href="/ranking" className="hover:text-ink-dark transition">For Recruiters</Link>
            <Link href="/privacy" className="hover:text-ink-dark transition">Privacy</Link>
            <Link href="/terms" className="hover:text-ink-dark transition">Terms</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
