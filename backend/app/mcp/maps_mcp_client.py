import httpx
from typing import Any
from app.config import settings


class MapsGroundingLiteMCPClient:
    """Client for the official Google Maps Platform Grounding Lite MCP server.

    Supported tools on https://mapstools.googleapis.com/mcp:
    - search_places
    - compute_routes
    - lookup_weather
    - resolve_names
    - resolve_maps_urls
    """

    def __init__(self, endpoint: str | None = None, api_key: str | None = None) -> None:
        self.endpoint = endpoint or settings.maps_mcp_endpoint
        self.api_key = api_key if api_key is not None else settings.google_maps_api_key

    @property
    def is_configured(self) -> bool:
        return bool(self.api_key)

    async def _call_tool(self, tool_name: str, arguments: dict[str, Any]) -> dict[str, Any]:
        if not self.is_configured:
            return {
                "status": "demo_mode",
                "verified": False,
                "message": "GOOGLE_MAPS_API_KEY is not configured; returning transparent unverified fallback.",
                "tool": tool_name,
            }

        headers = {
            "Content-Type": "application/json",
            "X-Goog-Api-Key": self.api_key,
        }
        body = {
            "jsonrpc": "2.0",
            "id": 1,
            "method": "tools/call",
            "params": {"name": tool_name, "arguments": arguments},
        }
        try:
            async with httpx.AsyncClient(timeout=20.0) as client:
                response = await client.post(self.endpoint, json=body, headers=headers)
                response.raise_for_status()
                return {"status": "ok", "verified": True, "data": response.json()}
        except httpx.HTTPError as exc:
            return {
                "status": "error",
                "verified": False,
                "message": f"Maps MCP request failed: {exc}",
            }

    async def search_places(self, text_query: str, language_code: str = "en", region_code: str = "IN"):
        return await self._call_tool(
            "search_places",
            {"text_query": text_query, "language_code": language_code, "region_code": region_code},
        )

    async def compute_routes(self, origin: str, destination: str, travel_mode: str = "DRIVE"):
        return await self._call_tool(
            "compute_routes",
            {
                "origin": {"address": origin},
                "destination": {"address": destination},
                "travel_mode": travel_mode,
            },
        )

    async def lookup_weather(self, address: str, units_system: str = "METRIC"):
        return await self._call_tool(
            "lookup_weather",
            {"location": {"address": address}, "units_system": units_system},
        )

    async def resolve_names(self, queries: list[str]):
        return await self._call_tool("resolve_names", {"queries": queries[:20]})

    async def resolve_maps_urls(self, urls: list[str]):
        return await self._call_tool("resolve_maps_urls", {"urls": urls[:20]})
