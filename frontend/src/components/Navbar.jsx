import React from 'react';
import { Moon, Scale, Sun } from 'lucide-react';
import { LANGUAGES } from '../i18n';

export default function Navbar({
  activeTab,
  onTabChange,
  historyCount,
  darkMode,
  onToggleDarkMode,
  lang = 'en',
  onChangeLang,
  t,
}) {
  const navItems = [
    { id: 'analyze', label: t?.navAnalyze || 'Situation Analyzer' },
    { id: 'browse', label: t?.navBrowse || 'Browse Articles' },
    { id: 'resources', label: t?.navResources || 'Legal Aid & Docs' },
    { id: 'quiz', label: t?.navQuiz || 'Rights Quiz' },
    { id: 'analytics', label: 'Analytics' },
    { id: 'history', label: t?.navHistory || 'Query History' },
  ];

  return (
    <header className="bg-light-primary text-light-on-primary border-b border-light-primary-container sticky top-0 z-30">
      <div className="max-w-5xl mx-auto px-gutter-lg py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
        {/* Brand */}
        <button
          type="button"
          onClick={() => onTabChange('analyze')}
          className="flex items-center gap-gutter-sm text-left focus:outline-none group"
        >
          <div className="w-10 h-10 rounded bg-light-primary-container border border-accent-gold flex items-center justify-center shrink-0 transition-transform group-hover:scale-105">
            <Scale className="w-5 h-5 text-accent-gold" strokeWidth={2} aria-hidden="true" />
          </div>
          <div className="flex flex-col">
            <span className="font-headline text-title-lg text-light-on-primary leading-tight">
              RightsFinder
            </span>
            <span className="font-body text-label-sm text-light-on-primary-container leading-tight">
              {t?.brandSubtitle || 'Know Your Constitutional Rights'}
            </span>
          </div>
        </button>

        {/* Primary Navigation */}
        <nav
          aria-label="Primary Navigation"
          className="flex flex-wrap items-center gap-gutter-xs"
        >
          {navItems.map(({ id, label }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => onTabChange(id)}
                className={`px-3 py-2 rounded font-label text-label-sm transition-colors duration-150 inline-flex items-center gap-1.5 ${
                  active
                    ? 'bg-light-primary-container text-light-on-primary border border-accent-gold'
                    : 'text-light-on-primary-container border border-transparent hover:bg-light-primary-container hover:text-light-on-primary'
                }`}
              >
                <span>{label}</span>
                {id === 'history' && historyCount > 0 && (
                  <span className="font-mono text-[11px] font-semibold px-1.5 py-0.5 rounded-sm bg-accent-gold text-light-primary leading-none tabular-nums">
                    {historyCount}
                  </span>
                )}
              </button>
            );
          })}

          {onChangeLang && (
            <div
              role="group"
              aria-label="Language switcher"
              className="ml-1 inline-flex rounded border border-light-primary-container overflow-hidden"
            >
              {LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  title={l.name}
                  aria-label={`Switch language to ${l.name}`}
                  aria-pressed={lang === l.code}
                  onClick={() => onChangeLang(l.code)}
                  className={`px-2 py-1.5 text-[11px] font-bold transition-colors ${
                    lang === l.code
                      ? 'bg-accent-gold text-light-primary'
                      : 'text-light-on-primary-container hover:bg-light-primary-container'
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            className="ml-1 p-2 rounded border border-light-primary-container text-light-on-primary-container hover:bg-light-primary-container hover:text-accent-gold transition-colors"
          >
            {darkMode ? (
              <Sun className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </nav>
      </div>
    </header>
  );
}
