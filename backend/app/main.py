"""Main FastAPI application for RightsFinder - Know Your Rights."""

import csv
import io
import json
import logging
from collections import Counter
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from typing import Optional

from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import PlainTextResponse, Response
from sqlalchemy.orm import Session

from app.config import (
    APP_NAME,
    APP_VERSION,
    CORS_ORIGINS,
    GEMINI_API_KEY,
    MANDATORY_DISCLAIMER,
)
from app.database import Base, SessionLocal, engine, get_db
from app.middleware import SecurityAndTracingMiddleware, SlidingWindowRateLimiter
from app.models import ConstitutionalArticle, QueryHistory
from app.schemas import (
    AnalysisReportRequest,
    AnalyzeRequest,
    AnalyzeResponse,
    ArticleListResponse,
    ArticleOut,
    ChatRequest,
    ChatResponse,
    DeleteResponse,
    DocumentListResponse,
    DocumentMetaOut,
    HealthResponse,
    HelplineOut,
    HistoryEntryOut,
    HistoryListResponse,
    LocationInfoOut,
    LocationListResponse,
    MatchedArticleOut,
)
from app.seed import seed_articles
from app.services.documents import (
    DOCUMENT_CATALOG,
    EMERGENCY_HELPLINES,
    find_location,
    generate_analysis_report_text,
    generate_document_content,
    load_locations,
    render_text_as_pdf,
)
from app.services.gemini_service import analyze_with_gemini_or_fallback
from app.services.guardrails import SUGGESTED_TOPICS, check_query_scope
from app.services.quiz import get_quiz_questions
from app.services.rag_engine import get_rag_stats, retrieve_top_articles

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Create database tables and auto-seed Articles 12–35 on startup."""
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        total = seed_articles(db)
        logger.info("%s ready with %d seeded Articles.", APP_NAME, total)
    finally:
        db.close()
    yield


app = FastAPI(
    title=APP_NAME,
    version=APP_VERSION,
    description=(
        "Citizen awareness and LegalTech API grounded strictly in Part III "
        "(Fundamental Rights, Articles 12–35) of the Constitution of India. "
        f"{MANDATORY_DISCLAIMER}"
    ),
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["X-Request-ID", "X-Response-Time-Ms", "X-RateLimit-Limit", "X-RateLimit-Remaining"],
)
app.add_middleware(SlidingWindowRateLimiter)
app.add_middleware(SecurityAndTracingMiddleware)


def _article_to_out(article: ConstitutionalArticle) -> ArticleOut:
    return ArticleOut(
        article_number=article.article_number,
        part=article.part,
        category=article.category,
        title=article.title,
        constitution_text=article.constitution_text,
        plain_explanation=article.plain_explanation,
        key_points=json.loads(article.key_points_json or "[]"),
        is_omitted=article.is_omitted,
        disclaimer=MANDATORY_DISCLAIMER,
    )


def _history_to_out(row: QueryHistory) -> HistoryEntryOut:
    raw_matched = json.loads(row.matched_results_json or "[]")
    matched_models = []
    for item in raw_matched:
        item["disclaimer"] = MANDATORY_DISCLAIMER
        matched_models.append(MatchedArticleOut(**item))

    return HistoryEntryOut(
        id=row.id,
        situation=row.situation,
        in_scope=row.in_scope,
        mode=row.mode,
        summary=row.summary,
        matched_article_numbers=json.loads(row.matched_article_numbers_json or "[]"),
        matched_articles=matched_models,
        rejection_reason=row.rejection_reason,
        created_at=row.created_at,
        disclaimer=MANDATORY_DISCLAIMER,
    )


@app.get("/", tags=["Health"])
def root():
    return {
        "app": APP_NAME,
        "version": APP_VERSION,
        "docs": "/docs",
        "disclaimer": MANDATORY_DISCLAIMER,
    }


@app.get("/api/health", response_model=HealthResponse, tags=["Health"])
def health_check(db: Session = Depends(get_db)):
    count = db.query(ConstitutionalArticle).count()
    configured = bool(GEMINI_API_KEY)
    return HealthResponse(
        status="ok",
        app=APP_NAME,
        version=APP_VERSION,
        articles_seeded=count,
        gemini_configured=configured,
        default_mode="gemini" if configured else "local_fallback",
        disclaimer=MANDATORY_DISCLAIMER,
    )


@app.post("/api/analyze", response_model=AnalyzeResponse, tags=["Analysis"])
def analyze_situation(payload: AnalyzeRequest, db: Session = Depends(get_db)):
    """Analyze a citizen's real-life situation against Part III Fundamental Rights."""
    situation = payload.situation.strip()
    now = datetime.now(timezone.utc)

    # Step 1: Deterministic guardrail check for out-of-scope / unsafe queries
    in_scope_guard, rejection = check_query_scope(situation)
    if not in_scope_guard:
        summary = "This query is outside the scope of Indian Constitutional Fundamental Rights."
        history_row = QueryHistory(
            situation=situation,
            in_scope=False,
            mode="guardrail",
            summary=summary,
            matched_article_numbers_json="[]",
            matched_results_json="[]",
            rejection_reason=rejection,
            created_at=now,
        )
        db.add(history_row)
        db.commit()
        db.refresh(history_row)

        return AnalyzeResponse(
            disclaimer=MANDATORY_DISCLAIMER,
            in_scope=False,
            mode="guardrail",
            situation=situation,
            summary=summary,
            rejection_reason=rejection,
            suggested_topics=SUGGESTED_TOPICS,
            matched_articles=[],
            history_id=history_row.id,
            analyzed_at=now,
        )

    # Step 2: Gemini API (with strict prompt) or local JSON/DB fallback matcher
    (
        in_scope,
        mode,
        summary,
        rejection_reason,
        matched_articles,
        suggested_topics,
    ) = analyze_with_gemini_or_fallback(situation, db)

    # Force mandatory disclaimer on every matched article payload
    for m in matched_articles:
        m.disclaimer = MANDATORY_DISCLAIMER

    matched_nums = [m.article_number for m in matched_articles]
    history_row = QueryHistory(
        situation=situation,
        in_scope=in_scope,
        mode=mode,
        summary=summary,
        matched_article_numbers_json=json.dumps(matched_nums),
        matched_results_json=json.dumps([m.model_dump() for m in matched_articles]),
        rejection_reason=rejection_reason,
        created_at=now,
    )
    db.add(history_row)
    db.commit()
    db.refresh(history_row)

    return AnalyzeResponse(
        disclaimer=MANDATORY_DISCLAIMER,
        in_scope=in_scope,
        mode=mode,
        situation=situation,
        summary=summary,
        rejection_reason=rejection_reason,
        suggested_topics=suggested_topics,
        matched_articles=matched_articles,
        location_info=(
            LocationInfoOut(**find_location(payload.location), disclaimer=MANDATORY_DISCLAIMER)
            if payload.location and find_location(payload.location)
            else None
        ),
        history_id=history_row.id,
        analyzed_at=now,
    )


