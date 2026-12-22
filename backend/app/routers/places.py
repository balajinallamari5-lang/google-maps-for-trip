from fastapi import APIRouter, Query
from app.mcp.maps_mcp_client import MapsGroundingLiteMCPClient

router = APIRouter(prefix="/api/v1/places", tags=["Places"])
mcp_client = MapsGroundingLiteMCPClient()


@router.get("/search")
async def search_places(q: str = Query(min_length=2), region_code: str = Query(default="IN")):
    return await mcp_client.search_places(text_query=q, region_code=region_code)


@router.get("/nearby")
async def nearby_places(
    location: str = Query(min_length=2),
    category: str = Query(default="attractions"),
    region_code: str = Query(default="IN"),
):
    return await mcp_client.search_places(
        text_query=f"{category} near {location}",
        region_code=region_code,
    )
