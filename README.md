# Google Maps AI — Intelligent Travel Planning Assistant

**Tagline:** *Plan Smarter. Explore Further. Travel Better.*

An intelligent, full-stack road trip planning system combining conversational Gemini AI, modern Google Maps Platform visualization and routing, Firebase Authentication, and PostgreSQL persistence — plus a separately deployable **FastAPI + Google ADK + Google Maps Grounding Lite MCP** backend blueprint.

## Architecture Overview

1. **Live Web Application (AI Studio Runtime)**
   - **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Recharts, `@vis.gl/react-google-maps`
   - **Node.js API Server (`server.ts`):** Express + Vite middleware, Firebase Admin ID token verification, Zod validation, server-side Gemini Interactions API (`gemini-helium`) with Google Maps grounding, deterministic budget calculator
   - **Database:** Cloud SQL for PostgreSQL (9 normalized UUID-keyed tables via Drizzle ORM)
   - **Authentication:** Firebase Authentication (Google Sign-In) with atomic PostgreSQL user upsert

2. **Separately Deployable Python Backend (`backend/`)**
   - FastAPI, SQLAlchemy 2.x, Pydantic v2, Argon2 + JWT utilities, deterministic Python Decimal budget calculator, Google ADK agent specification, Google Maps Grounding Lite MCP client (`https://mapstools.googleapis.com/mcp`), `Dockerfile`, and `pytest` tests.

## Folder Structure

- `server.ts` — Express server, REST API routes (`/api/v1/*`), Vite dev middleware
- `src/db/` — Drizzle ORM PostgreSQL schema (9 tables), pool config, repository
- `src/server/geminiAgent.ts` — Server-side Gemini TravelPlanningAgent with structured JSON and Google Maps grounding
- `src/components/` — Landing, Auth, Dashboard, Plan Trip, AI Assistant, Explore, Interactive Map, My Trips, Trip Detail, Favorites, Saved Plans, Profile, Settings, Architecture Guide
- `backend/` — Deployable Python FastAPI + Google ADK + MCP service
- `docs/` — Academic documentation with Mermaid architecture, workflow, and ER diagrams

## Key Documentation

- [System Architecture](docs/system-architecture.md)
- [Database Design & ER Diagram](docs/database-design.md)
- [Deployment Guide](docs/deployment.md)
