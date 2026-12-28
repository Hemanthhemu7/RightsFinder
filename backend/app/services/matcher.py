"""Offline deterministic matcher grounded strictly in SQLite/JSON Articles 12–35."""

import json
import re
from typing import Dict, List, Tuple
from sqlalchemy.orm import Session

from app.config import MANDATORY_DISCLAIMER
from app.models import ConstitutionalArticle
from app.schemas import MatchedArticleOut
from app.services.guardrails import SUGGESTED_TOPICS
from app.services.rag_engine import retrieve_top_articles

# Curated multi-word phrase boosts for high-accuracy everyday situation matching.
PHRASE_BOOSTS: List[Tuple[str, Dict[str, int]]] = [
    ("without telling him why", {"22": 10, "21": 4}),
    ("without telling me why", {"22": 10, "21": 4}),
    ("without telling her why", {"22": 10, "21": 4}),
    ("without a reason", {"22": 8, "21": 3}),
    ("grounds of arrest", {"22": 12}),
    ("24 hours", {"22": 12, "21": 4}),
    ("magistrate", {"22": 10}),
    ("arrested", {"22": 9, "21": 5}),
    ("detained", {"22": 8, "21": 5}),
    ("police custody", {"22": 8, "21": 6}),
    ("refused admission", {"21A": 10, "29": 6, "15": 4}),
    ("school refused", {"21A": 12, "29": 5}),
    ("denied admission", {"21A": 9, "29": 8, "15": 4}),
    ("child working", {"24": 12, "23": 4}),
    ("child labour", {"24": 14, "23": 4}),
    ("child labor", {"24": 14, "23": 4}),
    ("factory", {"24": 7}),
    ("forced to work", {"23": 12}),
    ("without pay", {"23": 10}),
    ("bonded labour", {"23": 12}),
    ("bonded labor", {"23": 12}),
    ("trafficking", {"23": 12}),
    ("begar", {"23": 12}),
    ("untouchability", {"17": 14, "15": 4}),
    ("social boycott", {"17": 10, "15": 5}),
    ("separate glass", {"17": 10, "15": 5}),
    ("government job", {"16": 12, "14": 5, "15": 4}),
    ("public employment", {"16": 12, "14": 4}),
    ("peaceful protest", {"19": 12}),
    ("freedom of speech", {"19": 12}),
    ("form a union", {"19": 12}),
    ("social media post", {"19": 10}),
    ("censored", {"19": 10}),
    ("move freely", {"19": 10}),
    ("live in another state", {"19": 10}),
    ("practise any profession", {"19": 10}),
    ("punished twice", {"20": 14}),
    ("same offence", {"20": 12}),
    ("forced to confess", {"20": 12, "22": 4}),
    ("witness against", {"20": 12}),
    ("supreme court", {"32": 14}),
    ("habeas corpus", {"32": 14, "21": 5}),
    ("mandamus", {"32": 14}),
    ("writ", {"32": 12}),
    ("religious instruction", {"28": 12, "25": 4}),
    ("forced prayer", {"28": 12, "25": 6}),
    ("tax for religion", {"27": 14}),
    ("tax to promote", {"27": 12}),
    ("minority school", {"30": 12, "29": 6}),
    ("minority institution", {"30": 12, "29": 5}),
    ("preserve culture", {"29": 12}),
    ("conserve language", {"29": 12}),
    ("practise religion", {"25": 12}),
    ("worship", {"25": 9, "26": 4}),
    ("armed forces", {"33": 12}),
    ("martial law", {"34": 12}),
    ("foreign title", {"18": 12}),
    ("right to property", {"31": 12}),
    ("life and liberty", {"21": 12}),
    ("personal liberty", {"21": 12}),
    ("article 14", {"14": 20}),
    ("article 15", {"15": 20}),
    ("article 16", {"16": 20}),
    ("article 17", {"17": 20}),
    ("article 18", {"18": 20}),
    ("article 19", {"19": 20}),
    ("article 20", {"20": 20}),
    ("article 21a", {"21A": 22}),
    ("article 21", {"21": 20}),
    ("article 22", {"22": 20}),
    ("article 23", {"23": 20}),
    ("article 24", {"24": 20}),
    ("article 25", {"25": 20}),
    ("article 26", {"26": 20}),
    ("article 27", {"27": 20}),
    ("article 28", {"28": 20}),
    ("article 29", {"29": 20}),
    ("article 30", {"30": 20}),
    ("article 31", {"31": 20}),
    ("article 32", {"32": 20}),
    ("article 33", {"33": 20}),
    ("article 34", {"34": 20}),
    ("article 35", {"35": 20}),
]

# Regex for explicit child ages between 6 and 14 (for Article 21A / 24 matching).
CHILD_AGE_RE = re.compile(r"\b([6-9]|1[0-4])[\s-]*(year|yr)s?[\s-]*old\b", re.IGNORECASE)
UNDER_14_RE = re.compile(r"\b([1-9]|1[0-3])[\s-]*(year|yr)s?[\s-]*old\b", re.IGNORECASE)


def _tokenize(text: str) -> set[str]:
    return set(re.findall(r"[a-z0-9]+", text.lower()))


