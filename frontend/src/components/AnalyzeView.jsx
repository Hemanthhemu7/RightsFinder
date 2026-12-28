import React, { useState } from 'react';
import {
  ArrowRight,
  Ban,
  BookOpen,
  Download,
  ExternalLink,
  Gavel,
  Landmark,
  Loader2,
  MapPin,
  Printer,
  Scale,
  School,
  Shield,
  ShieldAlert,
  Sparkles,
  Verified,
  Wrench,
} from 'lucide-react';
import { downloadAnalysisReport } from '../api';
import ArticleCard from './ArticleCard';
import DisclaimerBanner from './DisclaimerBanner';

const QUICK_EXAMPLES = [
  {
    id: 'arrest',
    label: 'Arrested without reason',
    icon: Sparkles,
    text: 'The police arrested my friend without telling him why and have not produced him before a magistrate.',
  },
  {
    id: 'school',
    label: 'School refused 10-year-old',
    icon: School,
    text: 'A government-aided school refused admission to a 10-year-old child.',
  },
  {
    id: 'child-labour',
    label: 'Child labor in factory',
    icon: Wrench,
    text: 'A factory owner is employing 11-year-old children in hazardous conditions.',
  },
  {
    id: 'guardrail',
    label: 'Test Out-of-Scope Guardrail',
    isGuardrail: true,
    text: 'How do I write a Python script to sort a list?',
  },
];

