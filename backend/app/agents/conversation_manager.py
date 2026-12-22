import re
from typing import Any


def extract_requirements_from_text(message: str) -> dict[str, Any]:
    """Lightweight NLP extractor mirroring the prompt's Nellore -> Bengaluru example."""
    extracted: dict[str, Any] = {}
    route_match = re.search(
        r"from\s+([A-Za-z ]+?)\s+to\s+([A-Za-z ]+?)(?:\s+for|\.|,|$)",
        message,
        re.IGNORECASE,
    )
    if route_match:
        extracted["origin"] = route_match.group(1).strip()
        extracted["destination"] = route_match.group(2).strip()

    days_match = re.search(r"(\d+)\s*[- ]?days?", message, re.IGNORECASE)
    if days_match:
        extracted["duration_days"] = int(days_match.group(1))

    budget_match = re.search(r"(?:₹|rs\.?|inr|budget\s*(?:is|of)?\s*₹?)\s*([\d,]+)", message, re.IGNORECASE)
    if budget_match:
        extracted["budget"] = float(budget_match.group(1).replace(",", ""))
        extracted["currency"] = "INR"

    interest_keywords = ["historical", "nature", "adventure", "family", "food", "beach", "temple", "hill"]
    interests = [kw.title() for kw in interest_keywords if kw in message.lower()]
    if interests:
        extracted["interests"] = interests

    missing = [k for k in ("origin", "destination", "duration_days", "budget") if k not in extracted]
    extracted["missing_fields"] = missing
    return extracted
