import type { BudgetBreakdown, ItineraryDay } from '../types/travel.ts';

export const CURRENCY_SYMBOLS: Record<string, string> = {
  INR: '₹',
  USD: '$',
  EUR: '€',
  GBP: '£',
};

export function formatCurrency(amount: number, currency = 'INR'): string {
  const symbol = CURRENCY_SYMBOLS[currency] ?? `${currency} `;
  const rounded = Math.round(Number.isFinite(amount) ? amount : 0);
  try {
    return `${symbol}${new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US').format(rounded)}`;
  } catch {
    return `${symbol}${rounded.toLocaleString()}`;
  }
}

/**
 * Deterministic arithmetic budget calculation.
 * Never relies on LLM math for totals or remaining balances.
 */
export function calculateBudgetBreakdown(
  totalBudget: number,
  currency: string,
  days: ItineraryDay[],
  baseOverrides?: Partial<Pick<BudgetBreakdown, 'transportation' | 'accommodation' | 'food' | 'activities' | 'other'>>
): BudgetBreakdown {
  let transportation = Math.max(0, Number(baseOverrides?.transportation ?? 0));
  let accommodation = Math.max(0, Number(baseOverrides?.accommodation ?? 0));
  let food = Math.max(0, Number(baseOverrides?.food ?? 0));
  let activities = Math.max(0, Number(baseOverrides?.activities ?? 0));
  let other = Math.max(0, Number(baseOverrides?.other ?? 0));

  const placeTotals = {
    transportation: 0,
    accommodation: 0,
    food: 0,
    activities: 0,
    other: 0,
  };

  for (const day of days) {
    for (const place of day.places ?? []) {
      const cost = Math.max(0, Number(place.estimatedCost) || 0);
      const key = place.expenseCategory ?? 'activities';
      if (key in placeTotals) {
        placeTotals[key] += cost;
      } else {
        placeTotals.other += cost;
      }
    }
  }

  // If explicit overrides weren't provided, derive realistic splits anchored to itinerary places
  if (!baseOverrides) {
    const budgetSafe = Math.max(0, Number(totalBudget) || 0);
    transportation = placeTotals.transportation || Math.round(budgetSafe * 0.25);
    accommodation = placeTotals.accommodation || Math.round(budgetSafe * 0.33);
    food = placeTotals.food || Math.round(budgetSafe * 0.2);
    activities = placeTotals.activities || Math.round(budgetSafe * 0.14);
    other = placeTotals.other || Math.round(budgetSafe * 0.08);
  } else {
    // Reconcile activities with place costs when non-zero and not explicitly pinned
    if (placeTotals.activities > 0 && baseOverrides.activities === undefined) {
      activities = placeTotals.activities;
    }
    if (placeTotals.food > 0 && baseOverrides.food === undefined) {
      food = placeTotals.food;
    }
  }

  const totalEstimated = Math.round(transportation + accommodation + food + activities + other);
  const remaining = Math.round((Number(totalBudget) || 0) - totalEstimated);

  return {
    transportation: Math.round(transportation),
    accommodation: Math.round(accommodation),
    food: Math.round(food),
    activities: Math.round(activities),
    other: Math.round(other),
    totalEstimated,
    remaining,
    currency,
  };
}

export function recomputeDayCosts(days: ItineraryDay[]): ItineraryDay[] {
  return days.map((day) => ({
    ...day,
    estimatedCost: Math.round(
      (day.places ?? []).reduce((sum, place) => sum + Math.max(0, Number(place.estimatedCost) || 0), 0)
    ),
  }));
}
