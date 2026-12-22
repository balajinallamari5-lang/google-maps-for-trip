import { useState } from 'react';
import { Compass, X } from 'lucide-react';
import type { UserPreferences } from '../types/travel.ts';
import {
  ACCOMMODATION_OPTIONS,
  INTEREST_OPTIONS,
  TRANSPORT_OPTIONS,
} from '../lib/demoData.ts';

export function OnboardingModal({
  open,
  initialPreferences,
  onSkip,
  onSave,
}: {
  open: boolean;
  initialPreferences: UserPreferences;
  onSkip: () => void;
  onSave: (prefs: UserPreferences, homeCity?: string) => Promise<void>;
}) {
  const [homeCity, setHomeCity] = useState('');
  const [preferredCurrency, setPreferredCurrency] = useState(
    initialPreferences.preferredCurrency || 'INR'
  );
  const [defaultBudget, setDefaultBudget] = useState(initialPreferences.defaultBudget || 15000);
  const [interests, setInterests] = useState<string[]>(
    initialPreferences.interests?.length ? initialPreferences.interests : ['Historical Places', 'Nature']
  );
  const [transportPreference, setTransportPreference] = useState(
    initialPreferences.transportPreference || TRANSPORT_OPTIONS[0]
  );
  const [accommodationPreference, setAccommodationPreference] = useState(
    initialPreferences.accommodationPreference || ACCOMMODATION_OPTIONS[0]
  );
  const [pacePreference, setPacePreference] = useState(
    initialPreferences.pacePreference || 'Balanced'
  );
  const [dietaryPreference, setDietaryPreference] = useState(
    initialPreferences.dietaryPreference || 'No Preference'
  );
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const toggleInterest = (item: string) => {
    setInterests((prev) =>
      prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(
        {
          preferredCurrency,
          defaultBudget: Math.max(500, Number(defaultBudget) || 15000),
          interests,
          transportPreference,
          accommodationPreference,
          pacePreference,
          dietaryPreference,
        },
        homeCity.trim() || undefined
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1F3A]/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between border-b border-slate-100 bg-slate-50/70 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0B1F3A] text-teal-300">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <h2 id="onboarding-title" className="font-display text-lg font-bold text-[#0B1F3A]">
                Personalize your travel style
              </h2>
              <p className="text-xs text-slate-600">
                Save your default preferences to PostgreSQL for smarter AI itineraries.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onSkip}
            aria-label="Skip onboarding"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[65vh] space-y-5 overflow-y-auto px-6 py-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="onb-city" className="block text-xs font-medium text-slate-600">
                Home City
              </label>
              <input
                id="onb-city"
                value={homeCity}
                onChange={(e) => setHomeCity(e.target.value)}
                placeholder="e.g. Nellore"
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
            </div>
            <div>
              <label htmlFor="onb-curr" className="block text-xs font-medium text-slate-600">
                Currency
              </label>
              <select
                id="onb-curr"
                value={preferredCurrency}
                onChange={(e) => setPreferredCurrency(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
              </select>
            </div>
            <div>
              <label htmlFor="onb-budget" className="block text-xs font-medium text-slate-600">
                Typical Budget
              </label>
              <input
                id="onb-budget"
                type="number"
                min={500}
                step={500}
                value={defaultBudget}
                onChange={(e) => setDefaultBudget(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="onb-transport" className="block text-xs font-medium text-slate-600">
                Preferred Transport
              </label>
              <select
                id="onb-transport"
                value={transportPreference}
                onChange={(e) => setTransportPreference(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                {TRANSPORT_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="onb-stay" className="block text-xs font-medium text-slate-600">
                Accommodation Style
              </label>
              <select
                id="onb-stay"
                value={accommodationPreference}
                onChange={(e) => setAccommodationPreference(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                {ACCOMMODATION_OPTIONS.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="onb-pace" className="block text-xs font-medium text-slate-600">
                Preferred Pace
              </label>
              <select
                id="onb-pace"
                value={pacePreference}
                onChange={(e) => setPacePreference(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                <option value="Relaxed">Relaxed</option>
                <option value="Balanced">Balanced</option>
                <option value="Packed">Packed</option>
              </select>
            </div>
            <div>
              <label htmlFor="onb-diet" className="block text-xs font-medium text-slate-600">
                Food Preference
              </label>
              <select
                id="onb-diet"
                value={dietaryPreference}
                onChange={(e) => setDietaryPreference(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                <option value="No Preference">No Preference</option>
                <option value="Vegetarian">Vegetarian</option>
                <option value="Vegan">Vegan</option>
                <option value="Halal">Halal</option>
              </select>
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-600">Travel Interests</span>
            <div className="mt-2 flex flex-wrap gap-2">
              {INTEREST_OPTIONS.map((item) => {
                const active = interests.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleInterest(item)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'border-[#0B1F3A] bg-[#0B1F3A] text-white'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-6 py-4">
          <button
            type="button"
            onClick={onSkip}
            className="text-xs font-medium text-slate-600 hover:text-[#0B1F3A] cursor-pointer"
          >
            Skip for now
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-[#1D4ED8] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-60 cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save Preferences'}
          </button>
        </div>
      </form>
    </div>
  );
}
