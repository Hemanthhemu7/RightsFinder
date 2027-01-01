# RightsFinder — Know Your Rights

[![CI](https://github.com/Hemanthhemu7/RightsFinder/actions/workflows/ci.yml/badge.svg)](https://github.com/Hemanthhemu7/RightsFinder/actions/workflows/ci.yml)
[![Live Demo](https://img.shields.io/badge/Live%20Demo-Render-001432?style=flat-square&logo=render&logoColor=D97707)](https://rightsfinder-frontend.onrender.com)
[![Python 3.12](https://img.shields.io/badge/Python-3.12-3776AB?style=flat-square&logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)

A full-stack Citizen Awareness & LegalTech web application that helps people understand their **Fundamental Rights under Part III (Articles 12–35) of the Constitution of India** in plain, everyday language.

- **Live Web App:** https://rightsfinder-frontend.onrender.com
- **Live Backend API Docs (Swagger):** https://rightsfinder-backend.onrender.com/docs
- **Live RAG Search Demo:** https://rightsfinder-backend.onrender.com/api/rag/search?q=cops%20locked%20up%20my%20friend%20with%20no%20advocate&top_k=3
- **GitHub Repository:** https://github.com/Hemanthhemu7/RightsFinder

> **Mandatory Disclaimer:** This is for awareness, not legal advice. Consult a lawyer.

---

## Features

- **Plain-Language Situation Analyzer** (`POST /api/analyze`): Enter any real-life situation (e.g., *"The police arrested my friend without telling him why"*) and receive matched Indian Constitutional Articles, exact Constitutional text, plain-language explanations, and key provisions.
- **Quick-Try Example Chips**: One-click test prompts on the home screen covering Articles 15, 19, 20, 21A, 22, 23, 24, 28, plus an out-of-scope guardrail test.
- **Browse Articles Directory** (`GET /api/articles`): Searchable, category-filterable directory of Articles **12 to 35** (including `21A`, `31A–31C`, and omitted Articles `31`, `31D`, `32A`) auto-seeded into SQLite on startup.
- **Persistent Query History Log** (`GET /api/history`, `DELETE /api/history/{id}`, `DELETE /api/history`): Every analysis request, matched Articles, analysis mode, and timestamp is saved in SQLite and can be re-run or cleared from the UI.
- **Gemini AI + Reliable Offline Fallback**: Integrates with Google's Gemini API (`google-genai`) when `GEMINI_API_KEY` is provided, and seamlessly falls back to a deterministic local matcher backed by `backend/app/data/articles.json` and SQLite when no API key is configured or offline.

## Strict AI & Application Guardrails

1. **Constitution-Only Grounding**: Explains only what Part III Constitutional Article texts say. Backend validation filters out any hallucinated article numbers not present in the seeded database.
2. **Mandatory Disclaimer**: Every API payload and every UI Article card prominently displays:
   > *"This is for awareness, not legal advice. Consult a lawyer."*
3. **No Outcome Prediction**: Prompts prohibit verdict predictions and backend post-processing scrubs accidental outcome-prediction phrases.
4. **Out-of-Scope Rejection**: Politely rejects non-constitutional queries (coding questions, trivia, recipes, relationship advice, or criminal how-tos) and guides users back to Fundamental Rights topics.

---

## Project Structure

```text
RightsFinder/
├── .env.example
├── .gitignore
├── README.md
├── backend/
│   ├── .env.example
│   ├── requirements.txt
│   └── app/
│       ├── main.py                  # FastAPI app, lifespan auto-seed, REST endpoints
│       ├── config.py                # Env settings & MANDATORY_DISCLAIMER constant
│       ├── database.py              # SQLAlchemy SQLite setup
│       ├── models.py                # ConstitutionalArticle & QueryHistory models
│       ├── schemas.py               # Pydantic request/response schemas
│       ├── seed.py                  # Idempotent startup seeder (Articles 12–35)
│       ├── data/
│       │   └── articles.json        # Grounded Part III dataset & offline fallback
│       └── services/
│           ├── guardrails.py        # Scope checks & outcome-prediction sanitizer
│           ├── matcher.py           # Deterministic offline Constitutional matcher
│           └── gemini_service.py    # Strict Gemini API wrapper + fallback logic
└── frontend/
    ├── package.json
    ├── index.html
    ├── vite.config.js               # Dev proxy (/api -> http://127.0.0.1:8000)
    ├── tailwind.config.js
    ├── postcss.config.js
    └── src/
        ├── App.jsx
        ├── api.js
        ├── index.css
        ├── main.jsx
        ├── data/examples.js
        └── components/
            ├── Navbar.jsx
            ├── DisclaimerBanner.jsx
            ├── AnalyzeView.jsx
            ├── ArticleCard.jsx
            ├── BrowseArticlesView.jsx
            ├── HistoryView.jsx
            └── Footer.jsx
```

---

## Prerequisites

- **Python 3.10+** (with `pip`)
- **Node.js 18+** (with `npm`)
- Optional: A **Gemini API Key** from Google AI Studio (the app works fully without one using the local grounded Constitutional matcher).

---

## Local Setup & Run Instructions

### 1. Start the Backend (FastAPI + SQLite)

```bash
cd backend
python -m venv .venv
```

Activate the virtual environment:

- **Windows (PowerShell):**
  ```powershell
  .\.venv\Scripts\Activate.ps1
  ```
- **macOS / Linux:**
  ```bash
  source .venv/bin/activate
  ```

Install dependencies:

```bash
pip install -r requirements.txt
```

Configure environment variables (optional for offline mode):

```bash
copy .env.example .env   # Windows
# cp .env.example .env   # macOS / Linux
```

To enable Gemini API analysis, open `backend/.env` and set:

```env
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.0-flash
```

Run the backend server (auto-creates `rightsfinder.db` and seeds Articles 12–35 on startup):

```bash
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

- API base URL: `http://127.0.0.1:8000`
- Interactive Swagger docs: `http://127.0.0.1:8000/docs`
- Health check: `http://127.0.0.1:8000/api/health`

---

### 2. Start the Frontend (React + Vite + Tailwind CSS)

Open a **new terminal**:

```bash
cd frontend
npm install
npm run dev
```

- Frontend URL: `http://localhost:5173`
- Vite automatically proxies `/api/*` requests to `http://127.0.0.1:8000`.

---

## API Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Health status, seeded Article count, active mode (`gemini` or `local_fallback`). |
| `POST` | `/api/analyze` | Analyzes `{ "situation": "...", "location": "..." }` with strict guardrails, hybrid RAG, and rate limiting. |
| `POST` | `/api/chat` | Floating chatbot widget endpoint returning `{ reply: string }` (rate-limited). |
| `GET` | `/api/rag/search` | Live TF-IDF cosine vector RAG retrieval inspector (`?q=...&top_k=5`). |
| `GET` | `/api/analytics` | Live SQLite telemetry: query counts, in-scope rate, top Articles, RAG stats, and rate limits. |
| `GET` | `/api/quiz` | Randomized Part III Fundamental Rights awareness quiz (`?count=6`). |
| `GET` | `/api/locations` | 15 States/UTs Legal Services Authorities + 5 national emergency helplines. |
| `GET` | `/api/documents` | Catalog of downloadable citizen awareness guides and blank templates. |
| `GET` | `/api/documents/{doc_id}/download` | Downloads any guide/template as branded **PDF** (`?format=pdf`) or **TXT** (`?format=txt`). |
| `POST` | `/api/documents/analysis-report` | Generates a downloadable **PDF** or **TXT** report for any analysis result. |
| `GET` | `/api/articles` | Lists Articles 12–35. Supports `?category=`, `?search=`, and `?include_omitted=`. |
| `GET` | `/api/articles/{article_number}` | Retrieves a single Article (e.g., `/api/articles/21A`). |
| `GET` | `/api/history` | Lists stored search history entries (`?limit=50`). |
| `GET` | `/api/history/export` | Exports the SQLite query history audit log as **CSV**. |
| `DELETE` | `/api/history/{id}` | Deletes a specific history record. |
| `DELETE` | `/api/history` | Clears all stored history records. |

### v2.0 Production Highlights
- **Security & Observability Middleware:** Sliding-window per-IP rate limiting (`30 req / 60s` returning `HTTP 429`), `X-Request-ID` tracing, `X-Response-Time-Ms` latency headers, and hardened HTTP security headers (`nosniff`, `DENY`, `Referrer-Policy`, `Permissions-Policy`).
- **Analytics & Live RAG Inspector Dashboard:** KPI cards, top matched Articles bar chart, engine breakdown, CSV audit export, and interactive TF-IDF cosine similarity inspector.
- **Multilingual & Accessible UI:** English / Hindi / Kannada (`EN | हि | ಕ`) switcher, dark/light mode toggle, branded `reportlab` PDF exports, interactive Rights Quiz, and Web Speech API voice chatbot.
- **Automated Quality:** **11/11 `pytest` tests** + **GitHub Actions CI** (backend `pytest` + frontend `vite build`).

Every endpoint response includes:

```json
"disclaimer": "This is for awareness, not legal advice. Consult a lawyer."
```

---

## Production Build

```bash
cd frontend
npm run build
npm run preview
```
