# Testing Guide & Executed Results

## Executed & Passed Inside AI Studio Container

1. **Node.js / TypeScript Unit + Live HTTP API Integration Tests (`28/28 passed`):**
   ```bash
   node --import tsx --test tests/budget.test.ts tests/api.test.ts
   ```
   - `tests/budget.test.ts` (5 tests): Exact `₹12,000 -> ₹0` remaining, over-budget negative balance, default proportional split, place-anchored day recomputation, `INR`/`USD` formatting.
   - `tests/api.test.ts` (23 tests): `GET /` `200`, `GET /api/v1/health` `200`, `POST /api/v1/budget/calculate` valid + invalid `400`, all 19 protected endpoints returning `401` unauthenticated (including `/trips/:id/duplicate`), and unknown `/api/*` returning JSON `404`.

2. **Python Zero-Dependency Extractor Tests (`2/2 passed`):**
   ```bash
   python3 -m unittest backend/app/tests/test_stdlib_extractor.py -v
   ```
   - Verifies full `Nellore -> Bengaluru` extraction and missing-field detection on `Tirupati` request.

3. **Live Cloud SQL PostgreSQL Round-Trip Test (`DB_ROUNDTRIP_PASS`):**
   - Verified user upsert, trip creation with nested day/place, trip duplication (new UUID + `(Copy)` suffix), cross-user ownership denial (`null`), status update, favorite CRUD, chat conversation + message persistence, and clean cascading deletion.

4. **Build, Typecheck & Python Syntax:**
   - `npm run build` (`compile_applet`): Passed
   - `npm run lint` (`tsc --noEmit`): 0 errors
   - `python3 -m compileall -q backend/app backend/alembic`: Passed

## External Test Suites (Run Locally or in GitHub Actions CI)

The AI Studio container does not include `pip`, so third-party Python tests (`pytest`, `pytest-asyncio`, `httpx`, `argon2-cffi`, `PyJWT`) run via:
```bash
./backend/run_local.sh
# or via GitHub Actions: .github/workflows/ci.yml
```
Test files included:
- `backend/app/tests/test_budget_and_mcp.py`
- `backend/app/tests/test_agents_and_refiner.py`
- `backend/app/tests/test_auth_and_security.py`
- `backend/app/tests/test_stdlib_extractor.py`
