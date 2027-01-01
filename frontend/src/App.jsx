import React, { useCallback, useEffect, useState } from 'react';
import {
  analyzeSituation,
  clearAllHistory,
  deleteHistoryItem,
  fetchArticles,
  fetchDocuments,
  fetchHealth,
  fetchHistory,
  fetchLocations,
} from './api';
import AnalyticsView from './components/AnalyticsView';
import AnalyzeView from './components/AnalyzeView';
import BrowseArticlesView from './components/BrowseArticlesView';
import Footer from './components/Footer';
import HistoryView from './components/HistoryView';
import Navbar from './components/Navbar';
import QuizView from './components/QuizView';
import ResourcesView from './components/ResourcesView';
import { TRANSLATIONS } from './i18n';

export default function App() {
  const [activeTab, setActiveTab] = useState('analyze');
  const [health, setHealth] = useState(null);
  const [darkMode, setDarkMode] = useState(() => {
    try {
      return localStorage.getItem('rightsfinder-theme') === 'dark';
    } catch {
      return false;
    }
  });
  const [lang, setLang] = useState(() => {
    try {
      return localStorage.getItem('rightsfinder-lang') || 'en';
    } catch {
      return 'en';
    }
  });
  const t = TRANSLATIONS[lang] || TRANSLATIONS.en;

  useEffect(() => {
    try {
      localStorage.setItem('rightsfinder-lang', lang);
    } catch {
      // Ignore storage errors
    }
  }, [lang]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem('rightsfinder-theme', darkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [darkMode]);

  // Location selection shared across Analyzer & Resources
  const [selectedLocation, setSelectedLocation] = useState('all');
  const [locations, setLocations] = useState([]);
  const [helplines, setHelplines] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [resourcesLoading, setResourcesLoading] = useState(false);
  const [resourcesError, setResourcesError] = useState('');

  // Analyze state
  const [situation, setSituation] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState('');
  const [analyzeResult, setAnalyzeResult] = useState(null);

  // Browse articles state
  const [articles, setArticles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [articlesLoading, setArticlesLoading] = useState(false);
  const [articlesError, setArticlesError] = useState('');

  // History state
  const [historyEntries, setHistoryEntries] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');

  const loadHealth = useCallback(async () => {
    try {
      const data = await fetchHealth();
      setHealth(data);
    } catch {
      setHealth(null);
    }
  }, []);

  const loadArticles = useCallback(async () => {
    setArticlesLoading(true);
    setArticlesError('');
    try {
      const data = await fetchArticles();
      setArticles(data.articles || []);
      setCategories(data.categories || []);
    } catch (err) {
      setArticlesError(err.message || 'Could not load Constitutional Articles.');
    } finally {
      setArticlesLoading(false);
    }
  }, []);

  const loadResources = useCallback(async () => {
    setResourcesLoading(true);
    setResourcesError('');
    try {
      const [locData, docData] = await Promise.all([
        fetchLocations(),
        fetchDocuments(),
      ]);
      setLocations(locData.locations || []);
      setHelplines(locData.emergency_helplines || []);
      setDocuments(docData.documents || []);
    } catch (err) {
      setResourcesError(err.message || 'Could not load legal aid resources.');
    } finally {
      setResourcesLoading(false);
    }
  }, []);

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true);
    setHistoryError('');
    try {
      const data = await fetchHistory(50);
      setHistoryEntries(data.entries || []);
    } catch (err) {
      setHistoryError(err.message || 'Could not load query history.');
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHealth();
    loadArticles();
    loadResources();
    loadHistory();
  }, [loadHealth, loadArticles, loadResources, loadHistory]);

  const handleAnalyze = async (textToAnalyze) => {
    const query = (textToAnalyze ?? situation).trim();
    if (!query) return;

    setAnalyzing(true);
    setAnalyzeError('');
    try {
      const locParam = selectedLocation && selectedLocation !== 'all' ? selectedLocation : '';
      const data = await analyzeSituation(query, locParam);
      setAnalyzeResult(data);
      loadHistory();
    } catch (err) {
      setAnalyzeError(err.message || 'Failed to analyze situation.');
      setAnalyzeResult(null);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleReplayFromHistory = (queryText) => {
    setSituation(queryText);
    setActiveTab('analyze');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    handleAnalyze(queryText);
  };

  const handleDeleteHistory = async (id) => {
    try {
      await deleteHistoryItem(id);
      setHistoryEntries((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setHistoryError(err.message || 'Could not delete history entry.');
    }
  };

  const handleClearHistory = async () => {
    try {
      await clearAllHistory();
      setHistoryEntries([]);
    } catch (err) {
      setHistoryError(err.message || 'Could not clear history.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface font-body">
      <Navbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        health={health}
        historyCount={historyEntries.length}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((prev) => !prev)}
        lang={lang}
        onChangeLang={setLang}
        t={t}
      />

      <main className="flex-1 w-full flex flex-col">
        {activeTab === 'analyze' && (
          <AnalyzeView
            situation={situation}
            onSituationChange={setSituation}
            onAnalyze={handleAnalyze}
            loading={analyzing}
            error={analyzeError}
            result={analyzeResult}
            locations={locations}
            selectedLocation={selectedLocation}
            onSelectLocation={setSelectedLocation}
            articleCount={articles.length || health?.articles_seeded || 30}
            rightsGroupCount={categories.length || 6}
            onOpenBrowse={() => setActiveTab('browse')}
            onOpenResources={() => setActiveTab('resources')}
            t={t}
          />
        )}

        {activeTab === 'browse' && (
          <BrowseArticlesView
            articles={articles}
            categories={categories}
            loading={articlesLoading}
            error={articlesError}
          />
        )}

        {activeTab === 'resources' && (
          <ResourcesView
            locations={locations}
            helplines={helplines}
            documents={documents}
            selectedLocation={selectedLocation}
            onSelectLocation={setSelectedLocation}
            loading={resourcesLoading}
            error={resourcesError}
          />
        )}

        {activeTab === 'quiz' && <QuizView />}

        {activeTab === 'analytics' && <AnalyticsView />}

        {activeTab === 'history' && (
          <HistoryView
            entries={historyEntries}
            loading={historyLoading}
            error={historyError}
            onReplay={handleReplayFromHistory}
            onDelete={handleDeleteHistory}
            onClearAll={handleClearHistory}
          />
        )}
      </main>

      <Footer />
    </div>
  );
}
