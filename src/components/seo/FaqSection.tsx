import React from 'react';
import { buildFaqJsonLd } from '@/lib/seo';

interface FaqItem {
  question: string;
  answer: string;
}

interface FaqSectionProps {
  id?: string;
  eyebrow?: string;
  title?: string;
  faqs: ReadonlyArray<FaqItem>;
  variant?: 'default' | 'ranking';
}

/**
 * Renders an AEO-friendly FAQ section with matching FAQPage JSON-LD structured data.
 */
export function FaqSection({
  id = 'faq',
  eyebrow = 'Frequently Asked Questions',
  title = 'Everything you need to know',
  faqs,
  variant = 'default',
}: FaqSectionProps) {
  const faqJsonLd = buildFaqJsonLd(faqs);
  const isRanking = variant === 'ranking';

  return (
    <section
      id={id}
      className={
        isRanking
          ? 'py-20 bg-[#FAFAF8] border-t border-[#E8E8E3] px-6'
          : 'py-20 bg-canvas border-t border-sand-border px-6'
      }
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <span className="text-xs font-bold tracking-widest uppercase text-sky-600">
            {eyebrow}
          </span>
          <h2
            className={
              isRanking
                ? 'text-3xl font-extrabold text-[#0F172A] tracking-tight mt-2'
                : 'text-3xl font-extrabold text-ink-dark tracking-tight mt-2'
            }
          >
            {title}
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {faqs.map((faq) => (
            <article
              key={faq.question}
              className={
                isRanking
                  ? 'rounded-2xl border border-[#E8E8E3] bg-white p-6 shadow-2xs'
                  : 'rounded-2xl border border-sand-border bg-canvas-card p-6 shadow-2xs'
              }
            >
              <h3
                className={
                  isRanking
                    ? 'text-sm font-bold text-[#0F172A] leading-snug'
                    : 'text-sm font-bold text-ink-dark leading-snug'
                }
              >
                {faq.question}
              </h3>
              <p
                className={
                  isRanking
                    ? 'mt-2.5 text-xs text-[#475569] leading-relaxed'
                    : 'mt-2.5 text-xs text-ink-muted leading-relaxed'
                }
              >
                {faq.answer}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
