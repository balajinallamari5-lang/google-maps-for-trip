import pytest
from app.agents.budget_calculator import BudgetInput, calculate_budget
from app.mcp.maps_mcp_client import MapsGroundingLiteMCPClient
from app.security import hash_password, verify_password


def test_budget_calculator_exact_arithmetic():
    result = calculate_budget(
        BudgetInput(
            total_budget=12000,
            currency="INR",
            transportation=3000,
            accommodation=4000,
            food=2500,
            activities=1500,
            other=1000,
        )
    )
    assert result.total_estimated == 12000.0
    assert result.remaining_budget == 0.0


def test_budget_calculator_over_budget():
    result = calculate_budget(
        BudgetInput(
            total_budget=8000,
            currency="INR",
            transportation=3000,
            accommodation=4000,
            food=2000,
        )
    )
    assert result.total_estimated == 9000.0
    assert result.remaining_budget == -1000.0


def test_argon2_password_hashing():
    hashed = hash_password("SecureTravelPass!2027")
    assert hashed != "SecureTravelPass!2027"
    assert verify_password("SecureTravelPass!2027", hashed) is True
    assert verify_password("WrongPassword", hashed) is False


@pytest.mark.asyncio
async def test_mcp_client_transparent_demo_mode_without_key():
    client = MapsGroundingLiteMCPClient(api_key="")
    res = await client.search_places("Bengaluru parks")
    assert res["status"] == "demo_mode"
    assert res["verified"] is False
