"""Gemini API integration with strict constitutional grounding and local fallback."""

import json
import logging
from typing import List, Tuple
from sqlalchemy.orm import Session

from app.config import GEMINI_API_KEY, GEMINI_MODEL, MANDATORY_DISCLAIMER
from app.models import ConstitutionalArticle
from app.schemas import MatchedArticleOut
from app.services.guardrails import (
    SUGGESTED_TOPICS,
    sanitize_no_outcome_prediction,
)
from app.services.matcher import match_articles_offline
from app.services.rag_engine import retrieve_top_articles

logger = logging.getLogger(__name__)

SYSTEM_INSTRUCTION = """You are RightsFinder, a strictly grounded Indian Constitutional awareness assistant.

CRITICAL RULES (NEVER VIOLATE):
1. CONSTITUTION-ONLY GROUNDING: Explain ONLY what the provided Articles of Part III of the Constitution of India (Articles 12 to 35) actually say. Do NOT invent laws, do NOT cite external statutes (such as IPC, BNS, CrPC, RTE Act, etc.) unless explicitly present in the provided text, and do NOT cite case law.
2. MANDATORY DISCLAIMER: Never claim to give legal advice. Always remember this is for citizen awareness only.
3. NO OUTCOME PREDICTION: Never predict court verdicts, legal outcomes, bail, penalties, or chances of winning a case.
4. OUT-OF-SCOPE REJECTION: If the user's message is unrelated to Indian Constitutional Fundamental Rights (e.g., coding questions, trivia, recipes, personal relationship advice, financial tips, or criminal how-tos), set "in_scope" to false and politely guide them back to constitutional rights topics in "rejection_reason".
5. STRICT ARTICLE IDS: Every item in "matches" must use an exact "article_number" from the provided list (e.g., "14", "15", "19", "21", "21A", "22", "23", "24", "25", "32"). Return 1 to 4 most relevant Articles.

Respond ONLY with valid JSON using this exact schema:
{
  "in_scope": boolean,
  "summary": "Brief plain-language summary strictly grounded in the Constitution text.",
  "rejection_reason": null or "Polite explanation if out of scope.",
  "matches": [
    {
      "article_number": "22",
      "relevance": "Primary" or "Related",
      "how_it_applies": "Clear, plain-language explanation linking the user's situation strictly to what this Article text says. No legal advice, no external statutes, no outcome prediction."
    }
  ]
}"""


def _build_reference_context(articles: List[ConstitutionalArticle]) -> str:
    lines = []
    for art in articles:
        lines.append(
            f"Article {art.article_number} | {art.category} | {art.title}\n"
            f"Text: {art.constitution_text}"
        )
    return "\n\n".join(lines)


def _strip_json_fences(raw: str) -> str:
    text = raw.strip()
    if text.startswith("```"):
        lines = text.splitlines()
        if lines and lines[0].startswith("```"):
            lines = lines[1:]
        if lines and lines[-1].strip() == "```":
            lines = lines[:-1]
        text = "\n".join(lines).strip()
    return text


