import React, { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import DisclaimerBanner from './DisclaimerBanner';

const QUICK_KEYWORDS = [
  'arrest',
  'education',
  'equality',
  'speech',
  'caste',
  'child labour',
  'religion',
  'writ',
];

function highlightText(text, query) {
  const q = query.trim();
  if (!q || !text) return text;
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = String(text).split(new RegExp(`(${escaped})`, 'gi'));
  return parts.map((part, idx) =>
    part.toLowerCase() === q.toLowerCase() ? (
      <mark
        key={idx}
        className="bg-light-secondary-container text-light-on-secondary-container px-0.5 rounded-sm font-semibold"
      >
        {part}
      </mark>
    ) : (
      part
    )
  );
}

export default function BrowseArticlesView({ articles, categories, loading, error }) {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [showOmitted, setShowOmitted] = useState(true);
  const [sortBy, setSortBy] = useState('order'); // 'order' | 'title'

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const tokens = q ? q.split(/\s+/).filter(Boolean) : [];

    const matched = articles.filter((art) => {
      if (!showOmitted && art.is_omitted) return false;
      if (selectedCategory !== 'All' && art.category !== selectedCategory) return false;
      if (tokens.length === 0) return true;
      const haystack = [
        art.article_number,
        art.title,
        art.category,
        art.constitution_text,
        art.plain_explanation,
      ]
        .join(' ')
        .toLowerCase();
      return tokens.every((token) => haystack.includes(token));
    });

    if (sortBy === 'title') {
      return [...matched].sort((a, b) => a.title.localeCompare(b.title));
    }
    return matched;
  }, [articles, selectedCategory, searchQuery, showOmitted, sortBy]);

  const hasFilters = selectedCategory !== 'All' || searchQuery.trim() !== '' || !showOmitted;

  return (
    <div className="flex flex-col w-full">
      {/* Deep Navy Editorial Header Band */}
      <section className="bg-light-primary text-light-on-primary border-b border-light-primary-container">
        <div className="max-w-5xl mx-auto px-gutter-lg py-gutter-xl flex flex-wrap items-end justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs max-w-prose">
            <div className="inline-flex w-fit items-center gap-gutter-xs px-gutter-sm py-1 rounded-sm bg-light-secondary-container text-light-on-secondary-container">
              <span className="font-mono text-mono-md">CONSTITUTION OF INDIA · PART III</span>
            </div>
            <h1 className="font-headline text-display-lg-mobile md:text-headline-lg text-light-on-primary">
              Fundamental Rights Directory (Articles 12–35)
            </h1>
            <p className="font-body text-body-md text-light-on-primary-container text-balance">
              Search across Article numbers, titles, official text, and plain-language explanations.
            </p>
          </div>

          <div className="bg-light-primary-container border border-accent-gold rounded px-gutter-md py-gutter-sm flex flex-col">
            <span className="font-mono text-title-lg text-light-on-primary tabular-nums">
              {filteredArticles.length}/{articles.length}
            </span>
            <span className="font-label text-label-sm text-light-on-primary-container">
              Articles Shown
            </span>
          </div>
        </div>
      </section>

      <div className="max-w-5xl w-full mx-auto px-gutter-lg py-gutter-xl flex flex-col gap-gutter-xl">
        {/* Search, Quick Keywords, Sort & Category Filters */}
        <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter-md items-end">
            <label className="md:col-span-9 flex flex-col gap-gutter-xs">
              <span className="font-label text-label-lg text-light-on-surface">
                Search Constitutional Articles
              </span>
              <div className="relative flex items-center">
                <Search
                  className="w-5 h-5 absolute left-3 text-light-on-surface-variant pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Try multi-word search: e.g., '21A education' or 'arrest lawyer'..."
                  className="w-full pl-10 pr-10 py-3 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-body-md placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 text-light-on-surface-variant hover:text-light-primary"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </label>

            <label className="md:col-span-3 flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-on-surface">Sort by</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full px-3 py-3 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-body-sm focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              >
                <option value="order">Article Number (12–35)</option>
                <option value="title">Title (A–Z)</option>
              </select>
            </label>
          </div>

          {/* Quick Keyword Chips */}
          <div className="flex flex-wrap items-center gap-gutter-xs">
            <span className="font-label text-label-sm text-light-on-surface-variant mr-1">
              Quick search:
            </span>
            {QUICK_KEYWORDS.map((kw) => (
              <button
                key={kw}
                type="button"
                onClick={() => setSearchQuery(kw)}
                className="px-2.5 py-1 rounded bg-light-surface-container-low text-light-primary font-mono text-[12px] hover:bg-light-secondary-container hover:text-light-on-secondary-container transition-colors"
              >
                {kw}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-gutter-sm pt-2 border-t border-light-outline-variant">
            <div className="flex flex-wrap items-center gap-gutter-sm">
              {['All', ...categories].map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedCategory(cat)}
                    className={`inline-flex items-center px-gutter-md py-2 rounded-full font-label text-label-sm transition-colors duration-150 ${
                      active
                        ? 'bg-light-primary text-light-on-primary border border-light-primary'
                        : 'border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-secondary-container hover:text-light-on-secondary-container'
                    }`}
                  >
                    {cat === 'All' ? 'All (12–35)' : cat}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-gutter-md">
              <label className="inline-flex items-center gap-2 font-body text-body-sm text-light-on-surface-variant cursor-pointer">
                <input
                  type="checkbox"
                  checked={showOmitted}
                  onChange={(e) => setShowOmitted(e.target.checked)}
                  className="rounded border-light-outline-variant text-light-primary focus:ring-light-primary"
                />
                <span>Show omitted (31, 31D, 32A)</span>
              </label>

              {hasFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('All');
                    setSearchQuery('');
                    setShowOmitted(true);
                  }}
                  className="font-label text-label-sm text-light-secondary hover:underline"
                >
                  Reset filters
                </button>
              )}
            </div>
          </div>
        </section>

        <DisclaimerBanner />

        {loading && (
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl text-center font-body text-body-md text-light-on-surface-variant">
            Loading Constitutional Articles...
          </div>
        )}

        {error && (
          <div className="p-gutter-md rounded border border-light-error bg-light-error-container text-light-on-error-container font-body text-body-sm">
            {error}
          </div>
        )}

        {!loading && !error && filteredArticles.length === 0 && (
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl text-center space-y-2">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              No matching Articles found
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Try a broader keyword or reset your filters to view all Articles 12–35.
            </p>
          </div>
        )}

        {!loading && !error && filteredArticles.length > 0 && (
          <section className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md items-stretch">
            {filteredArticles.map((art) => (
              <article
                key={art.article_number}
                className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-sm hover:border-light-primary transition-colors duration-150"
              >
                <header className="flex flex-wrap items-center justify-between gap-gutter-sm">
                  <span className="px-gutter-sm py-1 rounded-sm bg-light-secondary-container text-light-on-secondary-container font-mono text-mono-md">
                    ARTICLE {highlightText(art.article_number, searchQuery)}
                  </span>
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    {art.category}
                  </span>
                </header>
                <h2 className="font-headline text-headline-md text-light-on-surface">
                  {highlightText(art.title, searchQuery)}
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant leading-relaxed flex-1">
                  {highlightText(art.plain_explanation, searchQuery)}
                </p>
                <div className="pt-2">
                  <DisclaimerBanner compact text={art.disclaimer} />
                </div>
              </article>
            ))}
          </section>
        )}
      </div>
    </div>
  );
}
