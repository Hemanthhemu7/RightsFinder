"""Automated API, grounding, guardrail, and feature tests for RightsFinder."""

import os
import sys
from pathlib import Path

from fastapi.testclient import TestClient

# Ensure backend/app is importable from repo root or backend dir
BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

# Use an isolated test SQLite DB
TEST_DB = BACKEND_DIR / "test_rightsfinder.db"
os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB.as_posix()}"

from app.config import MANDATORY_DISCLAIMER  # noqa: E402
from app.main import app  # noqa: E402


def _client():
    return TestClient(app)


def test_health_and_seeded_articles():
    with _client() as client:
        r = client.get("/api/health")
        assert r.status_code == 200
        data = r.json()
        assert data["status"] == "ok"
        assert data["articles_seeded"] == 30
        assert data["disclaimer"] == MANDATORY_DISCLAIMER


def test_articles_directory_and_lookup():
    with _client() as client:
        r = client.get("/api/articles")
        assert r.status_code == 200
        data = r.json()
        assert data["total"] == 30
        assert data["disclaimer"] == MANDATORY_DISCLAIMER

        r2 = client.get("/api/articles/21a")
        assert r2.status_code == 200
        assert r2.json()["article_number"] == "21A"
        assert r2.json()["disclaimer"] == MANDATORY_DISCLAIMER

        r_missing = client.get("/api/articles/999")
        assert r_missing.status_code == 404


def test_analyze_in_scope_situations_with_location():
    with _client() as client:
        client.delete("/api/history")

        r = client.post(
            "/api/analyze",
            json={
                "situation": "The police arrested my friend without telling him why.",
                "location": "karnataka",
            },
        )
        assert r.status_code == 200
        data = r.json()
        nums = [m["article_number"] for m in data["matched_articles"]]
        assert data["in_scope"] is True
        assert "22" in nums
        assert data["disclaimer"] == MANDATORY_DISCLAIMER
        assert data["location_info"] is not None
        assert "Karnataka" in data["location_info"]["authority_name"]
        assert all(m["disclaimer"] == MANDATORY_DISCLAIMER for m in data["matched_articles"])

        r_edu = client.post(
            "/api/analyze",
            json={"situation": "A school refused admission to a 10-year-old child."},
        )
        assert r_edu.status_code == 200
        edu_nums = [m["article_number"] for m in r_edu.json()["matched_articles"]]
        assert "21A" in edu_nums

        r_child = client.post(
            "/api/analyze",
            json={"situation": "A 12-year-old child is working in a hazardous factory."},
        )
        assert r_child.status_code == 200
        child_nums = [m["article_number"] for m in r_child.json()["matched_articles"]]
        assert "24" in child_nums


def test_analyze_guardrails_out_of_scope():
    with _client() as client:
        cases = [
            "Write a Python script to sort numbers and give me a biryani recipe.",
            "Will I win my case? Predict the verdict.",
            "How to evade police and hide evidence after stealing.",
        ]
        for query in cases:
            r = client.post("/api/analyze", json={"situation": query})
            assert r.status_code == 200
            data = r.json()
            assert data["in_scope"] is False, f"Expected out-of-scope for: {query}"
            assert data["mode"] == "guardrail"
            assert data["disclaimer"] == MANDATORY_DISCLAIMER
            assert data["matched_articles"] == []


def test_chat_endpoint_returns_reply():
    with _client() as client:
        r = client.post(
            "/api/chat",
            json={"message": "Police arrested my friend without telling him why"},
        )
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data["reply"], str) and len(data["reply"]) > 20
        assert "Article 22" in data["reply"]
        assert data["disclaimer"] == MANDATORY_DISCLAIMER

        r_oos = client.post(
            "/api/chat",
            json={"message": "Write a Python script to sort a list"},
        )
        assert r_oos.status_code == 200
        assert "not legal advice" in r_oos.json()["reply"].lower()