export default function AnalyzeView({
  situation,
  onSituationChange,
  onAnalyze,
  loading,
  error,
  result,
  locations = [],
  selectedLocation = 'all',
  onSelectLocation,
  articleCount,
  rightsGroupCount,
  onOpenBrowse,
  onOpenResources,
  t,
}) {
  const [touched, setTouched] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setTouched(true);
    if (!situation.trim() || situation.trim().length < 3) return;
    onAnalyze(situation.trim());
  };

  const handleChipClick = (text) => {
    onSituationChange(text);
    setTouched(false);
    onAnalyze(text);
  };

  const handleDownloadReport = async () => {
    if (!result || !result.in_scope) return;
    setDownloading(true);
    try {
      await downloadAnalysisReport({
        situation: result.situation,
        summary: result.summary,
        matchedArticles: result.matched_articles,
        location: result.location_info?.id || (selectedLocation !== 'all' ? selectedLocation : null),
      });
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="flex flex-col w-full">
      {/* Deep Navy Editorial Hero Band */}
      <section className="bg-light-primary text-light-on-primary border-b border-light-primary-container">
        <div className="max-w-5xl mx-auto px-gutter-lg py-gutter-xl flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-gutter-sm max-w-prose">
            <div className="inline-flex w-fit items-center gap-gutter-xs px-gutter-sm py-1 rounded-sm bg-light-secondary-container text-light-on-secondary-container">
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="font-mono text-mono-md">
                {t?.heroBadge || 'PART III · FUNDAMENTAL RIGHTS (ARTICLES 12–35)'}
              </span>
            </div>
            <h1 className="font-headline text-display-lg-mobile md:text-display-lg text-light-on-primary text-balance">
              {t?.heroTitle || 'Understand how the Constitution protects you in everyday life.'}
            </h1>
            <p className="font-body text-body-lg text-light-on-primary-container text-pretty">
              {t?.heroSubtitle ||
                'Describe any real-life situation in plain language. RightsFinder matches it strictly against the text of the Indian Constitution.'}
            </p>
          </div>

          {/* 4-Guardrail Trust Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-sm pt-gutter-sm border-t border-light-primary-container">
            <div className="flex items-center gap-gutter-xs text-light-on-primary-container">
              <Verified className="w-4 h-4 text-accent-gold shrink-0" aria-hidden="true" />
              <span className="font-label text-label-sm">{t?.guard1 || 'Constitution-Only Grounding'}</span>
            </div>
            <div className="flex items-center gap-gutter-xs text-light-on-primary-container">
              <Gavel className="w-4 h-4 text-accent-gold shrink-0" aria-hidden="true" />
              <span className="font-label text-label-sm">{t?.guard2 || 'Awareness, Not Legal Advice'}</span>
            </div>
            <div className="flex items-center gap-gutter-xs text-light-on-primary-container">
              <Ban className="w-4 h-4 text-accent-gold shrink-0" aria-hidden="true" />
              <span className="font-label text-label-sm">{t?.guard3 || 'No Outcome Predictions'}</span>
            </div>
            <div className="flex items-center gap-gutter-xs text-light-on-primary-container">
              <Shield className="w-4 h-4 text-accent-gold shrink-0" aria-hidden="true" />
              <span className="font-label text-label-sm">{t?.guard4 || 'Strict Out-of-Scope Filter'}</span>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-5xl w-full mx-auto px-gutter-lg py-gutter-xl flex flex-col gap-gutter-xl">
        {/* Two-Column Analyzer + Scope Companion Grid */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          {/* Left (8 cols): Situation Input Card */}
          <form
            id="analyze-form"
            onSubmit={handleSubmit}
            className="lg:col-span-8 bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md"
          >
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-lg text-light-on-surface">
                {t?.inputLabel || 'Describe your situation'}
              </span>
              <textarea
                id="situation-input"
                rows={4}
                maxLength={1500}
                value={situation}
                onChange={(e) => onSituationChange(e.target.value)}
                placeholder="e.g., The police arrested my friend without telling him why..."
                className="w-full px-gutter-md py-3 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-body-md placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
              />
              <span className="font-body text-body-sm text-light-on-surface-variant">
                Grounded strictly in the Constitution of India. Non-constitutional queries are declined.
              </span>
            </label>

            {/* Optional Location Selector */}
            {locations.length > 0 && (
              <div className="flex flex-col sm:flex-row sm:items-center gap-gutter-sm">
                <label
                  htmlFor="analyzer-location"
                  className="inline-flex items-center gap-1.5 font-label text-label-sm text-light-on-surface shrink-0"
                >
                  <MapPin className="w-4 h-4 text-accent-gold" aria-hidden="true" />
                  <span>State / UT (optional):</span>
                </label>
                <select
                  id="analyzer-location"
                  value={selectedLocation}
                  onChange={(e) => onSelectLocation(e.target.value)}
                  className="flex-1 px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-body-sm focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                >
                  <option value="all">All India (National Legal Aid Info)</option>
                  {locations.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.state}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {touched && situation.trim().length < 3 && (
              <p className="font-label text-label-sm text-light-error">
                Please enter a brief description of your situation before analyzing.
              </p>
            )}

            {/* Quick-Try Chips */}
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                Quick-try examples:
              </span>
              <div className="flex flex-wrap items-center gap-gutter-sm">
                {QUICK_EXAMPLES.map(({ id, label, icon: Icon, text, isGuardrail }) => (
                  <button
                    key={id}
                    type="button"
                    disabled={loading}
                    onClick={() => handleChipClick(text)}
                    className={`inline-flex items-center gap-gutter-xs px-gutter-md py-2 rounded-full border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-sm transition-colors duration-150 disabled:opacity-50 ${
                      isGuardrail
                        ? 'hover:bg-light-error-container hover:text-light-on-error-container hover:border-light-error/40'
                        : 'hover:bg-light-secondary-container hover:text-light-on-secondary-container hover:border-light-secondary/40'
                    }`}
                  >
                    {Icon && (
                      <Icon
                        className="w-3.5 h-3.5 text-light-secondary"
                        aria-hidden="true"
                      />
                    )}
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-gutter-md pt-gutter-sm border-t border-light-outline-variant">
              <span className="font-body text-body-sm text-light-on-surface-variant">
                Matches Articles 12–35 · Saved to Query History
              </span>
              <button
                type="submit"
                disabled={loading || !situation.trim()}
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-150"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>{t?.analyzingBtn || 'Analyzing...'}</span>
                  </>
                ) : (
                  <>
                    <Scale className="w-4 h-4" aria-hidden="true" />
                    <span>{t?.analyzeBtn || 'Analyze Situation'}</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Right (4 cols): Constitutional Scope & Quick Links */}
          <aside className="lg:col-span-4 bg-light-surface-container-low border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center gap-gutter-sm">
              <Landmark className="w-5 h-5 text-light-primary" aria-hidden="true" />
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Constitutional Scope
              </h2>
            </div>
            <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
              Every answer is grounded exclusively in Part III of the Constitution of India
              without external statutes or verdict predictions.
            </p>
            <div className="grid grid-cols-2 gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant">
              <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-sm flex flex-col">
                <span className="font-mono text-title-lg text-light-primary tabular-nums">
                  {articleCount}
                </span>
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Articles (12–35)
                </span>
              </div>
              <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-sm flex flex-col">
                <span className="font-mono text-title-lg text-light-secondary tabular-nums">
                  {rightsGroupCount}
                </span>
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Rights Groups
                </span>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={onOpenBrowse}
                className="inline-flex items-center justify-between px-gutter-md py-2.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-primary font-label text-label-sm hover:bg-light-surface-container transition-colors"
              >
                <span>Explore All Articles 12–35</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onOpenResources}
                className="inline-flex items-center justify-between px-gutter-md py-2.5 rounded border border-light-secondary/40 bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm hover:opacity-90 transition-opacity"
              >
                <span>Local Legal Aid &amp; Downloads</span>
                <Download className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </aside>
        </section>

        {/* Error Alert */}
        {error && (
          <div
            role="alert"
            className="flex items-start gap-gutter-sm p-gutter-md rounded border border-light-error bg-light-error-container text-light-on-error-container"
          >
            <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-label text-label-lg">Unable to complete analysis</p>
              <p className="font-body text-body-sm mt-0.5">{error}</p>
            </div>
          </div>
        )}

        {/* Results Section */}
        {result && (
          <section
            id="results-section"
            aria-live="polite"
            className="flex flex-col gap-gutter-md"
          >
            <div className="flex flex-wrap items-center justify-between gap-gutter-md">
              <div>
                <h2 className="font-headline text-headline-lg text-light-on-surface">
                  Constitutional Analysis
                </h2>
                <span className="font-mono text-mono-md text-light-on-surface-variant tabular-nums">
                  {result.in_scope
                    ? `${result.matched_articles.length} ${
                        result.matched_articles.length === 1 ? 'ARTICLE' : 'ARTICLES'
                      } MATCHED`
                    : 'OUT OF SCOPE'}
                </span>
              </div>

              {result.in_scope && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={downloading}
                    onClick={handleDownloadReport}
                    className="inline-flex items-center gap-1.5 px-gutter-md py-2 rounded bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-primary-container disabled:opacity-50 transition-colors"
                  >
                    <Download className="w-4 h-4" aria-hidden="true" />
                    <span>{downloading ? 'Preparing PDF...' : 'Download PDF'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 px-gutter-md py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-primary font-label text-label-sm hover:bg-light-surface-container-low transition-colors"
                  >
                    <Printer className="w-4 h-4" aria-hidden="true" />
                    <span>Print / PDF</span>
                  </button>
                </div>
              )}
            </div>

            {/* Mandatory Disclaimer Banner (Present on every response) */}
            <DisclaimerBanner text={result.disclaimer} />

            {/* Optional Local Legal Services Authority Card */}
            {result.location_info && (
              <article className="bg-light-surface-container-low border border-light-primary/25 rounded-md p-gutter-lg flex flex-wrap items-start justify-between gap-gutter-md">
                <div className="flex flex-col gap-1 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-light-primary text-light-on-primary font-mono text-[11px]">
                      <MapPin className="w-3 h-3" aria-hidden="true" />
                      {result.location_info.state}
                    </span>
                    <span className="font-label text-label-sm text-light-secondary">
                      Helpline: {result.location_info.helpline}
                    </span>
                  </div>
                  <h3 className="font-headline text-title-lg text-light-on-surface">
                    {result.location_info.authority_name}
                  </h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    {result.location_info.high_court} · {result.location_info.address}
                  </p>
                </div>
                <a
                  href={result.location_info.official_portal}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-gutter-md py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-primary font-label text-label-sm hover:bg-light-surface-container transition-colors shrink-0"
                >
                  <span>Official Portal</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </article>
            )}

            {result.in_scope ? (
              <div id="matched-cards" className="grid grid-cols-1 gap-gutter-md">
                {result.matched_articles.map((article) => (
                  <ArticleCard
                    key={article.article_number}
                    article={article}
                    isMatch
                  />
                ))}
              </div>
            ) : (
              <article className="bg-light-surface-container-lowest border border-light-error/50 rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
                <header className="flex flex-wrap items-center gap-gutter-sm">
                  <span className="inline-flex items-center px-gutter-sm py-1 rounded-sm bg-light-error-container text-light-on-error-container font-mono text-mono-md">
                    OUT OF SCOPE
                  </span>
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    Guardrail Active · Non-Constitutional Query Declined
                  </span>
                </header>
                <p className="font-body text-body-md text-light-on-surface">
                  {result.rejection_reason || result.summary}
                </p>
                {result.suggested_topics?.length > 0 && (
                  <div className="bg-light-surface-container-low rounded p-gutter-md border border-light-outline-variant">
                    <span className="font-label text-label-sm text-light-primary block mb-2">
                      Topics RightsFinder Can Help With
                    </span>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 font-body text-body-sm text-light-on-surface">
                      {result.suggested_topics.map((topic, i) => (
                        <li key={i}>• {topic}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </article>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
