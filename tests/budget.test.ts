import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  calculateBudgetBreakdown,
  formatCurrency,
  recomputeDayCosts,
} from '../src/lib/budget.ts';
import type { ItineraryDay } from '../src/types/travel.ts';

test('calculateBudgetBreakdown computes exact INR example (12000 -> remaining 0)', () => {
  const result = calculateBudgetBreakdown(12000, 'INR', [], {
    transportation: 3000,
    accommodation: 4000,
    food: 2500,
    activities: 1500,
    other: 1000,
  });

  assert.equal(result.totalEstimated, 12000);
  assert.equal(result.remaining, 0);
  assert.equal(result.currency, 'INR');
});

test('calculateBudgetBreakdown reports negative remaining when over budget', () => {
  const result = calculateBudgetBreakdown(8000, 'INR', [], {
    transportation: 3000,
    accommodation: 4000,
    food: 2000,
    activities: 500,
    other: 500,
  });

  assert.equal(result.totalEstimated, 10000);
  assert.equal(result.remaining, -2000);
});

test('calculateBudgetBreakdown derives proportional defaults when no overrides provided', () => {
  const result = calculateBudgetBreakdown(10000, 'USD', []);
  assert.equal(result.transportation, 2500);
  assert.equal(result.accommodation, 3300);
  assert.equal(result.food, 2000);
  assert.equal(result.activities, 1400);
  assert.equal(result.other, 800);
  assert.equal(result.totalEstimated, 10000);
  assert.equal(result.remaining, 0);
});

test('calculateBudgetBreakdown anchors costs from itinerary places and recomputes day totals', () => {
  const days: ItineraryDay[] = [
    {
      dayNumber: 1,
      theme: 'Heritage',
      notes: '',
      estimatedCost: 0,
      places: [
        {
          visitOrder: 1,
          name: 'Bengaluru Palace',
          category: 'Historical',
          address: 'Bengaluru',
          description: '',
          estimatedDuration: '2 hours',
          estimatedCost: 500,
          expenseCategory: 'activities',
          latitude: 12.9988,
          longitude: 77.5921,
          verificationStatus: 'ai_suggestion',
        },
        {
          visitOrder: 2,
          name: 'Local Lunch',
          category: 'Food',
          address: 'Indiranagar',
          description: '',
          estimatedDuration: '1 hour',
          estimatedCost: 750,
          expenseCategory: 'food',
          latitude: 12.9719,
          longitude: 77.6412,
          verificationStatus: 'ai_suggestion',
        },
      ],
    },
  ];

  const recomputed = recomputeDayCosts(days);
  assert.equal(recomputed[0].estimatedCost, 1250);

  const breakdown = calculateBudgetBreakdown(10000, 'INR', recomputed, {
    transportation: 2000,
    accommodation: 3000,
    other: 500,
  });
  assert.equal(breakdown.activities, 500);
  assert.equal(breakdown.food, 750);
  assert.equal(breakdown.totalEstimated, 6750);
  assert.equal(breakdown.remaining, 3250);
});

test('formatCurrency formats INR and USD cleanly', () => {
  assert.equal(formatCurrency(12000, 'INR'), '₹12,000');
  assert.equal(formatCurrency(1500, 'USD'), '$1,500');
});
