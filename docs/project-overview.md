# Project Overview — Google Maps AI

**Google Maps AI – Your Intelligent Travel Planning Assistant** (*"Plan Smarter. Explore Further. Travel Better."*) is an AI-powered, full-stack academic travel planning and road trip recommendation system.

## Core Capabilities

- **Natural-language trip planning:** Extracts origin, destination, duration, budget, currency, travelers, and interests from conversational prompts.
- **Grounded geographical intelligence:** Connects to Google Maps Platform (`@vis.gl/react-google-maps` in the live web app and Grounding Lite MCP in the companion FastAPI service).
- **Structured day-wise itineraries:** Produces ordered stops, estimated durations, expense categories, practical tips, and verification labels (`verified_maps`, `ai_suggestion`, `demo_sample`, `unverified`).
- **Deterministic budget calculation:** Computes category totals and remaining balance using exact arithmetic (`src/lib/budget.ts` and `backend/app/agents/budget_calculator.py`) instead of LLM math.
- **Conversational refinement with safety:** Returns revised drafts that require explicit user confirmation before overwriting a saved trip.
- **Secure PostgreSQL persistence:** Stores all user data across 9 UUID-keyed relational tables with strict ownership checks.

## Dual-Layer Runtime Architecture

1. **Live Web App (AI Studio Runtime):** React 19 + TypeScript + Vite + Tailwind CSS v4 served by Express (`server.ts`) on port `3000`, integrated with Firebase Auth, Cloud SQL for PostgreSQL (Drizzle ORM), server-side `@google/genai`, and Google Maps JS API.
2. **Separately Deployable Python Companion Service (`/backend`):** FastAPI + SQLAlchemy 2.x + Pydantic v2 + Alembic + Argon2/JWT + modular Google ADK agent + Google Maps Grounding Lite MCP client + Dockerfile for Cloud Run.

## Primary User Flow

```mermaid
flowchart LR
  U[Traveler] --> L[Landing / Quick Plan]
  L --> A[Firebase Google Sign-In]
  A --> P[Plan Trip / AI Assistant]
  P --> G[Gemini + Maps Grounding]
  G --> B[Deterministic Budget Calc]
  B --> D[(PostgreSQL - 9 Tables)]
  D --> M[Interactive Map & Trip Details]
  M --> R[Refine Draft -> Confirm -> Save]
```
