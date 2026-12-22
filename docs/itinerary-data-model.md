# Structured Itinerary Data Model (M1.1.3)

All structured trip, day, place, and budget payloads are validated using **Pydantic v2** (`backend/app/schemas/__init__.py`) and **Zod** (`server.ts`), backed by **9 UUID-keyed PostgreSQL tables**.

## Core Models

### `TravelRequestModel` (`backend/app/schemas/__init__.py`)
- `origin`, `destination`
- `start_date`, `end_date`, `trip_duration_days`
- `number_of_travelers`, `total_budget`, `currency`
- `travel_mode`, `accommodation_preference`, `food_preference`
- `travel_interests`, `special_requirements`

### `StructuredTripModel`
- `trip_id` (UUID), `user_id` (UUID), `trip_name`
- `origin`, `destination`, `start_date`, `end_date`, `duration_days`
- `number_of_travelers`, `budget`, `currency`, `travel_preferences`
- `days`: `list[ItineraryDayIn]`
- `budget_summary`: `BudgetSchema`

### `ItineraryDayIn`
- `day_number` (1–30), `date`, `theme`, `notes`, `estimated_cost`, `places`

### `ItineraryPlaceIn`
- `visit_order`, `name`, `category`, `address`, `description`
- `estimated_duration`, `estimated_cost`, `expense_category`
- `latitude`, `longitude`, `google_place_id`
- `verification_status` (`verified_maps` | `ai_suggestion` | `demo_sample` | `unverified`)

### `BudgetSchema`
- `transportation`, `accommodation`, `food`, `activities`, `other_expenses`
- `total_estimated_cost`, `remaining_budget`, `currency`

```mermaid
classDiagram
  Trip "1" *-- "*" ItineraryDay
  ItineraryDay "1" *-- "*" ItineraryPlace
  Trip "1" *-- "1" BudgetSchema
  Trip : UUID id
  Trip : UUID user_id
  Trip : string origin
  Trip : string destination
  Trip : decimal budget
  ItineraryDay : int day_number
  ItineraryDay : string theme
  ItineraryPlace : int visit_order
  ItineraryPlace : string name
  ItineraryPlace : string verification_status
  BudgetSchema : decimal total_estimated_cost
  BudgetSchema : decimal remaining_budget
```
