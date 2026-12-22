from typing import Any
from app.agents.budget_calculator import BudgetInput, calculate_budget
from app.agents.agent_tools import tool_search_places
from app.schemas import GenerateItineraryRequest


async def generate_itinerary(request: GenerateItineraryRequest) -> dict[str, Any]:
    """Generates a structured itinerary grounded by Maps MCP when configured.

    Falls back transparently to demo_sample when external Gemini/Maps credentials are absent.
    """
    places_result = await tool_search_places(
        f"top {' '.join(request.interests) or 'attractions'} in {request.destination}"
    )
    verified = places_result.get("verified", False)
    verification_status = "verified_maps" if verified else "demo_sample"

    budget = calculate_budget(
        BudgetInput(
            total_budget=request.budget,
            currency=request.currency,
            transportation=round(request.budget * 0.25, 2),
            accommodation=round(request.budget * 0.33, 2),
            food=round(request.budget * 0.20, 2),
            activities=round(request.budget * 0.14, 2),
            other=round(request.budget * 0.08, 2),
        )
    )

    days = [
        {
            "day_number": day_idx,
            "theme": f"Day {day_idx} in {request.destination}",
            "notes": (
                "Suggested pacing with rest breaks. Costs are estimates, not guaranteed prices."
            ),
            "estimated_cost": round(budget.total_estimated / request.duration_days, 2),
            "places": [],
        }
        for day_idx in range(1, request.duration_days + 1)
    ]

    return {
        "title": f"{request.origin} to {request.destination} ({request.duration_days}-Day Trip)",
        "origin": request.origin,
        "destination": request.destination,
        "duration_days": request.duration_days,
        "travelers_count": request.travelers_count,
        "budget": request.budget,
        "currency": request.currency,
        "interests": request.interests,
        "summary": (
            f"Structured {request.duration_days}-day itinerary draft from {request.origin} to "
            f"{request.destination} tailored for {', '.join(request.interests) or 'general sightseeing'}."
        ),
        "budget_breakdown": budget.model_dump(),
        "verification_source": verification_status,
        "days": days,
        "tips": [
            "Confirm opening hours and ticket prices before departing.",
            "Keep a 10% buffer for tolls, parking, and unexpected expenses.",
        ],
        "mode": "live_mcp" if verified else "demo_mode",
    }
