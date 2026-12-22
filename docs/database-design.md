# Database Design (PostgreSQL)

All 9 tables use UUID primary keys, foreign key constraints with cascading deletes where appropriate, indexes, timezone-aware timestamps, and `jsonb` columns for structured payloads.

```mermaid
erDiagram
    users ||--o| user_preferences : has
    users ||--o{ trips : owns
    users ||--o{ favorite_places : saves
    users ||--o{ chat_conversations : starts
    users ||--o{ saved_travel_plans : archives
    trips ||--o{ itinerary_days : contains
    itinerary_days ||--o{ itinerary_places : schedules
    trips ||--o{ chat_conversations : context
    chat_conversations ||--o{ chat_messages : logs
    trips ||--o{ saved_travel_plans : snapshots
```

## Tables

1. `users` — Authoritative traveler profile linked via unique Firebase `uid`.
2. `user_preferences` — Default currency, budget, transport, stay, pace, diet, and interests.
3. `trips` — User-owned trip records with status, summary, tips, budget breakdown, and verification source.
4. `itinerary_days` — Unique `(trip_id, day_number)` day plans with theme, notes, and estimated cost.
5. `itinerary_places` — Ordered stops per day with expense category, optional coordinates, and verification status.
6. `favorite_places` — Saved destinations with coordinates, rating, and verification status.
7. `chat_conversations` — Persistent AI chat threads with extracted requirement state.
8. `chat_messages` — Individual user/assistant messages with clickable Google Maps place citations.
9. `saved_travel_plans` — Versioned JSONB snapshots of complete itineraries.
