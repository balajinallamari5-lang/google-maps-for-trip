import assert from 'node:assert/strict';
import { test } from 'node:test';

const BASE = 'http://127.0.0.1:3000';

test('GET / returns 200 HTML shell', async () => {
  const res = await fetch(`${BASE}/`);
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.ok(html.includes('Google Maps AI'));
});

test('GET /api/v1/health reports active Gemini and Maps readiness', async () => {
  const res = await fetch(`${BASE}/api/v1/health`);
  assert.equal(res.status, 200);
  const data = (await res.json()) as { ok: boolean; geminiReady: boolean; mapsReady: boolean };
  assert.equal(data.ok, true);
  assert.equal(typeof data.geminiReady, 'boolean');
  assert.equal(typeof data.mapsReady, 'boolean');
});

test('POST /api/v1/budget/calculate computes exact totals and rejects invalid inputs', async () => {
  const okRes = await fetch(`${BASE}/api/v1/budget/calculate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      totalBudget: 12000,
      currency: 'INR',
      transportation: 3000,
      accommodation: 4000,
      food: 2500,
      activities: 1500,
      other: 1000,
    }),
  });
  assert.equal(okRes.status, 200);
  const okData = (await okRes.json()) as {
    budgetBreakdown: { totalEstimated: number; remaining: number; currency: string };
  };
  assert.equal(okData.budgetBreakdown.totalEstimated, 12000);
  assert.equal(okData.budgetBreakdown.remaining, 0);
  assert.equal(okData.budgetBreakdown.currency, 'INR');

  const badRes = await fetch(`${BASE}/api/v1/budget/calculate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ totalBudget: -500 }),
  });
  assert.equal(badRes.status, 400);
});

const PROTECTED_CASES: Array<{ method: string; path: string; body?: object }> = [
  { method: 'GET', path: '/api/v1/auth/me' },
  { method: 'GET', path: '/api/v1/users/profile' },
  { method: 'PUT', path: '/api/v1/users/profile', body: { fullName: 'Test' } },
  { method: 'GET', path: '/api/v1/users/preferences' },
  { method: 'PUT', path: '/api/v1/users/preferences', body: { preferredCurrency: 'INR' } },
  { method: 'GET', path: '/api/v1/dashboard' },
  { method: 'GET', path: '/api/v1/trips' },
  { method: 'POST', path: '/api/v1/trips', body: {} },
  { method: 'GET', path: '/api/v1/trips/00000000-0000-0000-0000-000000000000' },
  { method: 'PUT', path: '/api/v1/trips/00000000-0000-0000-0000-000000000000', body: {} },
  { method: 'DELETE', path: '/api/v1/trips/00000000-0000-0000-0000-000000000000' },
  { method: 'POST', path: '/api/v1/trips/00000000-0000-0000-0000-000000000000/duplicate' },
  { method: 'GET', path: '/api/v1/favorites' },
  { method: 'POST', path: '/api/v1/favorites', body: {} },
  { method: 'GET', path: '/api/v1/saved-plans' },
  { method: 'GET', path: '/api/v1/ai/conversations' },
  { method: 'POST', path: '/api/v1/ai/chat', body: { message: 'hello' } },
  { method: 'POST', path: '/api/v1/ai/generate-itinerary', body: { origin: 'A', destination: 'B' } },
  { method: 'POST', path: '/api/v1/ai/refine-itinerary', body: { tripId: '00000000-0000-0000-0000-000000000000', instruction: 'cheaper' } },
];

for (const tc of PROTECTED_CASES) {
  test(`Auth guard returns 401 for unauthenticated ${tc.method} ${tc.path}`, async () => {
    const res = await fetch(`${BASE}${tc.path}`, {
      method: tc.method,
      headers: tc.body ? { 'Content-Type': 'application/json' } : undefined,
      body: tc.body ? JSON.stringify(tc.body) : undefined,
    });
    assert.equal(res.status, 401);
  });
}

test('Unknown /api/* route returns JSON 404', async () => {
  const res = await fetch(`${BASE}/api/v1/does-not-exist`);
  assert.equal(res.status, 404);
  const data = (await res.json()) as { error: string };
  assert.ok(typeof data.error === 'string' && data.error.length > 0);
});
