# API Documentation

This project exposes REST APIs on **two clearly separated runtimes**:
- **Live Web App Server (`server.ts`, Express on port 3000):** Authenticated via Firebase ID tokens (`Authorization: Bearer <idToken>`).
- **Companion Python Backend (`backend/app/main.py`, FastAPI):** Authenticated via JWT Bearer tokens issued by `/api/v1/auth/login` or `/api/v1/auth/register`.

## Live Express Endpoints (`server.ts`)

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/v1/health` | Public | Service status (`geminiReady`, `mapsReady`) |
| `GET` | `/api/v1/auth/me` | Firebase | Current user profile & preferences |
| `GET / PUT` | `/api/v1/users/profile` | Firebase | Read / update traveler profile |
| `GET / PUT` | `/api/v1/users/preferences` | Firebase | Read / update default currency, budget, interests, pace |
| `GET / POST` | `/api/v1/trips` | Firebase | List user trips / create new trip with nested days & places |
| `GET / PUT / DELETE` | `/api/v1/trips/:tripId` | Firebase | Ownership-scoped trip read, update, delete |
| `POST` | `/api/v1/ai/generate-itinerary` | Firebase | Generate structured Gemini itinerary (optionally save to PostgreSQL) |
| `POST` | `/api/v1/ai/refine-itinerary` | Firebase | Return non-destructive revised draft (no overwrite) |
| `POST` | `/api/v1/ai/chat` | Firebase | Persistent conversational AI turn with requirement extraction |
| `GET` | `/api/v1/ai/conversations` | Firebase | List user conversations |
| `GET` | `/api/v1/ai/conversations/:conversationId` | Firebase | Fetch conversation with ordered messages |
| `POST` | `/api/v1/budget/calculate` | Public | Deterministic arithmetic budget breakdown |
| `GET / POST` | `/api/v1/favorites` | Firebase | List / save favorite places |
| `DELETE` | `/api/v1/favorites/:favoriteId` | Firebase | Remove favorite place |
| `GET / POST` | `/api/v1/saved-plans` | Firebase | List / save immutable itinerary snapshots |
| `DELETE` | `/api/v1/saved-plans/:planId` | Firebase | Delete saved snapshot |
| `GET` | `/api/v1/dashboard` | Firebase | Combined dashboard payload (trips, favorites, chats, snapshots) |

Unknown `/api/*` paths return HTTP `404` JSON.

## Companion FastAPI Endpoints (`backend/app/main.py`)

| Group | Endpoints |
|---|---|
| Health & Budget | `GET /health`, `POST /api/v1/budget/calculate` |
| Auth | `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `GET /api/v1/auth/me` |
| Users | `GET / PUT /api/v1/users/profile`, `GET / PUT /api/v1/users/preferences` |
| Trips | `POST / GET /api/v1/trips`, `GET / PUT / DELETE /api/v1/trips/{trip_id}` |
| AI | `GET /api/v1/ai/agent-info`, `POST /api/v1/ai/chat`, `POST /api/v1/ai/generate-itinerary`, `POST /api/v1/ai/refine-itinerary`, `GET /api/v1/ai/conversations`, `GET /api/v1/ai/conversations/{conversation_id}` |
| Places | `GET /api/v1/places/search`, `GET /api/v1/places/nearby` |
| Maps | `POST /api/v1/maps/route`, `POST /api/v1/maps/directions` |
| Favorites | `POST / GET /api/v1/favorites`, `DELETE /api/v1/favorites/{favorite_id}` |
