"""Application configuration and constants."""

import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")
load_dotenv(BASE_DIR.parent / ".env")

APP_NAME = "RightsFinder - Know Your Rights"
APP_VERSION = "1.0.0"

# Mandatory disclaimer required on EVERY API response payload and UI card.
MANDATORY_DISCLAIMER = "This is for awareness, not legal advice. Consult a lawyer."

DATABASE_URL: str = os.getenv("DATABASE_URL", f"sqlite:///{(BASE_DIR / 'rightsfinder.db').as_posix()}")

GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "").strip()
GEMINI_MODEL: str = os.getenv("GEMINI_MODEL", "gemini-2.0-flash").strip() or "gemini-2.0-flash"

_raw_origins = os.getenv(
    "CORS_ORIGINS",
    "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000,http://127.0.0.1:3000",
)
CORS_ORIGINS = [origin.strip() for origin in _raw_origins.split(",") if origin.strip()]

ARTICLES_JSON_PATH = Path(__file__).resolve().parent / "data" / "articles.json"
