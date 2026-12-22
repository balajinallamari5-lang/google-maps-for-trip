# System Architecture

```mermaid
flowchart LR
    U[Traveler Browser] -->|React + @vis.gl/react-google-maps| FE[Frontend SPA]
    FE -->|Bearer Firebase ID Token| API[Node.js Express Server /api/v1/*]
    API -->|Admin SDK verifyIdToken| AUTH[Firebase Authentication]
    API -->|Drizzle ORM pg.Pool| DB[(Cloud SQL PostgreSQL)]
    API -->|ai.interactions.create| GEM[Google Gemini API]
    GEM -->|google_maps grounding| MAPS[Google Maps Platform]
    FE -->|Maps JS / Places New / Routes API| MAPS

    subgraph Optional Cloud Run Companion
      PY[FastAPI + Google ADK] -->|SQLAlchemy 2.x| DB
      PY -->|MCP tools/call| MCP[Maps Grounding Lite MCP]
    end
```

## Key Objectives Covered

1. **Intelligent Travel Architecture:** Clean separation between client UI, authenticated server API, relational persistence, AI orchestration, and separately deployable Python ADK + MCP service.
2. **AI & Maps Integration:** Structured JSON itinerary generation, conversational refinement drafts (requiring explicit confirmation before overwriting), Google Maps grounding citations, and live `Place.searchByText` / `Route.computeRoutes()`.
3. **Backend Data Management:** 9 normalized UUID-keyed PostgreSQL tables with strict ownership filtering on every query.
4. **Interactive Experience:** Responsive workspace covering Landing, Auth, Dashboard with Recharts, Plan Trip, AI Assistant, Explore, Map, My Trips, Trip Details, Saved Plans, Favorites, Profile, Settings, and Project Guide.
5. **Reliability & Transparency:** Every place and trip explicitly displays whether it is **Verified via Google Maps**, an **AI suggestion**, or **Sample data**.
