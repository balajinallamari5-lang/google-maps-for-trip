import { useState } from 'react';
import { Loader2, Sparkles, Calculator } from 'lucide-react';
import {
  ACCOMMODATION_OPTIONS,
  INTEREST_OPTIONS,
  SAMPLE_DESTINATIONS,
  TRANSPORT_OPTIONS,
} from '../lib/demoData.ts';
import { formatCurrency } from '../lib/budget.ts';
import type { QuickPlanDraft } from './LandingPage.tsx';
import type { AppPage, Trip } from '../types/travel.ts';
import { InteractiveGoogleMap } from './GoogleMapsView.tsx';

export function PlanTripPage({
  initialDraft,
  isAuthenticated,
  geminiReady,
  onGenerate,
  onNavigate,
  defaultCurrency = 'INR',
}: {
  initialDraft: QuickPlanDraft | null;
  isAuthenticated: boolean;
  geminiReady: boolean;
  onGenerate: (payload: {
    origin: string;
    destination: string;
    startDate?: string;
    durationDays: number;
    travelersCount: number;
    budget: number;
    currency: string;
    interests: string[];
    transportPreference: string;
    accommodationPreference: string;
    extraNotes?: string;
  }) => Promise<Trip | null>;
  onNavigate: (page: AppPage) => void;
  defaultCurrency?: string;
}) {
  const [origin, setOrigin] = useState(initialDraft?.origin || 'Nellore');
  const [destination, setDestination] = useState(initialDraft?.destination || 'Bengaluru');
  const [startDate, setStartDate] = useState('');
  const [durationDays, setDurationDays] = useState(initialDraft?.durationDays || 3);
  const [travelersCount, setTravelersCount] = useState(2);
  const [budget, setBudget] = useState(initialDraft?.budget || 10000);
  const [currency, setCurrency] = useState(defaultCurrency);
  const [interests, setInterests] = useState<string[]>(['Historical Places', 'Nature']);
  const [transportPreference, setTransportPreference] = useState(TRANSPORT_OPTIONS[0]);
  const [accommodationPreference, setAccommodationPreference] = useState(ACCOMMODATION_OPTIONS[0]);
  const [extraNotes, setExtraNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleInterest = (item: string) => {
    setInterests((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  // Deterministic preview split
  const estTransport = Math.round(budget * 0.25);
  const estStay = Math.round(budget * 0.33);
  const estFood = Math.round(budget * 0.2);
  const estActivities = Math.round(budget * 0.14);
  const estOther = Math.max(0, Math.round(budget - (estTransport + estStay + estFood + estActivities)));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isAuthenticated) {
      setError('Please sign in first so your generated itinerary is saved privately to PostgreSQL.');
      return;
    }
    if (!origin.trim() || !destination.trim()) {
      setError('Please enter both a starting location and a destination.');
      return;
    }

    setSubmitting(true);
    try {
      await onGenerate({
        origin: origin.trim(),
        destination: destination.trim(),
        startDate: startDate || undefined,
        durationDays: Math.max(1, Math.min(14, Number(durationDays) || 3)),
        travelersCount: Math.max(1, Math.min(20, Number(travelersCount) || 2)),
        budget: Math.max(500, Number(budget) || 10000),
        currency,
        interests,
        transportPreference,
        accommodationPreference,
        extraNotes: extraNotes.trim() || undefined,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate itinerary.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-12">
      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-7"
      >
        <div>
          <h2 className="font-display text-xl font-bold text-[#0B1F3A]">
            Configure Your Road Trip
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Provide your route, budget, and interests. Gemini generates a structured day-wise
            itinerary paired with deterministic cost arithmetic.
          </p>
        </div>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
            {!isAuthenticated && (
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className="ml-2 font-semibold underline cursor-pointer"
              >
                Sign in now
              </button>
            )}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="plan-origin" className="block text-xs font-medium text-slate-600">
              Starting Location
            </label>
            <input
              id="plan-origin"
              required
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
              placeholder="e.g. Nellore"
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            />
          </div>
          <div>
            <label htmlFor="plan-dest" className="block text-xs font-medium text-slate-600">
              Destination
            </label>
            <input
              id="plan-dest"
              required
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              placeholder="e.g. Bengaluru"
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-4">
          <div>
            <label htmlFor="plan-date" className="block text-xs font-medium text-slate-600">
              Start Date
            </label>
            <input
              id="plan-date"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            />
          </div>
          <div>
            <label htmlFor="plan-days" className="block text-xs font-medium text-slate-600">
              Days
            </label>
            <input
              id="plan-days"
              type="number"
              min={1}
              max={14}
              value={durationDays}
              onChange={(e) => setDurationDays(Number(e.target.value))}
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 font-mono text-sm tabular-nums focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            />
          </div>
          <div>
            <label htmlFor="plan-travelers" className="block text-xs font-medium text-slate-600">
              Travelers
            </label>
            <input
              id="plan-travelers"
              type="number"
              min={1}
              max={20}
              value={travelersCount}
              onChange={(e) => setTravelersCount(Number(e.target.value))}
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 font-mono text-sm tabular-nums focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            />
          </div>
          <div>
            <label htmlFor="plan-currency" className="block text-xs font-medium text-slate-600">
              Currency
            </label>
            <select
              id="plan-currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            >
              <option value="INR">INR (₹)</option>
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="plan-budget" className="block text-xs font-medium text-slate-600">
              Total Budget ({currency})
            </label>
            <input
              id="plan-budget"
              type="number"
              min={500}
              step={500}
              value={budget}
              onChange={(e) => setBudget(Number(e.target.value))}
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 font-mono text-sm tabular-nums focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            />
          </div>
          <div>
            <label htmlFor="plan-transport" className="block text-xs font-medium text-slate-600">
              Transport Preference
            </label>
            <select
              id="plan-transport"
              value={transportPreference}
              onChange={(e) => setTransportPreference(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            >
              {TRANSPORT_OPTIONS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="plan-stay" className="block text-xs font-medium text-slate-600">
              Accommodation Style
            </label>
            <select
              id="plan-stay"
              value={accommodationPreference}
              onChange={(e) => setAccommodationPreference(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            >
              {ACCOMMODATION_OPTIONS.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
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
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-[#0B1F3A]'
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label htmlFor="plan-notes" className="block text-xs font-medium text-slate-600">
            Additional Preferences (optional)
          </label>
          <textarea
            id="plan-notes"
            rows={3}
            value={extraNotes}
            onChange={(e) => setExtraNotes(e.target.value)}
            placeholder="e.g. Prefer vegetarian stops, avoid late-night highway driving, keep day two relaxed."
            className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5">
          <p className="text-xs text-slate-500">
            {geminiReady
              ? 'Estimates are generated via Gemini and verified arithmetically on the server.'
              : 'Configure GEMINI_API_KEY in Settings > Secrets to generate live itineraries.'}
          </p>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1E40AF] disabled:opacity-60 whitespace-nowrap cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Generating Itinerary...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                <span>Generate Itinerary</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Right Split-View Panel: Live Route Map + Deterministic Budget Preview */}
      <aside className="space-y-5 lg:col-span-5">
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-100 px-5 py-3">
            <h3 className="font-display text-sm font-semibold text-[#0B1F3A]">
              Live Route Preview · {origin || 'Origin'} → {destination || 'Destination'}
            </h3>
            <p className="text-[11px] text-slate-500">
              Visualizes verified Google Maps routes when origin and destination resolve.
            </p>
          </div>
          <InteractiveGoogleMap
            destinations={SAMPLE_DESTINATIONS}
            routeOrigin={origin.trim().length >= 2 ? origin.trim() : undefined}
            routeDestination={destination.trim().length >= 2 ? destination.trim() : undefined}
            heightClass="h-[290px]"
          />
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-2 text-[#0B1F3A]">
            <Calculator className="h-4 w-4 text-[#0D9488]" />
            <h3 className="font-display text-base font-semibold">Budget Allocation Preview</h3>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Baseline split computed deterministically before AI refinement.
          </p>

          <dl className="mt-5 space-y-3 text-sm">
            {[
              { label: 'Transportation (25%)', value: estTransport },
              { label: 'Accommodation (33%)', value: estStay },
              { label: 'Food & Dining (20%)', value: estFood },
              { label: 'Activities & Entry (14%)', value: estActivities },
              { label: 'Other / Buffer (8%)', value: estOther },
            ].map((row) => (
              <div key={row.label} className="flex items-center justify-between">
                <dt className="text-slate-600">{row.label}</dt>
                <dd className="font-mono font-medium tabular-nums text-[#0B1F3A]">
                  {formatCurrency(row.value, currency)}
                </dd>
              </div>
            ))}
            <div className="flex items-center justify-between border-t border-slate-200 pt-3 font-semibold">
              <dt className="text-[#0B1F3A]">Target Total</dt>
              <dd className="font-mono tabular-nums text-[#0D9488]">
                {formatCurrency(budget, currency)}
              </dd>
            </div>
            <div className="flex items-center justify-between text-xs text-slate-500">
              <dt>Per traveler / day</dt>
              <dd className="font-mono tabular-nums">
                {formatCurrency(budget / Math.max(1, travelersCount * durationDays), currency)}
              </dd>
            </div>
          </dl>
        </div>

        <div className="rounded-xl border border-slate-200 bg-[#0B1F3A] p-6 text-white">
          <h3 className="font-display text-sm font-semibold">Prefer natural conversation?</h3>
          <p className="mt-2 text-xs leading-relaxed text-slate-300">
            Describe your trip in plain English in the AI Travel Assistant, including follow-up
            changes like reducing budget or making a day more relaxed.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('assistant')}
            className="mt-4 w-full rounded-lg bg-white/10 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-white/20 cursor-pointer"
          >
            Open AI Assistant
          </button>
        </div>
      </aside>
    </div>
  );
}