@app.get("/api/articles", response_model=ArticleListResponse, tags=["Articles"])
def list_articles(
    category: Optional[str] = Query(default=None, description="Filter by rights category"),
    search: Optional[str] = Query(default=None, description="Search article number, title, or text"),
    include_omitted: bool = Query(default=True, description="Include historically omitted Articles"),
    db: Session = Depends(get_db),
):
    """Return seeded Indian Constitutional Articles (Part III, Articles 12–35)."""
    all_rows = (
        db.query(ConstitutionalArticle)
        .order_by(ConstitutionalArticle.sort_order.asc())
        .all()
    )
    categories = list(dict.fromkeys(row.category for row in all_rows))

    filtered = all_rows
    if not include_omitted:
        filtered = [r for r in filtered if not r.is_omitted]
    if category and category.lower() != "all":
        filtered = [r for r in filtered if r.category.lower() == category.strip().lower()]
    if search and search.strip():
        needle = search.strip().lower()
        filtered = [
            r
            for r in filtered
            if needle in r.article_number.lower()
            or needle in r.title.lower()
            or needle in r.constitution_text.lower()
            or needle in r.plain_explanation.lower()
            or needle in r.category.lower()
        ]

    return ArticleListResponse(
        disclaimer=MANDATORY_DISCLAIMER,
        total=len(filtered),
        categories=categories,
        articles=[_article_to_out(r) for r in filtered],
    )


