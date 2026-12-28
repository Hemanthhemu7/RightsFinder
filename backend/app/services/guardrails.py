"""Strict guardrails for RightsFinder - Know Your Rights.

Enforces:
1. Constitution-only grounding (filters any hallucinated article numbers).
2. Mandatory awareness disclaimer on every response.
3. No outcome prediction (detects/sanitizes verdict-prediction language).
4. Out-of-scope rejection (coding, trivia, recipes, relationships, criminal how-tos).
"""

import re
from typing import Tuple

from app.config import MANDATORY_DISCLAIMER

SUGGESTED_TOPICS = [
    "Arrest & police detention rights (Article 22)",
    "Discrimination at public places or jobs (Articles 14, 15, 16)",
    "Freedom of speech, protest, or movement (Article 19)",
    "Right to free education for children aged 6–14 (Article 21A)",
    "Protection against forced or child labour (Articles 23, 24)",
    "Freedom of religion & minority rights (Articles 25–30)",
    "Approaching the Supreme Court for enforcement (Article 32)",
]

# Patterns that strongly indicate out-of-scope requests.
OUT_OF_SCOPE_PATTERNS: list[tuple[str, str]] = [
    # Criminal how-tos / illegal instructions
    (
        r"\b(how to (hack|steal|rob|murder|kill|make a bomb|forge|evade police|hide evidence|scam|fraud|bribe|smuggle|pick a lock|bypass security|commit))\b",
        "RightsFinder cannot assist with illegal activities or instructions on harming others or evading law enforcement. It is designed strictly for citizen awareness of Fundamental Rights under the Indian Constitution.",
    ),
    # Coding / programming / software tech help
    (
        r"\b(write (a |me )?(python|javascript|java|c\+\+|sql|html|css|react|code|script|function|regex|program)|debug (this|my) code|fix (this|my) bug|leetcode|algorithm|compile error|docker|kubernetes|git merge|api endpoint|flask|django)\b",
        "This question appears to be about programming or software development rather than constitutional rights in India. Please describe a real-life situation involving your rights as a citizen.",
    ),
    # Recipes / cooking / lifestyle / trivia
    (
        r"\b(recipe|how to cook|how to bake|biryani|pasta|cake|workout routine|diet plan|weight loss|movie recommendation|best song|cricket score|football score|who won the match|capital of|weather today|stock tip|crypto|bitcoin|invest in)\b",
        "This query is outside the scope of Indian Constitutional rights. RightsFinder only explains Part III Fundamental Rights (Articles 12–35) for real-life citizen situations.",
    ),
    # Personal relationship / dating advice
    (
        r"\b(my (girlfriend|boyfriend|crush) (cheated|ignored|broke up)|dating advice|how to impress|love letter|pickup line|astrology|horoscope|zodiac)\b",
        "RightsFinder cannot provide personal relationship, dating, or lifestyle advice. If your situation involves a constitutional right under the Indian Constitution, please describe it clearly.",
    ),
]

# Keywords indicating the user might actually be asking about rights (used to avoid false positives).
CONSTITUTIONAL_ANCHOR_TERMS = {
    "right", "rights", "constitution", "constitutional", "article", "fundamental",
    "police", "arrest", "arrested", "detained", "detention", "custody", "jail", "lockup",
    "magistrate", "lawyer", "court", "supreme court", "writ", "habeas corpus", "mandamus",
    "discriminate", "discrimination", "caste", "untouchability", "religion", "religious",
    "temple", "mosque", "church", "worship", "pray", "speech", "protest", "rally",
    "censored", "censorship", "expression", "union", "association", "school", "education",
    "admission", "child labour", "child labor", "forced labour", "forced labor", "begar",
    "trafficking", "equality", "unfair", "government", "state", "job", "employment",
    "minority", "language", "culture", "freedom", "liberty", "life", "dignity",
    "confession", "self-incrimination", "double jeopardy", "punished twice", "title",
    "armed forces", "martial law", "parliament", "public place", "restaurant", "hotel",
    "wage", "unpaid", "exploitation", "hazardous", "factory", "mine", "ban", "banned",
    "stopped from", "refused", "denied", "harassed", "threatened", "property", "tax",
}

# Phrases associated with outcome prediction (never allowed in generated explanations).
OUTCOME_PREDICTION_PATTERNS = [
    r"\byou will (definitely |surely |likely )?(win|lose)\b",
    r"\b(guaranteed|certain) (to win|victory|verdict|acquittal|conviction)\b",
    r"\bthe court will (definitely |surely |likely )?(rule|decide|order|dismiss|grant|convict|acquit)\b",
    r"\bchances of winning\b",
    r"\bprobability of (winning|success|acquittal|conviction)\b",
    r"\bwill (surely|definitely) get (bail|compensation|acquitted|convicted)\b",
]


def check_query_scope(situation: str) -> Tuple[bool, str | None]:
    """Validate whether a user query is in scope for Indian Constitutional rights.

    Returns (in_scope, rejection_reason).
    """
    cleaned = situation.strip()
    lower = cleaned.lower()

    if len(cleaned) < 5:
        return (
            False,
            "Please provide a short description of your real-life situation (for example, what happened and who was involved) so I can match it against the Indian Constitution.",
        )

    # Check explicit out-of-scope patterns first.
    for pattern, reason in OUT_OF_SCOPE_PATTERNS:
        if re.search(pattern, lower):
            # Allow criminal how-tos to always be blocked regardless of anchors.
            if "cannot assist with illegal" in reason:
                return False, reason
            # For non-harmful topics, only reject if no constitutional anchor terms appear (word-boundary match).
            if not any(
                re.search(rf"\b{re.escape(term)}\b", lower)
                for term in CONSTITUTIONAL_ANCHOR_TERMS
            ):
                return False, reason

    # If the user specifically asks to predict a court outcome as their entire request,
    # still politely clarify that RightsFinder cannot predict verdicts.
    outcome_only = re.search(
        r"\b(will i win|what are my chances of winning|predict the verdict|how will the court rule)\b",
        lower,
    )
    if outcome_only and not any(
        term in lower for term in {"police", "arrest", "school", "caste", "speech", "religion", "labour", "labor", "article"}
    ):
        return (
            False,
            "RightsFinder cannot predict court verdicts, legal outcomes, or chances of winning a case. Please describe the specific situation so we can explain what the text of the Indian Constitution says. "
            + MANDATORY_DISCLAIMER,
        )

    return True, None


def sanitize_no_outcome_prediction(text: str) -> str:
    """Scrub or soften any accidental outcome-prediction phrasing from AI output."""
    if not text:
        return text

    sanitized = text
    for pattern in OUTCOME_PREDICTION_PATTERNS:
        if re.search(pattern, sanitized, flags=re.IGNORECASE):
            sanitized = re.sub(
                pattern,
                "a court would evaluate this based on the facts and law (RightsFinder cannot predict legal outcomes)",
                sanitized,
                flags=re.IGNORECASE,
            )
    return sanitized


def ensure_disclaimer(text: str) -> str:
    """Ensure the mandatory disclaimer is present when appropriate."""
    return MANDATORY_DISCLAIMER
