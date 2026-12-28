"""Downloadable citizen-awareness documents and templates for RightsFinder.

All generated files strictly include the mandatory disclaimer and avoid
legal advice, external statute hallucinations, or outcome predictions.
"""

import io
import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Dict, List, Optional
from sqlalchemy.orm import Session

from app.config import MANDATORY_DISCLAIMER
from app.models import ConstitutionalArticle

LOCATIONS_JSON_PATH = Path(__file__).resolve().parent.parent / "data" / "locations.json"

EMERGENCY_HELPLINES = [
    {"label": "National Emergency", "number": "112"},
    {"label": "NALSA Legal Aid Helpline", "number": "15100"},
    {"label": "Childline (Children in Distress)", "number": "1098"},
    {"label": "Women Helpline", "number": "181"},
    {"label": "National Cyber Crime Helpline", "number": "1930"},
]

DOCUMENT_CATALOG: List[Dict[str, str]] = [
    {
        "id": "fundamental-rights-guide",
        "title": "Part III Fundamental Rights Summary Guide (Articles 12–35)",
        "category": "Awareness Guide",
        "filename": "RightsFinder_Part_III_Fundamental_Rights_Guide.txt",
        "description": "Complete printable reference of all seeded Part III Articles with Constitutional text summaries and plain-language explanations.",
        "format": "TXT",
    },
    {
        "id": "arrest-safeguards-checklist",
        "title": "Article 22 — Arrest & Detention Safeguards Checklist",
        "category": "Quick Checklist",
        "filename": "RightsFinder_Article_22_Arrest_Checklist.txt",
        "description": "Plain-language checklist strictly derived from Articles 21 and 22 (grounds of arrest, lawyer of choice, 24-hour magistrate production).",
        "format": "TXT",
    },
    {
        "id": "legal-aid-request-template",
        "title": "Legal Services Authority Inquiry Draft Template",
        "category": "Blank Template",
        "filename": "RightsFinder_Legal_Aid_Inquiry_Template.txt",
        "description": "Structured blank draft template for organizing facts before contacting a State or District Legal Services Authority.",
        "format": "TXT",
    },
    {
        "id": "education-right-note",
        "title": "Article 21A — Right to Education Awareness Note",
        "category": "Awareness Guide",
        "filename": "RightsFinder_Article_21A_Education_Note.txt",
        "description": "Concise awareness handout covering Article 21A (free and compulsory education for ages 6–14) and Article 29(2) non-discrimination in admission.",
        "format": "TXT",
    },
]


def load_locations() -> list[dict]:
    """Load State/UT Legal Services Authority directory from JSON."""
    with open(LOCATIONS_JSON_PATH, "r", encoding="utf-8") as fh:
        return json.load(fh)


def find_location(state_query: Optional[str]) -> Optional[dict]:
    """Find a matching State/UT location record by id or partial state name."""
    if not state_query or not state_query.strip():
        return None
    needle = state_query.strip().lower()
    locations = load_locations()
    for loc in locations:
        if loc["id"].lower() == needle or loc["state"].lower() == needle:
            return loc
    for loc in locations:
        if needle in loc["state"].lower():
            return loc
    return None


def _doc_header(title: str) -> str:
    now_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    return (
        "========================================================================\n"
        f"RIGHTSFINDER — {title.upper()}\n"
        f"Generated: {now_str}\n"
        "------------------------------------------------------------------------\n"
        f"MANDATORY NOTICE: {MANDATORY_DISCLAIMER}\n"
        "========================================================================\n\n"
    )


