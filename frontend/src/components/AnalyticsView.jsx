import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  Database,
  Download,
  RefreshCw,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { fetchAnalytics, searchRag } from '../api';
import DisclaimerBanner from './DisclaimerBanner';

export default function AnalyticsView() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Live RAG Inspector state
  const [ragQuery, setRagQuery] = useState('cops locked up my friend with no advocate');
  const [ragResults, setRagResults] = useState([]);
  const [ragLoading, setRagLoading] = useState(false);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchAnalytics();
      setData(res);
    } catch (err) {
      setError(err.message || 'Could not load analytics.');
    } finally {
      setLoading(false);
    }
  }, []);

  const runRagInspector = useCallback(async (q) => {
    const cleaned = (q || '').trim();
    if (cleaned.length < 2) return;
    setRagLoading(true);
    try {
      const res = await searchRag(cleaned, 5);
      setRagResults(res.results || []);
    } catch {
      setRagResults([]);
    } finally {
      setRagLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
    runRagInspector('cops locked up my friend with no advocate');
  }, [loadAnalytics, runRagInspector]);

  const maxArticleCount =
    data?.top_articles?.reduce((max, item) => Math.max(max, item.count), 1) || 1;

  return (
    <div className="flex flex-col w-full">
      {/* Deep Navy Editorial Header Band */}
      <section className="bg-light-primary text-light-on-primary border-b border-light-primary-container">
        <div className="max-w-5xl mx-auto px-gutter-lg py-gutter-xl flex flex-wrap items-end justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs max-w-prose">
            <div className="inline-flex w-fit items-center gap-gutter-xs px-gutter-sm py-1 rounded-sm bg-light-secondary-container text-light-on-secondary-container">
              <Activity className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="font-mono text-mono-md">
                OBSERVABILITY · TELEMETRY &amp; RAG INSPECTOR
              </span>
            </div>
            <h1 className="font-headline text-display-lg-mobile md:text-headline-lg text-light-on-primary">
              Analytics &amp; Retrieval Dashboard
            </h1>
            <p className="font-body text-body-md text-light-on-primary-container text-balance">
              Live metrics from SQLite, guardrail telemetry, rate-limiting status, and an
              interactive TF-IDF cosine vector RAG inspector.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={loadAnalytics}
              className="inline-flex items-center gap-1.5 px-gutter-md py-2.5 rounded border border-accent-gold bg-light-primary-container text-light-on-primary font-label text-label-sm hover:opacity-90 transition-opacity"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              <span>Refresh</span>
            </button>
            <a
              href="/api/history/export"
              download="RightsFinder_Query_History.csv"
              className="inline-flex items-center gap-1.5 px-gutter-md py-2.5 rounded bg-accent-gold text-light-primary font-label text-label-sm hover:opacity-90 transition-opacity"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Export CSV</span>
            </a>
          </div>
        </div>
      </section>

      <div className="max-w-5xl w-full mx-auto px-gutter-lg py-gutter-xl flex flex-col gap-gutter-xl">
        <DisclaimerBanner />

        {loading && (
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl text-center font-body text-body-md text-light-on-surface-variant">
            Loading telemetry...
          </div>
        )}

        {error && (
          <div className="p-gutter-md rounded border border-light-error bg-light-error-container text-light-on-error-container font-body text-body-sm">
            {error}
          </div>
        )}

        {!loading && !error && data && (
          <>
            {/* KPI Row */}
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
              <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Total Queries
                </span>
                <span className="font-mono text-display-lg-mobile text-light-primary tabular-nums">
                  {data.total_queries}
                </span>
                <span className="font-body text-[12px] text-light-on-surface-variant">
                  Persisted in SQLite
                </span>
              </div>

              <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  In-Scope Rate
                </span>
                <span className="font-mono text-display-lg-mobile text-emerald-700 tabular-nums">
                  {data.in_scope_rate_pct}%
                </span>
                <span className="font-body text-[12px] text-light-on-surface-variant">
                  {data.in_scope_queries} matched Articles
                </span>
              </div>

              <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Guardrail Blocks
                </span>
                <span className="font-mono text-display-lg-mobile text-light-secondary tabular-nums">
                  {data.guardrail_blocked_queries}
                </span>
                <span className="font-body text-[12px] text-light-on-surface-variant">
                  Out-of-scope declined
                </span>
              </div>

              <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  RAG Vocabulary
                </span>
                <span className="font-mono text-display-lg-mobile text-light-primary tabular-nums">
                  {data.rag_stats?.vocabulary_size ?? 0}
                </span>
                <span className="font-body text-[12px] text-light-on-surface-variant">
                  Across {data.rag_stats?.indexed_articles ?? 30} Articles
                </span>
              </div>
            </section>

            {/* Top Matched Articles + Engine & Security Summary */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
              <div className="lg:col-span-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-accent-gold" aria-hidden="true" />
                  <h2 className="font-headline text-headline-md text-light-on-surface">
                    Most Matched Articles
                  </h2>
                </div>

                {data.top_articles?.length ? (
                  <div className="flex flex-col gap-3">
                    {data.top_articles.map((item) => {
                      const pct = Math.max(8, Math.round((item.count / maxArticleCount) * 100));
                      return (
                        <div key={item.article_number} className="flex flex-col gap-1">
                          <div className="flex items-center justify-between text-xs font-mono">
                            <span className="font-semibold text-light-primary">
                              ARTICLE {item.article_number}
                            </span>
                            <span className="text-light-on-surface-variant tabular-nums">
                              {item.count} {item.count === 1 ? 'match' : 'matches'}
                            </span>
                          </div>
                          <div className="w-full h-3 rounded-full bg-light-surface-container-low overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-light-primary to-accent-gold transition-all duration-300"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Analyze a few situations first to populate Article frequency metrics.
                  </p>
                )}
              </div>

              <div className="lg:col-span-5 bg-light-surface-container-low border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-light-primary" aria-hidden="true" />
                  <h2 className="font-headline text-headline-md text-light-on-surface">
                    Engine &amp; Security
                  </h2>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-3 text-center">
                    <span className="block font-mono text-title-md text-light-primary tabular-nums">
                      {data.modes?.local_fallback ?? 0}
                    </span>
                    <span className="font-label text-[11px] text-light-on-surface-variant">
                      Hybrid RAG
                    </span>
                  </div>
                  <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-3 text-center">
                    <span className="block font-mono text-title-md text-light-primary tabular-nums">
                      {data.modes?.gemini ?? 0}
                    </span>
                    <span className="font-label text-[11px] text-light-on-surface-variant">
                      Gemini AI
                    </span>
                  </div>
                  <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-3 text-center">
                    <span className="block font-mono text-title-md text-light-secondary tabular-nums">
                      {data.modes?.guardrail ?? 0}
                    </span>
                    <span className="font-label text-[11px] text-light-on-surface-variant">
                      Blocked
                    </span>
                  </div>
                </div>

                <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-md flex flex-col gap-1.5 text-body-sm font-body text-light-on-surface">
                  <div className="flex items-center gap-2 font-label text-label-sm text-light-primary">
                    <Database className="w-4 h-4 text-accent-gold" aria-hidden="true" />
                    <span>Active Middleware Protections</span>
                  </div>
                  <p>
                    • Sliding-window rate limit:{' '}
                    <span className="font-mono font-semibold">
                      {data.rate_limit?.max_requests}/{data.rate_limit?.window_seconds}s
                    </span>
                  </p>
                  <p>• Request tracing: <span className="font-mono">X-Request-ID</span></p>
                  <p>• Latency telemetry: <span className="font-mono">X-Response-Time-Ms</span></p>
                  <p>• Security headers: <span className="font-mono">nosniff · DENY</span></p>
                </div>
              </div>
            </section>

            {/* Interactive Live RAG Retrieval Inspector */}
            <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
              <div>
                <h2 className="font-headline text-headline-md text-light-on-surface">
                  Live Vector RAG Retrieval Inspector
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Test how the TF-IDF cosine similarity retriever ranks Articles 12–35
                  using everyday synonyms (e.g., <em>cops</em>, <em>advocate</em>, <em>kid</em>).
                </p>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runRagInspector(ragQuery);
                }}
                className="flex flex-col sm:flex-row gap-gutter-sm"
              >
                <div className="relative flex-1 flex items-center">
                  <Search
                    className="w-4 h-4 absolute left-3 text-light-on-surface-variant pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={ragQuery}
                    onChange={(e) => setRagQuery(e.target.value)}
                    placeholder="Enter any everyday situation..."
                    className="w-full pl-9 pr-4 py-2.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-body-sm focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={ragLoading}
                  className="px-gutter-lg py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-primary-container disabled:opacity-50 transition-colors shrink-0"
                >
                  {ragLoading ? 'Retrieving...' : 'Run RAG Search'}
                </button>
              </form>

              <div className="flex flex-col gap-2.5">
                {ragResults.map((item) => {
                  const pct = Math.max(4, Math.min(100, Math.round(item.similarity_score * 200)));
                  return (
                    <div
                      key={item.article_number}
                      className="rounded border border-light-outline-variant bg-light-surface-container-low p-3 flex flex-col gap-1.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded-sm bg-light-secondary-container text-light-on-secondary-container font-mono text-[12px]">
                            ARTICLE {item.article_number}
                          </span>
                          <span className="font-label text-label-sm text-light-on-surface">
                            {item.title}
                          </span>
                        </div>
                        <span className="font-mono text-[12px] font-semibold text-light-primary tabular-nums">
                          score: {item.similarity_score.toFixed(4)}
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-light-surface-container-lowest overflow-hidden">
                        <div
                          className="h-full rounded-full bg-accent-gold transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
