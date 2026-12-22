from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.agents.budget_calculator import BudgetInput, BudgetResult, calculate_budget
from app.agents.travel_agent import build_agent_definition
from app.config import settings
from app.mcp.maps_mcp_client import MapsGroundingLiteMCPClient
from app.routers import ai, auth, favorites, maps, places, trips, users

app = FastAPI(
    title=settings.app_name,
    version="1.0.0",
    description="Separately deployable FastAPI + Google ADK + PostgreSQL + Google Maps Grounding Lite MCP service.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in settings.cors_origins.split(",") if o.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

mcp_client = MapsGroundingLiteMCPClient()

# Mount complete API v1 routers
app.include_router(auth.router)
app.include_router(users.router)
app.include_router(trips.router)
app.include_router(ai.router)
app.include_router(places.router)
app.include_router(maps.router)
app.include_router(favorites.router)


@app.get("/health")
async def health():
    return {
        "ok": True,
        "service": settings.app_name,
        "gemini_configured": bool(settings.gemini_api_key),
        "maps_mcp_configured": mcp_client.is_configured,
        "agent": build_agent_definition()["name"],
    }


@app.post("/api/v1/budget/calculate", response_model=BudgetResult)
async def compute_budget(payload: BudgetInput):
    return calculate_budget(payload)
