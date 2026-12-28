"""Constitutional Rights Quiz generator grounded strictly in Part III (Articles 12–35)."""

import random
from typing import Dict, List

from app.config import MANDATORY_DISCLAIMER

QUIZ_BANK: List[Dict] = [
    {
        "id": "q1",
        "question": "Police arrest a citizen without telling them the reason for arrest. Which Article protects their right to know the grounds of arrest?",
        "options": ["Article 14", "Article 19", "Article 22", "Article 25"],
        "correct_answer": "Article 22",
        "article_number": "22",
        "explanation": "Article 22(1) requires that an arrested person be informed of the grounds of arrest as soon as may be and be allowed to consult a legal practitioner of their choice.",
    },
    {
        "id": "q2",
        "question": "A government-aided school refuses admission to a 10-year-old child. Which Fundamental Right guarantees free and compulsory education for children aged 6 to 14?",
        "options": ["Article 21A", "Article 17", "Article 24", "Article 27"],
        "correct_answer": "Article 21A",
        "article_number": "21A",
        "explanation": "Article 21A states that the State shall provide free and compulsory education to all children of the age of six to fourteen years.",
    },
    {
        "id": "q3",
        "question": "Which Article strictly prohibits employing children below the age of 14 in factories, mines, or other hazardous jobs?",
        "options": ["Article 18", "Article 20", "Article 24", "Article 30"],
        "correct_answer": "Article 24",
        "article_number": "24",
        "explanation": "Article 24 prohibits the employment of any child below 14 years of age in any factory, mine, or other hazardous employment.",
    },
    {
        "id": "q4",
        "question": "Citizens want to gather peacefully without weapons to express their views. Which Article protects this right?",
        "options": ["Article 15", "Article 19", "Article 23", "Article 28"],
        "correct_answer": "Article 19",
        "article_number": "19",
        "explanation": "Article 19(1)(a) protects freedom of speech and expression, and Article 19(1)(b) protects the right to assemble peaceably and without arms, subject to reasonable restrictions.",
    },
    {
        "id": "q5",
        "question": "Which Article guarantees that no person shall be prosecuted and punished more than once for the same offence?",
        "options": ["Article 16", "Article 20", "Article 26", "Article 33"],
        "correct_answer": "Article 20",
        "article_number": "20",
        "explanation": "Article 20(2) protects every person from double jeopardy—being prosecuted and punished for the same offence more than once.",
    },
    {
        "id": "q6",
        "question": "Which Article abolishes 'Untouchability' and forbids its practice in any form?",
        "options": ["Article 14", "Article 17", "Article 21", "Article 29"],
        "correct_answer": "Article 17",
        "article_number": "17",
        "explanation": "Article 17 abolishes 'Untouchability' and declares that enforcing any disability arising out of it is a punishable offence in accordance with law.",
    },
    {
        "id": "q7",
        "question": "Which Article protects human trafficking, begar (unpaid compulsory work), and similar forms of forced labour?",
        "options": ["Article 16", "Article 23", "Article 27", "Article 35"],
        "correct_answer": "Article 23",
        "article_number": "23",
        "explanation": "Article 23 prohibits traffic in human beings, begar, and other similar forms of forced labour, making contravention a punishable offence.",
    },
    {
        "id": "q8",
        "question": "If a person's Fundamental Rights are violated, which Article guarantees the right to move the Supreme Court directly for enforcement?",
        "options": ["Article 13", "Article 25", "Article 32", "Article 34"],
        "correct_answer": "Article 32",
        "article_number": "32",
        "explanation": "Article 32 guarantees the right to approach the Supreme Court to enforce Part III Fundamental Rights through writs such as habeas corpus, mandamus, prohibition, quo warranto, and certiorari.",
    },
    {
        "id": "q9",
        "question": "Which Article prohibits the State from discriminating against citizens only on grounds of religion, race, caste, sex, or place of birth?",
        "options": ["Article 15", "Article 18", "Article 22", "Article 29"],
        "correct_answer": "Article 15",
        "article_number": "15",
        "explanation": "Article 15 forbids discrimination by the State solely on religion, race, caste, sex, or place of birth, and ensures equal access to public places.",
    },
    {
        "id": "q10",
        "question": "Which Article states that no person shall be compelled to pay taxes specifically used to promote or maintain a particular religion?",
        "options": ["Article 25", "Article 26", "Article 27", "Article 28"],
        "correct_answer": "Article 27",
        "article_number": "27",
        "explanation": "Article 27 guarantees freedom from paying taxes whose proceeds are specifically appropriated for promoting or maintaining any particular religion or denomination.",
    },
]


def get_quiz_questions(count: int = 6) -> Dict:
    """Return a randomized set of grounded Constitutional Rights quiz questions."""
    capped = max(1, min(count, len(QUIZ_BANK)))
    selected = random.sample(QUIZ_BANK, capped)
    return {
        "disclaimer": MANDATORY_DISCLAIMER,
        "total": len(selected),
        "questions": selected,
    }
