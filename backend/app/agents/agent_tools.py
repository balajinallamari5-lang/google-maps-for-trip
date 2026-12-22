from typing import Any
from app.agents.budget_calculator import BudgetInput, calculate_budget
from app.mcp.maps_mcp_client import MapsGroundingLiteMCPClient

mcp_client = MapsGroundingLiteMCPClient()


async def tool_search_places(text_query: str, region_code: str = "IN") -> dict[str, Any]:
    return await mcp_client.search_places(text_query=text_query, region_code=region_code)


async def tool_compute_routes(origin: str, destination: str, travel_mode: str = "DRIVE") -> dict[str, Any]:
    return await mcp_client.compute_routes(origin=origin, destination=destination, travel_mode=travel_mode)


async def tool_lookup_weather(address: str) -> dict[str, Any]:
    return await mcp_client.lookup_weather(address=address)


async def tool_resolve_names(queries: list[str]) -> dict[str, Any]:
    return await mcp_client.resolve_names(queries)


async def tool_resolve_maps_urls(urls: list[str]) -> dict[str, Any]:
    return await mcp_client.resolve_maps_urls(urls)


def tool_calculate_budget(
    total_budget: float,
    currency: str = "INR",
    transportation: float = 0.0,
    accommodation: float = 0.0,
    food: float = 0.0,
    activities: float = 0.0,
    other: float = 0.0,
) -> dict[str, Any]:
    result = calculate_budget(
        BudgetInput(
            total_budget=total_budget,
            currency=currency,
            transportation=transportation,
            accommodation=accommodation,
            food=food,
            activities=activities,
            other=other,
        )
    )
    return result.model_dump()
