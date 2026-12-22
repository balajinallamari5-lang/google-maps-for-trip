from pydantic import BaseModel, Field


AGENT_INSTRUCTIONS = """
You are TravelPlanningAgent for Google Maps AI.
Your responsibilities:
1. Understand natural-language travel requests and extract origin, destination, duration, budget, currency, travelers, and interests.
2. Ask concise follow-up questions if essential details are missing.
3. Call Google Maps Grounding Lite MCP tools (search_places, compute_routes, lookup_weather) when configured to ground places and routes.
4. Clearly distinguish verified geographical results from AI suggestions or demo data.
5. Never claim a place or route is verified without an active tool response confirming it.
6. Rely on the deterministic Python budget_calculator for all cost totals and remaining balances.
""".strip()


class TravelRequirements(BaseModel):
    origin: str | None = None
    destination: str | None = None
    duration_days: int = Field(default=3, ge=1, le=30)
    budget: float = Field(default=10000, ge=0)
    currency: str = "INR"
    travelers_count: int = Field(default=2, ge=1, le=20)
    interests: list[str] = Field(default_factory=list)
    missing_fields: list[str] = Field(default_factory=list)


def build_agent_definition() -> dict:
    """Returns declarative Google ADK agent metadata ready for google.adk Runner integration."""
    return {
        "name": "TravelPlanningAgent",
        "model": "gemini-2.5-flash",
        "instruction": AGENT_INSTRUCTIONS,
        "tools": [
            "search_places",
            "compute_routes",
            "lookup_weather",
            "resolve_names",
            "resolve_maps_urls",
            "calculate_budget",
        ],
    }