def generate_document_content(doc_id: str, db: Session) -> Optional[tuple[str, str]]:
    """Return `(filename, text_content)` for a catalog document ID, or None."""
    meta = next((d for d in DOCUMENT_CATALOG if d["id"] == doc_id), None)
    if not meta:
        return None

    lines: List[str] = [_doc_header(meta["title"])]

    if doc_id == "fundamental-rights-guide":
        articles = (
            db.query(ConstitutionalArticle)
            .order_by(ConstitutionalArticle.sort_order.asc())
            .all()
        )
        for art in articles:
            status = " [OMITTED]" if art.is_omitted else ""
            lines.append(f"ARTICLE {art.article_number}{status} — {art.title}")
            lines.append(f"Category: {art.category}")
            lines.append(f"Constitution Text: \"{art.constitution_text}\"")
            lines.append(f"Plain Explanation: {art.plain_explanation}")
            lines.append("-" * 72 + "\n")

    elif doc_id == "arrest-safeguards-checklist":
        lines.extend([
            "GROUNDED STRICTLY IN ARTICLES 21 & 22 OF THE CONSTITUTION OF INDIA",
            "",
            "[ ] 1. Right to know the reason (Article 22(1)):",
            "       No arrested person shall be detained in custody without being",
            "       informed, as soon as may be, of the grounds for such arrest.",
            "",
            "[ ] 2. Right to consult a lawyer (Article 22(1)):",
            "       The arrested person shall not be denied the right to consult,",
            "       and to be defended by, a legal practitioner of their choice.",
            "",
            "[ ] 3. 24-hour magistrate rule (Article 22(2)):",
            "       Every person arrested and detained in custody must be produced",
            "       before the nearest magistrate within 24 hours of arrest,",
            "       excluding the time necessary for the journey.",
            "",
            "[ ] 4. Life and personal liberty (Article 21):",
            "       No person shall be deprived of life or personal liberty except",
            "       according to procedure established by law.",
            "",
            "Notes to Record (Personal Reference Only):",
            "- Date & time of arrest: ___________________________________",
            "- Location / Police station: _______________________________",
            "- Grounds stated (if any): _________________________________",
            "- Time presented before magistrate: ________________________",
            "",
            "Note: Clauses (3)–(7) of Article 22 explain specific exceptions",
            "such as preventive detention laws and enemy aliens.",
            "",
        ])

    elif doc_id == "legal-aid-request-template":
        lines.extend([
            "BLANK AWARENESS DRAFT TEMPLATE",
            "(Fill in factual details before contacting your local Legal Services Authority)",
            "",
            "To,",
            "The Member Secretary / Officer-in-Charge,",
            "[Name of State / District Legal Services Authority]",
            "[City / District, State]",
            "",
            "Date: ____________________",
            "",
            "Subject: Request for Legal Awareness / Legal Aid Guidance",
            "",
            "Respected Sir / Madam,",
            "",
            "1. Full Name: ______________________________________________",
            "2. Address & District / State: _____________________________",
            "3. Contact Number / Email: _________________________________",
            "",
            "4. Brief Factual Summary of Situation (Who, What, When, Where):",
            "   _________________________________________________________",
            "   _________________________________________________________",
            "   _________________________________________________________",
            "",
            "5. Relevant Constitutional Article(s) for Reference (if any):",
            "   (e.g., Article 14, 15, 19, 21, 21A, 22, 23, 24, 25, 32)",
            "   _________________________________________________________",
            "",
            "6. Copies of Relevant Documents Attached (for review):",
            "   [ ] Identity proof    [ ] Written notice/order    [ ] Other: ________",
            "",
            "I request guidance regarding my available legal options from your office.",
            "",
            "Signature: _______________________",
            "Name: ____________________________",
            "",
            "National Legal Aid Helpline (NALSA): 15100",
            "",
        ])

    elif doc_id == "education-right-note":
        lines.extend([
            "CONSTITUTIONAL PROVISIONS RELATED TO EDUCATION & ADMISSION",
            "",
            "ARTICLE 21A — Right to education",
            "\"The State shall provide free and compulsory education to all children",
            "of the age of six to fourteen years in such manner as the State may,",
            "by law, determine.\"",
            "",
            "Plain-Language Summary:",
            "- Applies to all children aged 6 to 14 years.",
            "- Free and compulsory education is a Fundamental Right under Part III.",
            "",
            "ARTICLE 29(2) — Protection of interests of minorities (Admissions)",
            "\"No citizen shall be denied admission into any educational institution",
            "maintained by the State or receiving aid out of State funds on grounds",
            "only of religion, race, caste, language or any of them.\"",
            "",
            "Facts to Keep Organized (Awareness Reference):",
            "- Child's age: ___________________",
            "- Name of school/institution: _______________________________",
            "- Date admission was requested: _____________________________",
            "- Reason given in writing (if any): _________________________",
            "",
        ])

    lines.append(f"\nReminder: {MANDATORY_DISCLAIMER}\n")
    return meta["filename"], "\n".join(lines)


def generate_analysis_report_text(
    situation: str,
    summary: str,
    matched_articles: list[dict],
    location: Optional[dict] = None,
) -> str:
    """Build a downloadable report for a specific Situation Analyzer result."""
    lines: List[str] = [_doc_header("Situation Analysis Awareness Report")]
    lines.append("CITIZEN SITUATION DESCRIBED:")
    lines.append(situation)
    lines.append("")
    if location:
        lines.append(f"SELECTED LOCATION: {location['state']}")
        lines.append(f"Local Legal Services Authority: {location['authority_name']}")
        lines.append(f"Helpline: {location['helpline']} | High Court: {location['high_court']}")
        lines.append(f"Official Portal: {location['official_portal']}")
        lines.append("")
    lines.append("SUMMARY:")
    lines.append(summary)
    lines.append("")
    lines.append("MATCHED CONSTITUTIONAL ARTICLES:")
    lines.append("-" * 72)
    for art in matched_articles:
        lines.append(f"ARTICLE {art.get('article_number')} — {art.get('title')}")
        lines.append(f"Category: {art.get('category')}")
        lines.append(f"Constitution Text: \"{art.get('constitution_text')}\"")
        lines.append(f"Plain Explanation: {art.get('how_it_applies') or art.get('plain_explanation')}")
        lines.append("-" * 72)
    lines.append("")
    lines.append(f"MANDATORY NOTICE: {MANDATORY_DISCLAIMER}")
    return "\n".join(lines)


