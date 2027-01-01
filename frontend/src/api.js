const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

export const MANDATORY_DISCLAIMER =
  'This is for awareness, not legal advice. Consult a lawyer.';

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const detail =
      data?.detail?.message ||
      data?.detail ||
      `Request failed with status ${response.status}`;
    throw new Error(typeof detail === 'string' ? detail : JSON.stringify(detail));
  }

  return data;
}

export function fetchHealth() {
  return request('/health');
}

export function analyzeSituation(situation, location = '') {
  return request('/analyze', {
    method: 'POST',
    body: JSON.stringify({
      situation,
      location: location || null,
    }),
  });
}

export function fetchLocations({ search = '', state = '' } = {}) {
  const params = new URLSearchParams();
  if (search.trim()) params.set('search', search.trim());
  if (state.trim()) params.set('state', state.trim());
  const query = params.toString();
  return request(`/locations${query ? `?${query}` : ''}`);
}

export function fetchDocuments() {
  return request('/documents');
}

export function fetchQuiz(count = 6) {
  return request(`/quiz?count=${encodeURIComponent(count)}`);
}

export function fetchAnalytics() {
  return request('/analytics');
}

export function searchRag(q, topK = 5) {
  return request(
    `/rag/search?q=${encodeURIComponent(q)}&top_k=${encodeURIComponent(topK)}`
  );
}

export async function downloadAnalysisReport({
  situation,
  summary,
  matchedArticles,
  location,
  format = 'pdf',
}) {
  const response = await fetch(`${API_BASE}/documents/analysis-report`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      situation,
      summary,
      matched_articles: matchedArticles || [],
      location: location || null,
      format,
    }),
  });
  if (!response.ok) {
    throw new Error('Could not generate downloadable report.');
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `RightsFinder_Analysis_Report.${format}`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function fetchArticles({ category = '', search = '', includeOmitted = true } = {}) {
  const params = new URLSearchParams();
  if (category && category !== 'All') params.set('category', category);
  if (search.trim()) params.set('search', search.trim());
  params.set('include_omitted', String(includeOmitted));
  const query = params.toString();
  return request(`/articles${query ? `?${query}` : ''}`);
}

export function fetchHistory(limit = 50) {
  return request(`/history?limit=${encodeURIComponent(limit)}`);
}

export function deleteHistoryItem(id) {
  return request(`/history/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export function clearAllHistory() {
  return request('/history', { method: 'DELETE' });
}
