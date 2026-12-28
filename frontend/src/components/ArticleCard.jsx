import React from 'react';
import DisclaimerBanner from './DisclaimerBanner';

export default function ArticleCard({ article, isMatch = false }) {
  return (
    <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
      <header className="flex flex-wrap items-start justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <span className="inline-flex w-fit items-center px-gutter-sm py-1 rounded-sm bg-light-secondary-container text-light-on-secondary-container font-mono text-mono-md">
              ARTICLE {article.article_number}
            </span>
            <span className="font-label text-label-sm text-light-on-surface-variant">
              {article.category} · Part III
            </span>
            {article.is_omitted && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-sm bg-light-surface-variant text-light-on-surface-variant font-mono text-[11px]">
                OMITTED
              </span>
            )}
          </div>
          <h3 className="font-headline text-headline-md text-light-on-surface leading-snug">
            {article.title}
          </h3>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
        <div className="bg-light-surface-container-low rounded p-gutter-md border border-light-outline-variant flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm text-light-primary">
            What the Constitution Text Says
          </span>
          <p className="font-body text-body-sm text-light-on-surface leading-relaxed">
            “{article.constitution_text}”
          </p>
        </div>

        <div className="flex flex-col gap-gutter-xs p-gutter-md rounded border border-light-outline-variant bg-light-surface-container-lowest">
          <span className="font-label text-label-sm text-light-on-surface">
            Plain-Language Explanation
          </span>
          <p className="font-body text-body-md text-light-on-surface text-pretty leading-relaxed">
            {isMatch && article.how_it_applies
              ? article.how_it_applies
              : article.plain_explanation}
          </p>
        </div>
      </div>

      {/* Mandatory disclaimer inside every single response card */}
      <DisclaimerBanner compact text={article.disclaimer} />
    </article>
  );
}
