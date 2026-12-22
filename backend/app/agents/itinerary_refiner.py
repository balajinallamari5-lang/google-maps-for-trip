import re
from typing import Any
from app.agents.budget_calculator import BudgetInput, calculate_budget


def refine_itinerary_draft(existing_trip: dict[str, Any], instruction: str) -> dict[str, Any]:
    """Produces a non-destructive revised draft without overwriting the saved trip."""
    lower = instruction.lower()
    new_budget = float(existing_trip.get("budget", 10000))
    new_days = int(existing_trip.get("duration_days", 3))

    # Detect explicit numeric budget target (e.g., "reduce budget to 8000" or "₹8,000")
    budget_match = re.search(r"(?:budget|rs\.?|inr|₹|\$)\s*(?:to|of)?\s*([\d,]+)", lower)
    if budget_match:
        candidate = float(budget_match.group(1).replace(",", ""))
        if candidate >= 500:
            new_budget = candidate

    days_match = re.search(r"(\d+)\s*[- ]?days?", lower)
    if days_match:
        candidate_days = int(days_match.group(1))
        if 1 <= candidate_days <= 30:
            new_days = candidate_days

    budget = calculate_budget(
        BudgetInput(
            total_budget=new_budget,
            currency=existing_trip.get("currency", "INR"),
            transportation=round(new_budget * 0.25, 2),
            accommodation=round(new_budget * 0.30, 2),
            food=round(new_budget * 0.22, 2),
            activities=round(new_budget * 0.15, 2),
            other=round(new_budget * 0.08, 2),
        )
    )

    return {
        "draft": {
            **existing_trip,
            "budget": new_budget,
            "duration_days": new_days,
            "budget_breakdown": budget.model_dump(),
            "refinement_note": f"Revised draft generated for instruction: {instruction}",
            "requires_confirmation": True,
        },
        "overwrote_saved_trip": False,
    }
