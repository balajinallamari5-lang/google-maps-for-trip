from fastapi import APIRouter, HTTPException
from app.mcp.maps_mcp_client import MapsGroundingLiteMCPClient
from app.schemas import RouteRequest

router = APIRouter(prefix="/api/v1/maps", tags=["Maps & Routes"])
mcp_client = MapsGroundingLiteMCPClient()


@router.post("/route")
async def compute_route(payload: RouteRequest):
    result = await mcp_client.compute_routes(
        payload.origin, payload.destination, payload.travel_mode
    )
    if result.get("status") == "error":
        raise HTTPException(status_code=502, detail=result.get("message"))
    return result


@router.post("/directions")
async def compute_directions(payload: RouteRequest):
    result = await mcp_client.compute_routes(
        payload.origin, payload.destination, payload.travel_mode
    )
    if result.get("status") == "error":
        raise HTTPException(status_code=502, detail=result.get("message"))
    return result