@app.get("/api/articles/{article_number}", response_model=ArticleOut, tags=["Articles"])
def get_article(article_number: str, db: Session = Depends(get_db)):
    """Fetch a single Constitutional Article by its number (e.g., 14, 21A, 32)."""
    target = article_number.strip().upper()
    row = (
        db.query(ConstitutionalArticle)
        .filter(ConstitutionalArticle.article_number.ilike(target))
        .first()
    )
    if not row:
        raise HTTPException(
            status_code=404,
            detail={
                "message": f"Article {article_number} was not found in Part III (Articles 12–35).",
                "disclaimer": MANDATORY_DISCLAIMER,
            },
        )
    return _article_to_out(row)


@app.get("/api/history", response_model=HistoryListResponse, tags=["History"])
def list_history(
    limit: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_db),
):
    """Return recent citizen queries and their matched Articles from SQLite."""
    rows = (
        db.query(QueryHistory)
        .order_by(QueryHistory.created_at.desc(), QueryHistory.id.desc())
        .limit(limit)
        .all()
    )
    total = db.query(QueryHistory).count()
    return HistoryListResponse(
        disclaimer=MANDATORY_DISCLAIMER,
        total=total,
        entries=[_history_to_out(r) for r in rows],
    )


@app.delete("/api/history/{history_id}", response_model=DeleteResponse, tags=["History"])
def delete_history_entry(history_id: int, db: Session = Depends(get_db)):
    """Delete a single entry from the search history log."""
    row = db.query(QueryHistory).filter(QueryHistory.id == history_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="History entry not found.")
    db.delete(row)
    db.commit()
    return DeleteResponse(
        disclaimer=MANDATORY_DISCLAIMER,
        deleted=True,
        message=f"Deleted history entry #{history_id}.",
    )


@app.delete("/api/history", response_model=DeleteResponse, tags=["History"])
def clear_history(db: Session = Depends(get_db)):
    """Clear all saved search history entries."""
    deleted_count = db.query(QueryHistory).delete()
    db.commit()
    return DeleteResponse(
        disclaimer=MANDATORY_DISCLAIMER,
        deleted=True,
        message=f"Cleared {deleted_count} history entries.",
    )


@app.post("/api/chat", response_model=ChatResponse, tags=["Chat"])
def chat_widget_reply(payload: ChatRequest, db: Session = Depends(get_db)):
    """Chatbot widget endpoint returning `{ reply: string }` grounded in Part III."""
    message = payload.message.strip()
    in_scope_guard, rejection = check_query_scope(message)
    if not in_scope_guard:
        reply_text = (
            f"{rejection}\n\n"
            f"Try asking about:\n"
            + "\n".join(f"- {topic}" for topic in SUGGESTED_TOPICS[:3])
            + f"\n\n*{MANDATORY_DISCLAIMER}*"
        )
        return ChatResponse(reply=reply_text, disclaimer=MANDATORY_DISCLAIMER)

    in_scope, _mode, summary, rejection_reason, matched_articles, _suggested = (
        analyze_with_gemini_or_fallback(message, db)
    )

    if not in_scope or not matched_articles:
        reason = rejection_reason or summary
        reply_text = (
            f"{reason}\n\n"
            f"*{MANDATORY_DISCLAIMER}*"
        )
        return ChatResponse(reply=reply_text, disclaimer=MANDATORY_DISCLAIMER)

    parts = [summary, ""]
    for art in matched_articles[:2]:
        parts.append(f"**Article {art.article_number} — {art.title}**")
        parts.append(art.plain_explanation)
        if art.key_points:
            parts.extend(f"- {pt}" for pt in art.key_points[:3])
        parts.append("")
    parts.append(f"*{MANDATORY_DISCLAIMER}*")

    return ChatResponse(reply="\n".join(parts).strip(), disclaimer=MANDATORY_DISCLAIMER)


