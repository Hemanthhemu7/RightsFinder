"""Pydantic schemas for RightsFinder API requests and responses."""

from datetime import datetime
from typing import List, Literal, Optional
from pydantic import BaseModel, Field

from app.config import MANDATORY_DISCLAIMER


class AnalyzeRequest(BaseModel):
    """Request payload for analyzing a real-life citizen situation."""

    situation: str = Field(
        ...,
        min_length=3,
        max_length=1500,
        description="Real-life situation described in plain everyday language.",
        examples=["The police arrested my friend without telling him why."],
    )
    location: Optional[str] = Field(
        default=None,
        max_length=100,
        description="Optional State or Union Territory for local Legal Services Authority info.",
    )


class ArticleOut(BaseModel):
    """Full representation of a Constitutional Article."""

    article_number: str
    part: str = "Part III - Fundamental Rights"
    category: str
    title: str
    constitution_text: str
    plain_explanation: str
    key_points: List[str] = Field(default_factory=list)
    is_omitted: bool = False
    disclaimer: str = MANDATORY_DISCLAIMER


class MatchedArticleOut(BaseModel):
    """A matched Constitutional Article returned for a citizen query."""

    article_number: str
    category: str
    title: str
    constitution_text: str
    plain_explanation: str
    how_it_applies: str
    key_points: List[str] = Field(default_factory=list)
    relevance: Literal["Primary", "Related"] = "Primary"
    disclaimer: str = MANDATORY_DISCLAIMER


class LocationInfoOut(BaseModel):
    """State or Union Territory Legal Services Authority info."""

    id: str
    state: str
    type: str
    authority_name: str
    helpline: str
    high_court: str
    official_portal: str
    address: str
    constitutional_note: str
    disclaimer: str = MANDATORY_DISCLAIMER


class HelplineOut(BaseModel):
    """Official Indian emergency/awareness helpline."""

    label: str
    number: str


class LocationListResponse(BaseModel):
    """Structured response for GET /api/locations."""

    disclaimer: str = MANDATORY_DISCLAIMER
    total: int
    emergency_helplines: List[HelplineOut]
    locations: List[LocationInfoOut]


class DocumentMetaOut(BaseModel):
    """Metadata for a downloadable awareness document or template."""

    id: str
    title: str
    category: str
    filename: str
    description: str
    format: str
    download_url: str


class DocumentListResponse(BaseModel):
    """Structured response for GET /api/documents."""

    disclaimer: str = MANDATORY_DISCLAIMER
    total: int
    documents: List[DocumentMetaOut]


class AnalysisReportRequest(BaseModel):
    """Payload to generate a downloadable report from an analysis result."""

    situation: str
    summary: str
    matched_articles: List[dict] = Field(default_factory=list)
    location: Optional[str] = None
    format: Literal["txt", "pdf"] = "pdf"


class AnalyzeResponse(BaseModel):
    """Structured response for POST /api/analyze."""

    disclaimer: str = MANDATORY_DISCLAIMER
    in_scope: bool
    mode: Literal["gemini", "local_fallback", "guardrail"]
    situation: str
    summary: str
    rejection_reason: Optional[str] = None
    suggested_topics: List[str] = Field(default_factory=list)
    matched_articles: List[MatchedArticleOut] = Field(default_factory=list)
    location_info: Optional[LocationInfoOut] = None
    history_id: Optional[int] = None
    analyzed_at: datetime


class ArticleListResponse(BaseModel):
    """Structured response for GET /api/articles."""

    disclaimer: str = MANDATORY_DISCLAIMER
    total: int
    categories: List[str]
    articles: List[ArticleOut]


class HistoryEntryOut(BaseModel):
    """Single stored search history item."""

    id: int
    situation: str
    in_scope: bool
    mode: str
    summary: str
    matched_article_numbers: List[str]
    matched_articles: List[MatchedArticleOut] = Field(default_factory=list)
    rejection_reason: Optional[str] = None
    created_at: datetime
    disclaimer: str = MANDATORY_DISCLAIMER


class HistoryListResponse(BaseModel):
    """Structured response for GET /api/history."""

    disclaimer: str = MANDATORY_DISCLAIMER
    total: int
    entries: List[HistoryEntryOut]


class HealthResponse(BaseModel):
    """Health check response payload."""

    status: str
    app: str
    version: str
    articles_seeded: int
    gemini_configured: bool
    default_mode: Literal["gemini", "local_fallback"]
    disclaimer: str = MANDATORY_DISCLAIMER


class DeleteResponse(BaseModel):
    """Response for delete operations on query history."""

    disclaimer: str = MANDATORY_DISCLAIMER
    deleted: bool
    message: str


class ChatRequest(BaseModel):
    """Request payload for the floating chatbot widget endpoint."""

    message: str = Field(..., min_length=1, max_length=1500)


class ChatResponse(BaseModel):
    """Response payload for POST /api/chat returning Markdown reply text."""

    reply: str
    disclaimer: str = MANDATORY_DISCLAIMER
