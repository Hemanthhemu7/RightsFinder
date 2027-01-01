"""Lightweight hybrid RAG retrieval engine for RightsFinder.

Uses pure-Python TF-IDF vector embeddings + cosine similarity (zero extra
heavy dependencies, ideal for Render free tier's 512 MB memory limit) combined
with keyword/phrase signals for high-precision retrieval over Part III
Fundamental Rights (Articles 12–35).
"""

import json
import math
import re
from collections import Counter
from typing import Dict, List, Tuple
from sqlalchemy.orm import Session

from app.models import ConstitutionalArticle

STOPWORDS = {
    "a", "an", "and", "are", "as", "at", "be", "but", "by", "can", "could",
    "did", "do", "does", "for", "from", "had", "has", "have", "he", "her",
    "here", "him", "his", "how", "i", "if", "in", "into", "is", "it", "its",
    "me", "my", "no", "not", "of", "on", "or", "our", "out", "she", "should",
    "so", "some", "such", "that", "the", "their", "them", "then", "there",
    "these", "they", "this", "to", "up", "us", "was", "we", "were", "what",
    "when", "where", "which", "who", "why", "will", "with", "would", "you",
    "your", "about", "after", "before", "been", "being", "very", "just",
}

# Small synonym expansion map so everyday phrasing matches Constitutional terms.
SYNONYM_MAP: Dict[str, List[str]] = {
    "cop": ["police", "arrest"],
    "cops": ["police", "arrest"],
    "jail": ["custody", "detention", "arrest"],
    "locked": ["detention", "custody", "confined"],
    "advocate": ["lawyer", "legal", "practitioner"],
    "attorney": ["lawyer", "legal", "practitioner"],
    "judge": ["magistrate", "court"],
    "kid": ["child", "minor"],
    "kids": ["child", "minor"],
    "boy": ["child", "minor"],
    "girl": ["child", "minor", "woman"],
    "bias": ["discrimination", "unfair", "equality"],
    "unfair": ["equality", "discrimination"],
    "salary": ["wages", "pay", "labour"],
    "slave": ["forced", "labour", "begar", "trafficking"],
    "pray": ["worship", "religion", "religious"],
    "church": ["religion", "worship"],
    "mosque": ["religion", "worship"],
    "temple": ["religion", "worship"],
    "speak": ["speech", "expression"],
    "talk": ["speech", "expression"],
    "protest": ["assemble", "peaceably", "speech"],
    "rally": ["assemble", "peaceably", "speech"],
    "study": ["education", "school"],
    "college": ["school", "education", "admission"],
}


def _stem(word: str) -> str:
    """Tiny suffix normalizer (zero-dependency, safe for legal/everyday English)."""
    if len(word) <= 4:
        return word
    for suffix in ("ing", "tion", "ment", "ness", "able", "ible", "ies", "ied", "ed", "es", "s"):
        if word.endswith(suffix) and len(word) - len(suffix) >= 3:
            if suffix in ("ies", "ied"):
                return word[: -len(suffix)] + "y"
            return word[: -len(suffix)]
    return word


def tokenize_with_bigrams(text: str, expand_synonyms: bool = False) -> List[str]:
    """Tokenize into normalized unigrams and bigrams."""
    raw = re.findall(r"[a-z0-9]+", (text or "").lower())
    filtered = [tok for tok in raw if tok not in STOPWORDS and len(tok) > 1]

    expanded = list(filtered)
    if expand_synonyms:
        for tok in filtered:
            if tok in SYNONYM_MAP:
                expanded.extend(SYNONYM_MAP[tok])

    stems = [_stem(tok) for tok in expanded]
    bigrams = [
        f"{filtered[i]}_{filtered[i + 1]}"
        for i in range(len(filtered) - 1)
    ]
    return stems + bigrams