@app.get("/api/locations", response_model=LocationListResponse, tags=["Locations"])
def list_locations(
    search: Optional[str] = Query(default=None, description="Search by state, authority, or city"),
    state: Optional[str] = Query(default=None, description="Filter to a specific state/UT id or name"),
):
    """Return State/UT Legal Services Authority info and official Indian helplines."""
    rows = load_locations()
    if state and state.strip():
        needle = state.strip().lower()
        rows = [
            loc for loc in rows
            if loc["id"].lower() == needle or needle in loc["state"].lower()
        ]
    if search and search.strip():
        needle = search.strip().lower()
        rows = [
            loc for loc in rows
            if needle in loc["state"].lower()
            or needle in loc["authority_name"].lower()
            or needle in loc["high_court"].lower()
            or needle in loc["address"].lower()
        ]

    return LocationListResponse(
        disclaimer=MANDATORY_DISCLAIMER,
        total=len(rows),
        emergency_helplines=[HelplineOut(**h) for h in EMERGENCY_HELPLINES],
        locations=[
            LocationInfoOut(**loc, disclaimer=MANDATORY_DISCLAIMER) for loc in rows
        ],
    )


@app.get("/api/documents", response_model=DocumentListResponse, tags=["Documents"])
def list_documents():
    """Return catalog of downloadable awareness guides and blank templates."""
    return DocumentListResponse(
        disclaimer=MANDATORY_DISCLAIMER,
        total=len(DOCUMENT_CATALOG),
        documents=[
            DocumentMetaOut(
                **doc,
                download_url=f"/api/documents/{doc['id']}/download",
            )
            for doc in DOCUMENT_CATALOG
        ],
    )


@app.get("/api/documents/{doc_id}/download", tags=["Documents"])
def download_document(
    doc_id: str,
    format: str = Query(default="txt", pattern="^(txt|pdf)$"),
    db: Session = Depends(get_db),
):
    """Download a citizen awareness guide or blank template as TXT or branded PDF."""
    generated = generate_document_content(doc_id, db)
    if not generated:
        raise HTTPException(status_code=404, detail="Document not found.")
    filename, content = generated
    if format == "pdf":
        meta = next((d for d in DOCUMENT_CATALOG if d["id"] == doc_id), None)
        pdf_bytes = render_text_as_pdf(meta["title"] if meta else doc_id, content)
        pdf_name = filename.rsplit(".", 1)[0] + ".pdf"
        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={
                "Content-Disposition": f'attachment; filename="{pdf_name}"',
                "X-RightsFinder-Disclaimer": MANDATORY_DISCLAIMER,
            },
        )
    return PlainTextResponse(
        content=content,
        media_type="text/plain; charset=utf-8",
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"',
            "X-RightsFinder-Disclaimer": MANDATORY_DISCLAIMER,
        },
    )


@app.post("/api/documents/analysis-report", tags=["Documents"])
def download_analysis_report(payload: AnalysisReportRequest):
    """Generate and download a printable awareness report (PDF or TXT)."""
    loc = find_location(payload.location) if payload.location else None
    content = generate_analysis_report_text(
        situation=payload.situation,
        summary=payload.summary,
        matched_articles=payload.matched_articles,
        location=loc,
    )
    if payload.format == "pdf":
        pdf_bytes = render_text_as_pdf("Situation Analysis Awareness Report", content)
        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={
                "Content-Disposition": 'attachment; filename="RightsFinder_Analysis_Report.pdf"',
                "X-RightsFinder-Disclaimer": MANDATORY_DISCLAIMER,
            },
        )
    return PlainTextResponse(
        content=content,
        media_type="text/plain; charset=utf-8",
        headers={
            "Content-Disposition": 'attachment; filename="RightsFinder_Analysis_Report.txt"',
            "X-RightsFinder-Disclaimer": MANDATORY_DISCLAIMER,
        },
    )


