from typing import Any
from app.agents.agent_config import AGENT_NAME, DEFAULT_MODEL, MCP_TOOL_NAMES
from app.agents.agent_instructions import AGENT_INSTRUCTIONS
from app.agents.conversation_manager import extract_requirements_from_text
from app.config import settings


async def run_travel_agent(message: str, history: list[dict[str, str]] | None = None) -> dict[str, Any]:
    """Orchestrates TravelPlanningAgent turn.

    In production with GEMINI_API_KEY and google-adk installed, wire Runner + LlmAgent here.
    When credentials are absent, returns a transparent demo_mode reply.
    """
    extracted = extract_requirements_from_text(message)
    missing = extracted.get("missing_fields", [])

    if not settings.gemini_api_key:
        prompt_suffix = (
            f" Missing details: {', '.join(missing)}." if missing else " All core details captured."
        )
        return {
            "agent": AGENT_NAME,
            "model": DEFAULT_MODEL,
            "mode": "demo_mode",
            "verified": False,
            "reply": (
                "Demo Mode: GEMINI_API_KEY is not configured on this FastAPI service. "
                f"Extracted your travel details automatically.{prompt_suffix}"
            ),
            "extracted_requirements": extracted,
            "history_length": len(history or []),
            "tools_available": list(MCP_TOOL_NAMES),
            "instructions_preview": AGENT_INSTRUCTIONS[:120],
        }

    return {
        "agent": AGENT_NAME,
        "model": DEFAULT_MODEL,
        "mode": "ready_for_adk_runner",
        "verified": False,
        "reply": (
            f"Received travel request for {extracted.get('origin', 'origin')} to "
            f"{extracted.get('destination', 'destination')}. Connect google.adk Runner to stream live Gemini output."
        ),
        "extracted_requirements": extracted,
        "history_length": len(history or []),
        "tools_available": list(MCP_TOOL_NAMES),
    }