class ConstitutionalRAGIndex:
    """In-memory TF-IDF + cosine similarity vector index over seeded Articles.

    Stores only plain Python values (no detached ORM objects) so it is safe to
    reuse across FastAPI requests and SQLAlchemy sessions.
    """

    def __init__(self, articles: List[ConstitutionalArticle]):
        self.article_meta: Dict[str, dict] = {
            a.article_number: {"is_omitted": bool(a.is_omitted)}
            for a in articles
        }
        self._raw_articles = articles
        self.doc_vectors: Dict[str, Dict[str, float]] = {}
        self.doc_norms: Dict[str, float] = {}
        self.idf: Dict[str, float] = {}
        self._build_index()
        self._raw_articles = []  # Release ORM references immediately

    def _article_text(self, article: ConstitutionalArticle) -> str:
        key_points = " ".join(json.loads(article.key_points_json or "[]"))
        keywords = " ".join(json.loads(article.keywords_json or "[]"))
        # Weight title & keywords slightly higher for accurate retrieval
        return " ".join([
            article.article_number,
            article.title,
            article.title,
            article.category,
            article.constitution_text,
            article.plain_explanation,
            key_points,
            keywords,
            keywords,
        ])

    def _build_index(self) -> None:
        n_docs = len(self._raw_articles)
        if n_docs == 0:
            return

        tokenized_docs: Dict[str, List[str]] = {}
        df_counter: Counter = Counter()

        for art in self._raw_articles:
            tokens = tokenize_with_bigrams(self._article_text(art), expand_synonyms=False)
            tokenized_docs[art.article_number] = tokens
            for term in set(tokens):
                df_counter[term] += 1

        self.idf = {
            term: math.log((1 + n_docs) / (1 + df)) + 1.0
            for term, df in df_counter.items()
        }

        for art_num, tokens in tokenized_docs.items():
            tf = Counter(tokens)
            vec = {
                term: (1.0 + math.log(count)) * self.idf[term]
                for term, count in tf.items()
                if term in self.idf
            }
            norm = math.sqrt(sum(v * v for v in vec.values())) or 1.0
            self.doc_vectors[art_num] = vec
            self.doc_norms[art_num] = norm

    def search_numbers(self, query: str, top_k: int = 5) -> List[Tuple[str, float]]:
        """Return top-K `(article_number, cosine_score)` pairs ranked in [0, 1]."""
        if not self.article_meta or not query.strip():
            return []

        q_tokens = tokenize_with_bigrams(query, expand_synonyms=True)
        q_tf = Counter(q_tokens)
        q_vec = {
            term: (1.0 + math.log(count)) * self.idf[term]
            for term, count in q_tf.items()
            if term in self.idf
        }
        if not q_vec:
            return []

        q_norm = math.sqrt(sum(v * v for v in q_vec.values())) or 1.0
        scored: List[Tuple[str, float]] = []

        for art_num, meta in self.article_meta.items():
            d_vec = self.doc_vectors[art_num]
            dot = sum(val * d_vec.get(term, 0.0) for term, val in q_vec.items())
            if dot <= 0.0:
                continue
            sim = dot / (q_norm * self.doc_norms[art_num])
            # Penalize omitted articles unless explicitly mentioned in query
            if meta["is_omitted"] and art_num.lower() not in query.lower():
                sim *= 0.35
            scored.append((art_num, round(min(sim, 1.0), 4)))

        scored.sort(key=lambda pair: pair[1], reverse=True)
        return scored[:top_k]


_cached_index: ConstitutionalRAGIndex | None = None
_cached_count: int = -1


def get_rag_index(db: Session) -> ConstitutionalRAGIndex:
    """Return a cached TF-IDF vector index over the seeded SQLite Articles."""
    global _cached_index, _cached_count
    count = db.query(ConstitutionalArticle).count()
    if _cached_index is None or _cached_count != count:
        articles = (
            db.query(ConstitutionalArticle)
            .order_by(ConstitutionalArticle.sort_order.asc())
            .all()
        )
        _cached_index = ConstitutionalRAGIndex(articles)
        _cached_count = count
    return _cached_index


def retrieve_top_articles(
    query: str, db: Session, top_k: int = 5
) -> List[Tuple[ConstitutionalArticle, float]]:
    """Public helper returning live `(ConstitutionalArticle, cosine_score)` pairs."""
    index = get_rag_index(db)
    ranked = index.search_numbers(query, top_k=top_k)
    if not ranked:
        return []
    art_nums = [num for num, _score in ranked]
    rows = (
        db.query(ConstitutionalArticle)
        .filter(ConstitutionalArticle.article_number.in_(art_nums))
        .all()
    )
    row_map = {r.article_number: r for r in rows}
    return [(row_map[num], score) for num, score in ranked if num in row_map]


def get_rag_stats(db: Session) -> Dict[str, int | str]:
    """Return live RAG vector index metadata for observability/analytics."""
    index = get_rag_index(db)
    return {
        "engine": "tfidf-cosine-vector-rag",
        "indexed_articles": len(index.article_meta),
        "vocabulary_size": len(index.idf),
    }