@app.get("/api/rag/search", tags=["RAG"])
def rag_vector_search(
    q: str = Query(..., min_length=2, max_length=500, description="Query to run through the TF-IDF vector RAG retriever"),
    top_k: int = Query(default=5, ge=1, le=10),
    db: Session = Depends(get_db),
):
    """Inspect live RAG vector retrieval scores (TF-IDF + cosine similarity)."""
    hits = retrieve_top_articles(q.strip(), db, top_k=top_k)
    return {
        "disclaimer": MANDATORY_DISCLAIMER,
        "engine": "tfidf-cosine-vector-rag",
        "query": q.strip(),
        "total": len(hits),
        "results": [
            {
                "article_number": art.article_number,
                "title": art.title,
                "category": art.category,
                "similarity_score": score,
                "constitution_text": art.constitution_text,
            }
            for art, score in hits
        ],
    }


@app.get("/api/quiz", tags=["Quiz"])
def quiz_questions(count: int = Query(default=6, ge=1, le=10)):
    """Return randomized Constitutional Rights awareness quiz questions."""
    return get_quiz_questions(count=count)


@app.get("/api/analytics", tags=["Observability"])
def get_analytics(db: Session = Depends(get_db)):
    """Return live platform analytics, guardrail metrics, and RAG index stats."""
    rows = db.query(QueryHistory).order_by(QueryHistory.created_at.desc()).all()
    total_queries = len(rows)
    in_scope_count = sum(1 for r in rows if r.in_scope)
    blocked_count = total_queries - in_scope_count
    in_scope_rate = round((in_scope_count / total_queries) * 100, 1) if total_queries else 0.0

    mode_counts = Counter(r.mode for r in rows)
    article_counts: Counter = Counter()
    for r in rows:
        try:
            nums = json.loads(r.matched_article_numbers_json or "[]")
            for num in nums:
                article_counts[str(num)] += 1
        except Exception:
            continue

    top_articles = [
        {"article_number": num, "count": cnt}
        for num, cnt in article_counts.most_common(6)
    ]

    return {
        "disclaimer": MANDATORY_DISCLAIMER,
        "total_queries": total_queries,
        "in_scope_queries": in_scope_count,
        "guardrail_blocked_queries": blocked_count,
        "in_scope_rate_pct": in_scope_rate,
        "modes": {
            "local_fallback": mode_counts.get("local_fallback", 0),
            "gemini": mode_counts.get("gemini", 0),
            "guardrail": mode_counts.get("guardrail", 0),
        },
        "top_articles": top_articles,
        "rag_stats": get_rag_stats(db),
        "rate_limit": {
            "max_requests": 30,
            "window_seconds": 60,
            "protected_endpoints": ["/api/analyze", "/api/chat"],
        },
    }


@app.get("/api/history/export", tags=["History"])
def export_history_csv(db: Session = Depends(get_db)):
    """Export the SQLite query history audit log as a downloadable CSV file."""
    rows = (
        db.query(QueryHistory)
        .order_by(QueryHistory.created_at.desc(), QueryHistory.id.desc())
        .all()
    )
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["ID", "Timestamp (UTC)", "In Scope", "Engine Mode", "Matched Articles", "Situation"])
    for r in rows:
        nums = ", ".join(json.loads(r.matched_article_numbers_json or "[]"))
        ts = r.created_at.isoformat() if r.created_at else ""
        writer.writerow([r.id, ts, "Yes" if r.in_scope else "No", r.mode, nums, r.situation])

    return Response(
        content=buf.getvalue().encode("utf-8"),
        media_type="text/csv; charset=utf-8",
        headers={
            "Content-Disposition": 'attachment; filename="RightsFinder_Query_History.csv"',
            "X-RightsFinder-Disclaimer": MANDATORY_DISCLAIMER,
        },
    )
