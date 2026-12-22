import pytest
from app.mcp.maps_mcp_client import MapsGroundingLiteMCPClient
from app.security import create_access_token, decode_access_token, hash_password, verify_password


def test_jwt_roundtrip_and_expiry_claim():
    token = create_access_token("123e4567-e89b-12d3-a456-426614174000", "student@example.com")
    decoded = decode_access_token(token)
    assert decoded["sub"] == "123e4567-e89b-12d3-a456-426614174000"
    assert decoded["email"] == "student@example.com"
    assert "exp" in decoded


def test_password_hash_rejects_wrong_password():
    hashed = hash_password("StrongPass#2026")
    assert verify_password("StrongPass#2026", hashed) is True
    assert verify_password("wrong", hashed) is False


@pytest.mark.asyncio
async def test_mcp_error_handling_on_network_failure(monkeypatch):
    import httpx

    async def fail_post(*args, **kwargs):
        raise httpx.ConnectError("MCP endpoint unreachable")

    client = MapsGroundingLiteMCPClient(api_key="test-key")
    monkeypatch.setattr(httpx.AsyncClient, "post", fail_post)
    result = await client.compute_routes("Nellore", "Bengaluru", "DRIVE")
    assert result["status"] == "error"
    assert result["verified"] is False