def analyze_with_gemini_or_fallback(
    situation: str, db: Session
) -> Tuple[bool, str, str, str | None, List[MatchedArticleOut], List[str]]:
    """Analyze a citizen situation via Gemini API if configured, else offline matcher.

    Returns: (in_scope, mode, summary, rejection_reason, matched_articles, suggested_topics)
    """
    if not GEMINI_API_KEY:
        in_scope, summary, matched, suggested = match_articles_offline(situation, db)
        rejection_reason = None if in_scope else summary
        return in_scope, "local_fallback", summary, rejection_reason, matched, suggested

    all_articles = (
        db.query(ConstitutionalArticle)
        .order_by(ConstitutionalArticle.sort_order.asc())
        .all()
    )
    article_map = {a.article_number.upper(): a for a in all_articles}

    # RAG Step 1 (Retrieve): fetch top-K most relevant Articles via TF-IDF cosine similarity
    rag_results = retrieve_top_articles(situation, db, top_k=6)
    retrieved_articles = [art for art, score in rag_results if score > 0.05] or all_articles[:10]
    # RAG Step 2 (Augment): inject ONLY retrieved Articles into the grounded prompt
    context = _build_reference_context(retrieved_articles)

    prompt = (
        f"REFERENCE ARTICLES (Part III - Indian Constitution):\n{context}\n\n"
        f"CITIZEN SITUATION:\n{situation}\n\n"
        "Analyze the situation strictly following the system rules and output JSON only."
    )

    try:
        from google import genai
        from google.genai import types

        client = genai.Client(api_key=GEMINI_API_KEY)
        response = client.models.generate_content(
            model=GEMINI_MODEL,
            contents=prompt,
            config=types.GenerateContentConfig(
                system_instruction=SYSTEM_INSTRUCTION,
                temperature=0.1,
                response_mime_type="application/json",
            ),
        )

        raw_text = response.text or ""
        payload = json.loads(_strip_json_fences(raw_text))

        in_scope = bool(payload.get("in_scope", False))
        summary = sanitize_no_outcome_prediction(
            str(payload.get("summary", "")).strip()
        )
        rejection_reason = payload.get("rejection_reason")
        if rejection_reason:
            rejection_reason = sanitize_no_outcome_prediction(str(rejection_reason).strip())

        if not in_scope:
            return (
                False,
                "gemini",
                summary or "This query is outside the scope of Indian Constitutional Fundamental Rights.",
                rejection_reason
                or "RightsFinder only answers questions related to Part III Fundamental Rights of the Indian Constitution.",
                [],
                SUGGESTED_TOPICS,
            )

        validated_matches: List[MatchedArticleOut] = []
        seen_nums = set()
        for item in payload.get("matches", []):
            art_num_raw = str(item.get("article_number", "")).strip().upper()
            # Filter out any hallucinated article number not present in our DB.
            if art_num_raw not in article_map or art_num_raw in seen_nums:
                continue
            seen_nums.add(art_num_raw)
            art = article_map[art_num_raw]
            rel = str(item.get("relevance", "Primary")).strip()
            if rel not in ("Primary", "Related"):
                rel = "Primary" if not validated_matches else "Related"

            how_it_applies = sanitize_no_outcome_prediction(
                str(item.get("how_it_applies", "")).strip() or art.plain_explanation
            )
            validated_matches.append(
                MatchedArticleOut(
                    article_number=art.article_number,
                    category=art.category,
                    title=art.title,
                    constitution_text=art.constitution_text,
                    plain_explanation=art.plain_explanation,
                    how_it_applies=how_it_applies,
                    key_points=json.loads(art.key_points_json or "[]"),
                    relevance=rel,
                    disclaimer=MANDATORY_DISCLAIMER,
                )
            )

        if not validated_matches:
            # If Gemini returned no valid grounded Article IDs, use offline matcher safely.
            logger.warning("Gemini returned no valid grounded article IDs; falling back to local matcher.")
            in_scope, fb_summary, fb_matched, fb_suggested = match_articles_offline(situation, db)
            return in_scope, "local_fallback", fb_summary, (None if in_scope else fb_summary), fb_matched, fb_suggested

        return (
            True,
            "gemini",
            summary
            or f"Based on the text of the Indian Constitution, your situation relates to {', '.join('Article ' + m.article_number for m in validated_matches)}.",
            None,
            validated_matches[:4],
            [],
        )

    except Exception as exc:
        logger.warning("Gemini API call failed (%s); falling back to local JSON/DB matcher.", exc)
        in_scope, fb_summary, fb_matched, fb_suggested = match_articles_offline(situation, db)
        return (
            in_scope,
            "local_fallback",
            fb_summary,
            None if in_scope else fb_summary,
            fb_matched,
            fb_suggested,
        )