def match_articles_offline(
    situation: str, db: Session, max_results: int = 4
) -> Tuple[bool, str, List[MatchedArticleOut], List[str]]:
    """Deterministically match a citizen situation against seeded Articles 12–35.

    Returns: (in_scope, summary, matched_articles, suggested_topics)
    """
    articles = (
        db.query(ConstitutionalArticle)
        .order_by(ConstitutionalArticle.sort_order.asc())
        .all()
    )
    if not articles:
        return (
            False,
            "Constitutional dataset is currently empty. Please restart the backend to seed Articles 12–35.",
            [],
            SUGGESTED_TOPICS,
        )

    lower = situation.lower()
    query_tokens = _tokenize(lower)
    scores: Dict[str, int] = {a.article_number: 0 for a in articles}
    reasons: Dict[str, List[str]] = {a.article_number: [] for a in articles}

    # 1. Exact/phrase boosts (word-boundary match to avoid substring collisions like "writ" in "write")
    for phrase, boosts in PHRASE_BOOSTS:
        if re.search(rf"\b{re.escape(phrase)}\b", lower):
            for art_num, pts in boosts.items():
                if art_num in scores:
                    scores[art_num] += pts
                    reasons[art_num].append(phrase)

    # 2. Age-aware boosts strictly tied to Constitutional age thresholds
    if CHILD_AGE_RE.search(lower) and any(
        w in lower for w in ("school", "education", "admission", "study", "class", "student")
    ):
        scores["21A"] += 12
        reasons["21A"].append("child aged 6–14 and education/school")
    if UNDER_14_RE.search(lower) and any(
        w in lower for w in ("work", "job", "factory", "mine", "employ", "labour", "labor", "hazardous")
    ):
        scores["24"] += 12
        reasons["24"].append("child below age 14 and employment")

    # 3. Keyword overlap with each Article's metadata
    for article in articles:
        keywords: List[str] = json.loads(article.keywords_json or "[]")
        for kw in keywords:
            kw_lower = kw.lower()
            if " " in kw_lower:
                if kw_lower in lower:
                    scores[article.article_number] += 6
                    if kw_lower not in reasons[article.article_number]:
                        reasons[article.article_number].append(kw_lower)
            else:
                if kw_lower in query_tokens:
                    scores[article.article_number] += 3
                    if kw_lower not in reasons[article.article_number]:
                        reasons[article.article_number].append(kw_lower)

        # Mild boost for direct word overlap with official title
        title_tokens = _tokenize(article.title) - {
            "of", "in", "to", "the", "and", "or", "for", "on", "by", "as", "certain", "any", "with", "respect",
        }
        overlap = query_tokens.intersection(title_tokens)
        if overlap:
            scores[article.article_number] += len(overlap) * 2

    # 4. Hybrid RAG boost: TF-IDF cosine similarity vector retrieval
    rag_hits = retrieve_top_articles(situation, db, top_k=6)
    for art, sim in rag_hits:
        if sim >= 0.12:
            scores[art.article_number] += int(round(sim * 20))
            if not reasons[art.article_number]:
                reasons[art.article_number].append(f"semantic similarity ({sim:.2f})")

    # Rank non-omitted articles first unless the user explicitly asked about property/omitted article.
    ranked = sorted(
        articles,
        key=lambda a: (scores[a.article_number], -a.sort_order),
        reverse=True,
    )

    top_articles = [
        a
        for a in ranked
        if scores[a.article_number] >= 3
        and (not a.is_omitted or scores[a.article_number] >= 12)
    ][:max_results]

    if not top_articles:
        return (
            False,
            "I could not confidently match this query to a specific Fundamental Right in Part III (Articles 12–35) of the Indian Constitution. Try describing a real-life rights situation using everyday terms.",
            [],
            SUGGESTED_TOPICS,
        )

    top_score = scores[top_articles[0].article_number]
    matched_out: List[MatchedArticleOut] = []
    for idx, article in enumerate(top_articles):
        art_score = scores[article.article_number]
        relevance = "Primary" if (idx == 0 or art_score >= max(6, int(top_score * 0.65))) else "Related"
        hit_terms = reasons[article.article_number][:3]
        if hit_terms:
            terms_str = ", ".join(f"'{t}'" for t in hit_terms)
            how_it_applies = (
                f"This situation relates to terms such as {terms_str}, which connect directly "
                f"to Article {article.article_number} ({article.title}) under {article.category}. "
                f"{article.plain_explanation}"
            )
        else:
            how_it_applies = (
                f"Article {article.article_number} ({article.title}) under {article.category} is relevant "
                f"to the constitutional context described. {article.plain_explanation}"
            )

        matched_out.append(
            MatchedArticleOut(
                article_number=article.article_number,
                category=article.category,
                title=article.title,
                constitution_text=article.constitution_text,
                plain_explanation=article.plain_explanation,
                how_it_applies=how_it_applies,
                key_points=json.loads(article.key_points_json or "[]"),
                relevance=relevance,
                disclaimer=MANDATORY_DISCLAIMER,
            )
        )

    art_labels = ", ".join(f"Article {m.article_number}" for m in matched_out)
    summary = (
        f"Based strictly on the text of Part III (Fundamental Rights) of the Indian Constitution, "
        f"your situation most closely relates to {art_labels}. Review each Article's official text "
        f"and plain-language explanation below."
    )
    return True, summary, matched_out, []
