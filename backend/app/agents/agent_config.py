from app.config import settings

AGENT_NAME = "TravelPlanningAgent"
DEFAULT_MODEL = settings.gemini_model
SUPPORTED_CURRENCIES = ("INR", "USD", "EUR", "GBP")
DEFAULT_MAX_DAYS = 14
MCP_TOOL_NAMES = (
    "search_places",
    "compute_routes",
    "lookup_weather",
    "resolve_names",
    "resolve_maps_urls",
)
