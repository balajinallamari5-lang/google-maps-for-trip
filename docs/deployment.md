# Deployment & Environment Guide

## 1. Web App (AI Studio / Cloud Run Node.js)

Required environment variables (configured via Secrets / Cloud Run env):
- `GEMINI_API_KEY` — Server-side Gemini API key
- `VITE_GOOGLE_MAPS_API_KEY` — Restricted browser key for Maps JS API, Places API (New), and Routes API
- `SQL_HOST`, `SQL_DB_NAME`, `SQL_USER`, `SQL_PASSWORD` — Cloud SQL for PostgreSQL Unix socket credentials
- `SQL_ADMIN_USER`, `SQL_ADMIN_PASSWORD` — Used for Drizzle schema pushes during development

Build and start commands:
```bash
npm run build
npm start
```

## 2. Companion Python Service (`backend/`)

Deploy independently to Google Cloud Run:
```bash
cd backend
gcloud run deploy google-maps-ai-backend --source . --region asia-south1
```

Notes:
- Restrict your Google Maps API key to approved HTTP referrers and required APIs (`Maps JavaScript API`, `Places API (New)`, `Routes API`).
- Usage of Google Maps Platform services may incur costs on your Google Cloud billing account in production.
- Remember to configure `GEMINI_API_KEY` in the **Settings > Secrets** panel for live Gemini itinerary generation and chat grounding.
