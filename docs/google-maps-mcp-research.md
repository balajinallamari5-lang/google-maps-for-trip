# Google Maps MCP Research & Integration Specification (M1.2.2)

## Selected Integration

- **Live Web App:** Google Maps Platform JavaScript API via `@vis.gl/react-google-maps` (`Place.searchByText`, `Route.computeRoutes`, `AdvancedMarker`).
- **Companion Python Backend:** Google Maps Platform Grounding Lite MCP server over HTTP JSON-RPC 2.0 (`https://mapstools.googleapis.com/mcp`) implemented in `backend/app/mcp/maps_mcp_client.py`.

## Verified Supported MCP Tools

| Tool Name | Key Inputs | Capability |
|---|---|---|
| `search_places` | `text_query`, `language_code`, `region_code` | Place search, attractions, nearby queries, ratings, addresses |
| `compute_routes` | `origin`, `destination`, `travel_mode` (`DRIVE` / `WALK`) | Supported route distances and durations |
| `lookup_weather` | `location`, `units_system` (`METRIC` / `IMPERIAL`) | Weather context for destination planning |
| `resolve_names` | `queries` (max 20) | Resolve ambiguous location names |
| `resolve_maps_urls` | `urls` (max 20) | Expand and resolve Google Maps URLs |

## Authentication, Setup & Limitations

- **Header:** `X-Goog-Api-Key: <GOOGLE_MAPS_API_KEY>` (never exposed to the browser on the Python backend).
- **Quotas & Billing:** Subject to Google Cloud billing and Google Maps Platform API quotas. Demo keys display a quota warning banner when exceeded.
- **Fallback Guarantee:** When credentials are missing or the endpoint fails, the client returns `{"status": "demo_mode" | "error", "verified": false}` so unverified data is never mislabelled as live Maps data.
