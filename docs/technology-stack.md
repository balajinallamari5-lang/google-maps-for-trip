# Final Technology Stack & Framework Evaluation (M1.2)

## AI Agent Framework Evaluation (M1.2.1)

**Selected Framework:** **Google Agent Development Kit (ADK)** paired with **Google Gemini**.

| Criterion | Google ADK + Gemini | Why Suitable for Google Maps AI |
|---|---|---|
| Natural-language understanding | High | Accurately extracts origin, destination, budget, dates, and interests from informal requests. |
| Structured tool calling | Native | Connects cleanly to MCP tools (`search_places`, `compute_routes`, `lookup_weather`) and deterministic Python calculators. |
| Multi-turn context | Native | Supports session history and follow-up refinement turns without repeating answered questions. |
| Safety & grounding | Strong | Explicit system instructions enforce `verified_maps` vs `ai_suggestion` vs `demo_sample` labeling. |

## Final Application Stack (M1.2.3)

| Layer | Technology | Role |
|---|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS v4, Lucide React, Recharts | Responsive UI, split-view planner, onboarding modal, dashboard charts, 15 routes including 404 |
| Interactive Maps | `@vis.gl/react-google-maps` (`AdvancedMarker`, `Place.searchByText`, `Route.computeRoutes`) | Live maps, markers, and route polylines with quota failure handling |
| Live Runtime Server | Node.js Express (`server.ts`) + Zod + `@google/genai` | Secure API proxy, Firebase ID token verification, Cloud SQL persistence, Gemini Interactions API |
| Companion Python Backend | Python 3.11+, FastAPI, Uvicorn, Pydantic v2, SQLAlchemy 2.x, Alembic, Argon2, PyJWT | Separately deployable Cloud Run service in `/backend` with full v1 routers & ADK agent modules |
| Database | PostgreSQL (Cloud SQL `asia-south1`) | 9 normalized UUID-keyed tables with foreign keys, indexes, and timezone-aware timestamps |
| Auth | Firebase Authentication (Google Sign-In) | Single authoritative auth system for the live web app |
| MCP Integration | Google Maps Grounding Lite MCP (`https://mapstools.googleapis.com/mcp`) | JSON-RPC 2.0 tool client in `backend/app/mcp/maps_mcp_client.py` |
| Testing | `node:test` + `tsx` (live unit tests), `pytest` (companion backend suite) | Deterministic budget math, auth/security, NLP extraction, refinement safety, MCP errors |
