import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, CheckCircle2, Clock } from 'lucide-react';
import { BLOG_POSTS, getBlogPostBySlug } from '@/lib/blog';
import { SITE_NAME, getSiteUrl } from '@/lib/seo';
import { FaqSection } from '@/components/seo/FaqSection';

interface BlogPostPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return BLOG_POSTS.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);
  if (!post) return {};

  return {
    title: post.title,
    description: post.description,
    keywords: post.keywords,
    alternates: {
      canonical: `/blog/${post.slug}`,
    },
    openGraph: {
      type: 'article',
      url: `/blog/${post.slug}`,
      title: `${post.title} | ${SITE_NAME}`,
      description: post.description,
      publishedTime: post.publishedAt,
      authors: [SITE_NAME],
    },
    twitter: {
      card: 'summary_large_image',
      title: post.title,
      description: post.description,
    },
  };
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);

  if (!post) {
    notFound();
  }

  const siteUrl = getSiteUrl();

  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.description,
    datePublished: post.publishedAt,
    dateModified: post.publishedAt,
    author: {
      '@type': 'Organization',
      name: SITE_NAME,
      url: siteUrl,
    },
    publisher: {
      '@type': 'Organization',
      name: SITE_NAME,
      logo: {
        '@type': 'ImageObject',
        url: `${siteUrl}/images/kestral-logo.jpg`,
      },
    },
    mainEntityOfPage: `${siteUrl}/blog/${post.slug}`,
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
      { '@type': 'ListItem', position: 2, name: 'Blog', item: `${siteUrl}/blog` },
      {
        '@type': 'ListItem',
        position: 3,
        name: post.title,
        item: `${siteUrl}/blog/${post.slug}`,
      },
    ],
  };

  return (
    <div className="min-h-screen bg-canvas text-ink font-sans antialiased flex flex-col justify-between">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <div>
        <header className="sticky top-0 z-50 bg-canvas/90 backdrop-blur-md border-b border-sand-border">
          <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-3">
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

            <nav className="flex items-center gap-5 text-xs sm:text-sm font-medium text-ink-muted">
              <Link href="/blog" className="hover:text-ink-dark transition-colors">
                All Articles
              </Link>
              <Link
                href={post.ctaHref}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-ink-dark hover:bg-slate-800 text-white text-xs font-semibold transition"
              >
                <span>{post.ctaLabel}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </nav>
          </div>
        </header>

        <main>
          <article className="max-w-3xl mx-auto px-6 pt-12 pb-16">
            <Link
              href="/blog"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted hover:text-ink-dark mb-8"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Blog</span>
            </Link>

            <div className="flex flex-wrap items-center gap-3 text-xs text-ink-muted mb-4">
              <span className="px-2.5 py-1 rounded-full bg-sky-50 text-sky-700 font-semibold border border-sky-200/70">
                {post.category}
              </span>
              <time dateTime={post.publishedAt}>{post.publishedAt}</time>
              <span>•</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {post.readTime}
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-extrabold text-ink-dark tracking-tight leading-[1.15]">
              {post.title}
            </h1>

            <p className="mt-5 text-base sm:text-lg text-ink-muted leading-relaxed">
              {post.description}
            </p>

            <div className="mt-10 space-y-10 border-t border-sand-border pt-10">
              {post.sections.map((section) => (
                <section key={section.heading}>
                  <h2 className="text-xl sm:text-2xl font-bold text-ink-dark tracking-tight">
                    {section.heading}
                  </h2>

                  <p className="mt-3 rounded-xl border border-sky-200/70 bg-sky-50/60 px-4 py-3 text-sm font-medium text-ink-dark leading-relaxed">
                    {section.summary}
                  </p>

                  <div className="mt-4 space-y-3 text-sm sm:text-base text-ink leading-relaxed">
                    {section.paragraphs.map((paragraph, idx) => (
                      <p key={idx}>{paragraph}</p>
                    ))}
                  </div>

                  {section.bullets && section.bullets.length > 0 && (
                    <ul className="mt-4 space-y-2.5">
                      {section.bullets.map((bullet) => (
                        <li
                          key={bullet}
                          className="flex items-start gap-2.5 text-sm sm:text-base text-ink leading-relaxed"
                        >
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-1" />
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              ))}
            </div>

            {/* Bottom CTA Card */}
            <div className="mt-14 rounded-2xl border border-sky-500/40 bg-canvas-card p-7 sm:p-8 shadow-sm text-center">
              <h2 className="text-xl font-bold text-ink-dark">
                Ready to try it yourself?
              </h2>
              <p className="mt-2 text-sm text-ink-muted max-w-lg mx-auto">
                Every new account starts with 100 free credits (2 free resume builds or 50 free candidate ranks) with zero subscription required.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <Link
                  href={post.ctaHref}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-ink-dark hover:bg-sky-600 text-white text-xs font-bold transition"
                >
                  <span>{post.ctaLabel}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href={post.secondaryCtaHref}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-sand-border hover:border-slate-300 bg-canvas text-ink-dark text-xs font-semibold transition"
                >
                  <span>{post.secondaryCtaLabel}</span>
                </Link>
              </div>
            </div>
          </article>

          <FaqSection
            faqs={post.faqs}
            title="Article FAQ"
          />
        </main>
      </div>

      <footer className="bg-canvas border-t border-sand-border py-10 px-6">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between text-xs text-ink-muted gap-4">
          <div>© {new Date().getFullYear()} Kestral AI Labs. All rights reserved.</div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link href="/" className="hover:text-ink-dark transition">Home</Link>
            <Link href="/blog" className="hover:text-ink-dark transition">Blog</Link>
            <Link href="/builder" className="hover:text-ink-dark transition">Resume Builder</Link>
            <Link href="/ranking" className="hover:text-ink-dark transition">For Recruiters</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
