# AI Agent Workflow — TravelPlanningAgent

## Modular Agent Structure (`backend/app/agents/`)

| Module | Responsibility |
|---|---|
| `travel_agent.py` | Declarative `TravelPlanningAgent` metadata & `TravelRequirements` schema |
| `agent_config.py` | Model name, supported currencies, max days, and MCP tool names |
| `agent_instructions.py` | System prompt enforcing truthful verification labels and no-overwrite safety |
| `agent_tools.py` | Async wrappers around Google Maps MCP tools + deterministic budget calculator |
| `agent_runner.py` | Coordinates a conversational turn and returns transparent `demo_mode` if unconfigured |
| `conversation_manager.py` | Regex/NLP requirement extraction and missing-field detection |
| `itinerary_generator.py` | Generates structured day-wise itineraries anchored by deterministic budget splits |
| `itinerary_refiner.py` | Produces non-destructive revised drafts requiring explicit user confirmation |
| `budget_calculator.py` | Exact `Decimal` arithmetic calculator for category totals and remaining balance |

In the **live Node.js app**, `src/server/geminiAgent.ts` executes the same workflow using the `@google/genai` Interactions API (`ai.interactions.create`) with structured JSON formatting and Google Maps grounding.

## End-to-End Agent Flowchart

```mermaid
flowchart TD
  U[User Natural-Language Request] --> E[Extract Origin, Destination, Days, Budget, Interests]
  E --> M{Missing Essential Fields?}
  M -- Yes --> Q[Ask Concise Follow-Up Question]
  M -- No --> T[Call Google Maps Tools / Grounding]
  T --> V{Live Tool Result?}
  V -- Yes --> L1[Tag as verified_maps]
  V -- No --> L2[Tag as demo_sample / ai_suggestion]
  L1 --> G[Generate Structured Day-Wise Itinerary]
  L2 --> G
  G --> B[Deterministic Budget Calculator]
  B --> S[Display Plan + Interactive Map]
  S --> R[User Refinement Request]
  R --> D[Return Draft Only - No Auto Overwrite]
  D --> C{User Confirms Save?}
  C -- Yes --> DB[(Persist to PostgreSQL)]
  C -- No --> S
```