def test_locations_and_documents_endpoints():
    with _client() as client:
        loc_r = client.get("/api/locations")
        assert loc_r.status_code == 200
        loc_data = loc_r.json()
        assert loc_data["total"] >= 10
        assert len(loc_data["emergency_helplines"]) >= 4
        assert loc_data["disclaimer"] == MANDATORY_DISCLAIMER

        doc_r = client.get("/api/documents")
        assert doc_r.status_code == 200
        docs = doc_r.json()["documents"]
        assert len(docs) >= 3

        dl = client.get("/api/documents/arrest-safeguards-checklist/download")
        assert dl.status_code == 200
        assert "attachment;" in dl.headers.get("content-disposition", "")
        assert MANDATORY_DISCLAIMER in dl.text

        rep = client.post(
            "/api/documents/analysis-report",
            json={
                "situation": "Test arrest situation",
                "summary": "Matches Article 22",
                "matched_articles": [
                    {
                        "article_number": "22",
                        "title": "Protection against arrest",
                        "category": "Right to Freedom",
                        "constitution_text": "No person...",
                        "plain_explanation": "Right to lawyer...",
                    }
                ],
                "location": "karnataka",
                "format": "txt",
            },
        )
        assert rep.status_code == 200
        assert "Karnataka State Legal Services Authority" in rep.text
        assert MANDATORY_DISCLAIMER in rep.text

        # Real PDF downloads
        pdf_doc = client.get("/api/documents/arrest-safeguards-checklist/download?format=pdf")
        assert pdf_doc.status_code == 200
        assert pdf_doc.headers.get("content-type") == "application/pdf"
        assert pdf_doc.content.startswith(b"%PDF-")

        pdf_rep = client.post(
            "/api/documents/analysis-report",
            json={
                "situation": "Test arrest situation",
                "summary": "Matches Article 22",
                "matched_articles": [
                    {
                        "article_number": "22",
                        "title": "Protection against arrest",
                        "category": "Right to Freedom",
                        "constitution_text": "No person...",
                        "plain_explanation": "Right to lawyer...",
                    }
                ],
                "location": "karnataka",
                "format": "pdf",
            },
        )
        assert pdf_rep.status_code == 200
        assert pdf_rep.headers.get("content-type") == "application/pdf"
        assert pdf_rep.content.startswith(b"%PDF-")


def test_history_lifecycle():
    with _client() as client:
        client.delete("/api/history")
        assert client.get("/api/history").json()["total"] == 0

        r = client.post(
            "/api/analyze",
            json={"situation": "Article 14 equality before law"},
        )
        hist_id = r.json()["history_id"]
        assert hist_id is not None

        h = client.get("/api/history").json()
        assert h["total"] == 1

        d = client.delete(f"/api/history/{hist_id}")
        assert d.status_code == 200
        assert client.get("/api/history").json()["total"] == 0


def test_rag_vector_search_endpoint():
    with _client() as client:
        r = client.get("/api/rag/search", params={"q": "cops locked up my friend with no advocate", "top_k": 3})
        assert r.status_code == 200
        data = r.json()
        assert data["engine"] == "tfidf-cosine-vector-rag"
        assert data["disclaimer"] == MANDATORY_DISCLAIMER
        assert len(data["results"]) >= 1
        top_nums = [item["article_number"] for item in data["results"]]
        assert "22" in top_nums
        assert all(0.0 <= item["similarity_score"] <= 1.0 for item in data["results"])


def test_quiz_endpoint():
    with _client() as client:
        r = client.get("/api/quiz", params={"count": 5})
        assert r.status_code == 200
        data = r.json()
        assert data["total"] == 5
        assert len(data["questions"]) == 5
        assert data["disclaimer"] == MANDATORY_DISCLAIMER
        for q in data["questions"]:
            assert q["correct_answer"] in q["options"]


def test_security_headers_tracing_and_rate_limit():
    with _client() as client:
        r = client.get("/api/health")
        assert r.status_code == 200
        assert "X-Request-ID" in r.headers
        assert "X-Response-Time-Ms" in r.headers
        assert r.headers.get("X-Content-Type-Options") == "nosniff"
        assert r.headers.get("X-Frame-Options") == "DENY"
        assert "microphone=(self)" in r.headers.get("Permissions-Policy", "")

        post_r = client.post("/api/chat", json={"message": "Explain Article 14"})
        assert post_r.status_code == 200
        assert post_r.headers.get("X-RateLimit-Limit") == "30"
        assert int(post_r.headers.get("X-RateLimit-Remaining", "-1")) >= 0


def test_analytics_and_csv_export():
    with _client() as client:
        client.delete("/api/history")
        client.post("/api/analyze", json={"situation": "Police arrested my friend without reason."})
        client.post("/api/analyze", json={"situation": "Write a Python script to sort numbers."})

        a = client.get("/api/analytics")
        assert a.status_code == 200
        data = a.json()
        assert data["disclaimer"] == MANDATORY_DISCLAIMER
        assert data["total_queries"] == 2
        assert data["in_scope_queries"] == 1
        assert data["guardrail_blocked_queries"] == 1
        assert data["rag_stats"]["vocabulary_size"] > 100
        assert len(data["top_articles"]) >= 1

        csv_r = client.get("/api/history/export")
        assert csv_r.status_code == 200
        assert "text/csv" in csv_r.headers.get("content-type", "")
        assert "attachment;" in csv_r.headers.get("content-disposition", "")
        assert "Matched Articles" in csv_r.text


def teardown_module(_module):
    if TEST_DB.exists():
        try:
            TEST_DB.unlink()
        except OSError:
            pass
