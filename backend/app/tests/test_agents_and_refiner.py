import pytest
from app.agents.agent_runner import run_travel_agent
from app.agents.conversation_manager import extract_requirements_from_text
from app.agents.itinerary_generator import generate_itinerary
from app.agents.itinerary_refiner import refine_itinerary_draft
from app.schemas import GenerateItineraryRequest


def test_requirement_extraction_nellore_to_bengaluru():
    msg = "I want to travel from Nellore to Bengaluru for 3 days. My budget is ₹10,000. I like historical places and nature."
    extracted = extract_requirements_from_text(msg)
    assert extracted["origin"] == "Nellore"
    assert extracted["destination"] == "Bengaluru"
    assert extracted["duration_days"] == 3
    assert extracted["budget"] == 10000.0
    assert extracted["currency"] == "INR"
    assert "Historical" in extracted["interests"]
    assert "Nature" in extracted["interests"]
    assert extracted["missing_fields"] == []


def test_refiner_does_not_overwrite_saved_trip():
    original = {
        "id": "trip-1",
        "origin": "Nellore",
        "destination": "Bengaluru",
        "duration_days": 3,
        "budget": 12000,
        "currency": "INR",
    }
    result = refine_itinerary_draft(original, "Reduce the budget to ₹8,000 and make it 4 days")
    assert result["overwrote_saved_trip"] is False
    assert result["draft"]["budget"] == 8000.0
    assert result["draft"]["duration_days"] == 4
    assert result["draft"]["requires_confirmation"] is True
    assert original["budget"] == 12000


@pytest.mark.asyncio
async def test_generate_itinerary_transparent_demo_mode(monkeypatch):
    async def fake_search_places(_query: str, region_code: str = "IN"):
        return {"status": "demo_mode", "verified": False}

    monkeypatch.setattr("app.agents.itinerary_generator.tool_search_places", fake_search_places)
    req = GenerateItineraryRequest(
        origin="Nellore",
        destination="Bengaluru",
        duration_days=3,
        budget=12000,
        currency="INR",
        interests=["Historical", "Nature"],
    )
    out = await generate_itinerary(req)
    assert out["mode"] == "demo_mode"
    assert out["verification_source"] == "demo_sample"
    assert len(out["days"]) == 3
    assert out["budget_breakdown"]["total_estimated"] == 12000.0


@pytest.mark.asyncio
async def test_agent_runner_demo_mode_without_key(monkeypatch):
    monkeypatch.setattr("app.agents.agent_runner.settings.gemini_api_key", "")
    res = await run_travel_agent("Plan a trip from Nellore to Bengaluru for 2 days budget 8000")
    assert res["mode"] == "demo_mode"
    assert res["verified"] is False
    assert res["extracted_requirements"]["destination"] == "Bengaluru"
