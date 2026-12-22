# Sample Travel Scenarios & Functional Requirements (M1.1.1)

This document catalogs the 7 reference natural-language requests used to validate requirement extraction, follow-up questioning, Maps grounding, and non-destructive itinerary refinement.

| # | User Request | Extracted Information | Missing Information | Expected AI Response & System Behavior |
|---|---|---|---|---|
| 1 | *"Plan a 3-day trip from Nellore to Bengaluru with a budget of ₹10,000."* | Origin: `Nellore`, Destination: `Bengaluru`, Duration: `3 days`, Budget: `10000 INR` | Interests, travelers count, travel dates, transport/stay preference | Acknowledge captured fields; ask 1–2 concise questions or proceed with balanced defaults and generate a day-wise plan + deterministic budget breakdown. |
| 2 | *"Suggest historical places in Hyderabad."* | Destination: `Hyderabad`, Interests: `Historical Places` | Origin, duration, budget | Call Maps place search / grounding (`verified_maps` when live) and present historical attractions with verification labels; avoid fabricating opening hours. |
| 3 | *"Plan a family trip to Tirupati for two days."* | Destination: `Tirupati`, Duration: `2 days`, Interests: `Family` | Origin, budget, travelers count, dates | Ask for origin city and approximate budget before committing costs; highlight family-friendly stops. |
| 4 | *"Find nature destinations near Bengaluru."* | Destination: `Bengaluru`, Interests: `Nature`, Intent: nearby search | Radius/travel mode, trip duration | Use `Place.searchByText` / `search_places` MCP tool (`nearby` query) and label returned coordinates as verified or demo. |
| 5 | *"Plan a road trip from Chennai to Mysuru."* | Origin: `Chennai`, Destination: `Mysuru`, Transport: `Road Trip` | Duration, budget, interests, travelers | Ask for days and budget; preview route on the interactive Google Map via `Route.computeRoutes` when credentials are active. |
| 6 | *"Reduce my existing trip budget."* | Intent: `refine_itinerary`, Action: lower budget | Exact target budget | Ask for target budget (or apply suggested lower-cost substitutions), return a **draft revision** without overwriting the saved trip. |
| 7 | *"Make my second day itinerary more relaxed."* | Intent: `refine_itinerary`, Target: `Day 2`, Pace: `Relaxed` | None (uses active trip context) | Remove non-essential stops on Day 2, widen rest buffers, recompute day/total cost deterministically, and prompt the user to confirm before saving. |
