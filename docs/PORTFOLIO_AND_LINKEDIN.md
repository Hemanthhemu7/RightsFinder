# RightsFinder — Portfolio Summary & LinkedIn Post

## Live Links
- **Live Web App:** https://rightsfinder-frontend.onrender.com
- **API Docs (Swagger):** https://rightsfinder-backend.onrender.com/docs
- **GitHub Repository:** https://github.com/Hemanthhemu7/RightsFinder

---

## Portfolio Project Summary

**RightsFinder — Know Your Rights**  
*Full-Stack Citizen Awareness & LegalTech Platform*

**The Problem**  
Most citizens do not know which constitutional protections apply when they face real-life situations—such as unlawful detention, discrimination, or denial of a child's right to education. Legal text is dense, hard to navigate, and general-purpose AI tools often hallucinate statutes or give misleading legal advice.

**The Solution**  
RightsFinder lets users describe any everyday situation in plain language and matches it strictly against **Part III (Fundamental Rights, Articles 12–35) of the Constitution of India**, presenting the exact Constitutional text alongside clear, plain-language explanations and strict safety guardrails.

**Key Features**
- **Situation Analyzer:** Matches plain-English queries against Articles 12–35 with Gemini API integration and a deterministic offline fallback dataset.
- **Strict AI & Legal Guardrails:** Constitution-only grounding (filters hallucinated article IDs), mandatory awareness disclaimer on every API payload and UI card, outcome-prediction scrubbing, and out-of-scope query rejection.
- **Voice-Enabled Chatbot Widget:** Standalone, zero-dependency `.cb-` scoped widget with dark mode, Markdown rendering, error/retry states, and **Web Speech API** speech-to-text & text-to-speech.
- **Browse Articles Directory:** Multi-word search, live keyword highlighting, category filters, sorting, and omitted-article toggles across all seeded Part III Articles.
- **Location-Based Legal Aid & Downloads:** State/UT Legal Services Authority directory (15 States/UTs + 5 national helplines) and one-click downloadable awareness guides, blank templates, and custom analysis reports.
- **Persistent Query History:** SQLite-backed audit log with timestamps, guardrail status badges, one-click replay, and delete/clear controls.

**Tech Stack**
- **Frontend:** React 18 (Vite), Tailwind CSS, Lucide Icons, modular HTML/CSS/JS (`.cb-` scoped), Web Speech API
- **Backend:** Python 3.12, FastAPI, Pydantic v2, SQLAlchemy, SQLite
- **AI / Safety:** Google Gemini API (`google-genai`) + deterministic fallback matcher + regex/schema guardrails
- **Deployment:** Git, GitHub, Render Blueprint (`render.yaml`) — Static Site + Web Service with `/api/*` rewrite routing

---

## LinkedIn Post (Ready to Copy & Paste)

```text
⚖️ I just built and deployed RightsFinder — Know Your Rights, a full-stack LegalTech & Citizen Awareness platform grounded strictly in the Indian Constitution (Part III: Fundamental Rights, Articles 12–35).

The problem I wanted to solve:
When everyday people face real-life situations—like being arrested without being told why, facing discrimination, or having a child denied school admission—legal texts are intimidating, and generic AI chatbots often hallucinate statutes or sound like legal advice.

So I built a platform designed around clarity and strict guardrails:

✅ Plain-Language Situation Analyzer — Describe what happened in everyday English and get the exact Constitutional Article(s), official text, and plain-language explanation.
🛡️ 4 Strict AI Guardrails — Constitution-only grounding (no fabricated statutes), mandatory disclaimer on every API response and UI card, no court outcome predictions, and automatic rejection of out-of-scope queries (coding, trivia, illegal requests).
🎙️ Voice-Enabled Chatbot Widget — A custom, zero-dependency, dark-mode-ready floating widget with Web Speech API speech-to-text and spoken responses.
🔎 Upgraded Search & Directory — Multi-word search with live keyword highlighting across Articles 12–35.
📍 Location-Based Legal Aid & Downloads — State Legal Services Authority lookup (15 States/UTs + national helplines) plus downloadable checklists, templates, and custom analysis reports.
🗂️ Persistent Query History — SQLite-backed audit log with timestamps and one-click replay.

🛠️ Tech Stack:
• Frontend: React (Vite), Tailwind CSS, Lucide Icons, modular HTML/CSS/JS, Web Speech API
• Backend: Python 3.12, FastAPI, Pydantic, SQLAlchemy, SQLite
• AI: Google Gemini API with an offline deterministic fallback so the app works reliably even without an API key
• DevOps: Git, GitHub, Render Blueprint (render.yaml)

🔗 Try it live: https://rightsfinder-frontend.onrender.com
💻 Source code: https://github.com/Hemanthhemu7/RightsFinder
📘 API docs: https://rightsfinder-backend.onrender.com/docs

(Note: Free-tier backend sleeps after inactivity, so the first request may take ~30–50 seconds to wake up.)

Would love your feedback! What feature or constitutional section would you add next?

#LegalTech #FullStackDevelopment #FastAPI #ReactJS #TailwindCSS #ArtificialIntelligence #CivicTech #IndianConstitution #WebDevelopment #BuildInPublic
```
