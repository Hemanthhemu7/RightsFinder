import React from 'react';
import { Trash2 } from 'lucide-react';
import DisclaimerBanner from './DisclaimerBanner';

function formatUtc(isoString) {
  try {
    const dt = new Date(isoString);
    return dt.toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
  } catch {
    return isoString;
  }
}

export default function HistoryView({
  entries,
  loading,
  error,
  onReplay,
  onDelete,
  onClearAll,
}) {
  return (
    <div className="flex flex-col w-full">
      {/* Deep Navy Editorial Header Band */}
      <section className="bg-light-primary text-light-on-primary border-b border-light-primary-container">
        <div className="max-w-5xl mx-auto px-gutter-lg py-gutter-xl flex flex-wrap items-end justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs max-w-prose">
            <div className="inline-flex w-fit items-center gap-gutter-xs px-gutter-sm py-1 rounded-sm bg-light-secondary-container text-light-on-secondary-container">
              <span className="font-mono text-mono-md">SQLITE AUDIT LOG</span>
            </div>
            <h1 className="font-headline text-display-lg-mobile md:text-headline-lg text-light-on-primary">
              Recent Situation Queries
            </h1>
            <p className="font-body text-body-md text-light-on-primary-container text-balance">
              Log of past citizen queries, matched Constitutional Articles, and guardrail
              checks stored in SQLite.
            </p>
          </div>

          <div className="flex items-center gap-gutter-sm">
            <div className="bg-light-primary-container border border-accent-gold rounded px-gutter-md py-gutter-sm flex flex-col">
              <span className="font-mono text-title-lg text-light-on-primary tabular-nums">
                {entries.length}
              </span>
              <span className="font-label text-label-sm text-light-on-primary-container">
                Saved Queries
              </span>
            </div>
            {entries.length > 0 && (
              <button
                type="button"
                onClick={onClearAll}
                className="inline-flex items-center gap-1.5 px-gutter-md py-3 rounded border border-light-error-container/50 bg-light-error-container text-light-on-error-container font-label text-label-sm hover:opacity-90 transition-opacity"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
                <span>Clear All</span>
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="max-w-5xl w-full mx-auto px-gutter-lg py-gutter-xl flex flex-col gap-gutter-lg">
        {/* Mandatory Disclaimer */}
        <DisclaimerBanner />

        {loading && (
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl text-center font-body text-body-md text-light-on-surface-variant">
            Loading saved queries...
          </div>
        )}

        {error && (
          <div className="p-gutter-md rounded border border-light-error bg-light-error-container text-light-on-error-container font-body text-body-sm">
            {error}
          </div>
        )}

        {!loading && !error && entries.length === 0 && (
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl text-center flex flex-col gap-2">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              No saved queries yet
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Analyze a situation in the Situation Analyzer tab and it will be logged here
              automatically.
            </p>
          </div>
        )}

        {!loading && !error && entries.length > 0 && (
          <section className="flex flex-col gap-gutter-md">
            {entries.map((entry) => (
              <article
                key={entry.id}
                className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md"
              >
                <header className="flex flex-wrap items-center justify-between gap-gutter-md">
                  <h2 className="font-title text-title-md text-light-on-surface text-balance flex-1 min-w-[220px]">
                    “{entry.situation}”
                  </h2>
                  <span className="font-mono text-mono-md text-light-on-surface-variant tabular-nums shrink-0">
                    {formatUtc(entry.created_at)}
                  </span>
                </header>

                <div className="flex flex-wrap items-center gap-gutter-sm">
                  {entry.in_scope && entry.matched_article_numbers?.length > 0 ? (
                    entry.matched_article_numbers.map((num) => (
                      <span
                        key={num}
                        className="px-gutter-sm py-1 rounded-sm bg-light-secondary-container text-light-on-secondary-container font-mono text-mono-md"
                      >
                        ARTICLE {num}
                      </span>
                    ))
                  ) : (
                    <span className="px-gutter-sm py-1 rounded-sm bg-light-error-container text-light-on-error-container font-mono text-mono-md">
                      OUT OF SCOPE
                    </span>
                  )}
                </div>

                <footer className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant">
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    {entry.in_scope
                      ? 'Status: Matched · Grounded in Constitution'
                      : 'Guardrail: Politely declined non-constitutional query'}
                  </span>
                  <div className="flex items-center gap-gutter-xs">
                    <button
                      type="button"
                      onClick={() => onDelete(entry.id)}
                      aria-label={`Delete query ${entry.id}`}
                      className="p-2 rounded border border-light-outline-variant text-light-on-surface-variant hover:bg-light-error-container hover:text-light-on-error-container transition-colors"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onReplay(entry.situation)}
                      className="px-gutter-md py-2 rounded border border-light-outline-variant text-light-primary font-label text-label-sm hover:bg-light-surface-container-low transition-colors"
                    >
                      {entry.in_scope ? 'View Analysis' : 'View Details'}
                    </button>
                  </div>
                </footer>
              </article>
            ))}
          </section>
        )}
      </div>
    </div>
  );
}
