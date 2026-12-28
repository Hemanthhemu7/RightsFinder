"""SQLAlchemy ORM models for Constitutional Articles and query history."""

from datetime import datetime, timezone
from sqlalchemy import Boolean, Column, DateTime, Integer, String, Text

from app.database import Base


class ConstitutionalArticle(Base):
    """Stores Part III Fundamental Rights Articles of the Indian Constitution."""

    __tablename__ = "constitutional_articles"

    id = Column(Integer, primary_key=True, index=True)
    article_number = Column(String(16), unique=True, index=True, nullable=False)
    sort_order = Column(Integer, nullable=False, default=0)
    part = Column(String(64), nullable=False, default="Part III - Fundamental Rights")
    category = Column(String(128), nullable=False, index=True)
    title = Column(String(256), nullable=False)
    constitution_text = Column(Text, nullable=False)
    plain_explanation = Column(Text, nullable=False)
    key_points_json = Column(Text, nullable=False, default="[]")
    keywords_json = Column(Text, nullable=False, default="[]")
    is_omitted = Column(Boolean, nullable=False, default=False)


class QueryHistory(Base):
    """Stores citizen situation queries and matched Constitutional Articles."""

    __tablename__ = "query_history"

    id = Column(Integer, primary_key=True, index=True)
    situation = Column(Text, nullable=False)
    in_scope = Column(Boolean, nullable=False, default=True)
    mode = Column(String(32), nullable=False, default="local_fallback")
    summary = Column(Text, nullable=False)
    matched_article_numbers_json = Column(Text, nullable=False, default="[]")
    matched_results_json = Column(Text, nullable=False, default="[]")
    rejection_reason = Column(Text, nullable=True)
    created_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )
