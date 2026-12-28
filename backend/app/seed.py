"""Idempotent database seeder for Indian Constitutional Articles (Articles 12 to 35)."""

import json
import logging
from sqlalchemy.orm import Session

from app.config import ARTICLES_JSON_PATH
from app.models import ConstitutionalArticle

logger = logging.getLogger(__name__)


def load_articles_json() -> list[dict]:
    """Load the local fallback dataset of Indian Constitutional Articles."""
    with open(ARTICLES_JSON_PATH, "r", encoding="utf-8") as fh:
        return json.load(fh)


def seed_articles(db: Session) -> int:
    """Seed or update Articles 12 to 35 in SQLite on startup."""
    articles = load_articles_json()
    existing_map = {
        row.article_number: row for row in db.query(ConstitutionalArticle).all()
    }

    inserted = 0
    for idx, item in enumerate(articles, start=1):
        art_num = str(item["article_number"]).strip()
        if art_num in existing_map:
            row = existing_map[art_num]
            row.sort_order = idx
            row.part = item.get("part", "Part III - Fundamental Rights")
            row.category = item["category"]
            row.title = item["title"]
            row.constitution_text = item["constitution_text"]
            row.plain_explanation = item["plain_explanation"]
            row.key_points_json = json.dumps(item.get("key_points", []))
            row.keywords_json = json.dumps(item.get("keywords", []))
            row.is_omitted = bool(item.get("is_omitted", False))
        else:
            db.add(
                ConstitutionalArticle(
                    article_number=art_num,
                    sort_order=idx,
                    part=item.get("part", "Part III - Fundamental Rights"),
                    category=item["category"],
                    title=item["title"],
                    constitution_text=item["constitution_text"],
                    plain_explanation=item["plain_explanation"],
                    key_points_json=json.dumps(item.get("key_points", [])),
                    keywords_json=json.dumps(item.get("keywords", [])),
                    is_omitted=bool(item.get("is_omitted", False)),
                )
            )
            inserted += 1

    db.commit()
    total = db.query(ConstitutionalArticle).count()
    logger.info("Seeded %d new articles (total in DB: %d)", inserted, total)
    return total