def render_text_as_pdf(title: str, body_text: str) -> bytes:
    """Render any RightsFinder awareness document or report as a branded A4 PDF."""
    from xml.sax.saxutils import escape

    from reportlab.lib import colors
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
    from reportlab.lib.units import mm
    from reportlab.platypus import (
        HRFlowable,
        Paragraph,
        SimpleDocTemplate,
        Spacer,
        Table,
        TableStyle,
    )

    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        leftMargin=18 * mm,
        rightMargin=18 * mm,
        topMargin=18 * mm,
        bottomMargin=18 * mm,
        title=f"RightsFinder — {title}",
        author="RightsFinder",
    )

    navy = colors.HexColor("#001432")
    gold = colors.HexColor("#D97707")
    amber_bg = colors.HexColor("#FFDCC3")
    amber_fg = colors.HexColor("#2F1500")
    slate = colors.HexColor("#0D1C2E")

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "RFTitle",
        parent=styles["Heading1"],
        fontName="Helvetica-Bold",
        fontSize=16,
        leading=20,
        textColor=colors.white,
    )
    sub_style = ParagraphStyle(
        "RFSub",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9,
        leading=12,
        textColor=colors.HexColor("#D7E3FF"),
    )
    disc_style = ParagraphStyle(
        "RFDisc",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=9,
        leading=12,
        textColor=amber_fg,
    )
    heading_style = ParagraphStyle(
        "RFHeading",
        parent=styles["Heading2"],
        fontName="Helvetica-Bold",
        fontSize=11,
        leading=14,
        textColor=navy,
        spaceBefore=8,
        spaceAfter=2,
    )
    body_style = ParagraphStyle(
        "RFBody",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9.5,
        leading=13.5,
        textColor=slate,
        spaceAfter=2,
    )

    story = []

    # Navy Header Banner
    banner = Table(
        [
            [Paragraph("RIGHTSFINDER — KNOW YOUR RIGHTS", sub_style)],
            [Paragraph(escape(title), title_style)],
        ],
        colWidths=[doc.width],
    )
    banner.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), navy),
            ("LEFTPADDING", (0, 0), (-1, -1), 12),
            ("RIGHTPADDING", (0, 0), (-1, -1), 12),
            ("TOPPADDING", (0, 0), (-1, 0), 10),
            ("BOTTOMPADDING", (0, -1), (-1, -1), 12),
            ("LINEBELOW", (0, -1), (-1, -1), 3, gold),
        ])
    )
    story.append(banner)
    story.append(Spacer(1, 8))

    # Mandatory Disclaimer Box
    disc_box = Table(
        [[Paragraph(f"MANDATORY NOTICE: {escape(MANDATORY_DISCLAIMER)}", disc_style)]],
        colWidths=[doc.width],
    )
    disc_box.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), amber_bg),
            ("BOX", (0, 0), (-1, -1), 0.75, gold),
            ("LEFTPADDING", (0, 0), (-1, -1), 10),
            ("RIGHTPADDING", (0, 0), (-1, -1), 10),
            ("TOPPADDING", (0, 0), (-1, -1), 7),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
        ])
    )
    story.append(disc_box)
    story.append(Spacer(1, 10))

    # Body lines (skip duplicate ASCII header banners)
    for raw_line in body_text.splitlines():
        line = raw_line.rstrip()
        if not line:
            story.append(Spacer(1, 4))
            continue
        if set(line.strip()) <= {"=", "-"} and len(line.strip()) >= 10:
            story.append(HRFlowable(width="100%", thickness=0.5, color=colors.HexColor("#C4C6CF")))
            story.append(Spacer(1, 3))
            continue
        if line.startswith(("RIGHTSFINDER —", "MANDATORY NOTICE:")):
            continue
        if line.startswith(("ARTICLE ", "SUMMARY:", "CITIZEN SITUATION", "MATCHED CONSTITUTIONAL")):
            story.append(Paragraph(escape(line), heading_style))
        else:
            story.append(Paragraph(escape(line), body_style))

    def _footer(canvas, _doc):
        canvas.saveState()
        canvas.setFont("Helvetica", 8)
        canvas.setFillColor(colors.HexColor("#64748B"))
        canvas.drawString(18 * mm, 10 * mm, MANDATORY_DISCLAIMER)
        canvas.drawRightString(A4[0] - 18 * mm, 10 * mm, f"Page {canvas.getPageNumber()}")
        canvas.restoreState()

    doc.build(story, onFirstPage=_footer, onLaterPages=_footer)
    return buffer.getvalue()
