import { useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Check,
  Copy,
  Heart,
  Loader2,
  MapPin,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  AppPage,
  FavoritePlace,
  MapDestination,
  SavedTravelPlan,
  Trip,
  TripStatus,
} from '../types/travel.ts';
import { formatCurrency } from '../lib/budget.ts';
import { SAMPLE_TRIPS } from '../lib/demoData.ts';
import { InteractiveGoogleMap } from './GoogleMapsView.tsx';
import { ConfirmModal, ResilientImage, VerificationLabel } from './ShellComponents.tsx';

const STATUS_TABS: Array<'All' | TripStatus> = [
  'All',
  'Planned',
  'Upcoming',
  'Ongoing',
  'Completed',
  'Cancelled',
];

export function MyTripsPage({
  isAuthenticated,
  trips,
  loading,
  onOpenTrip,
  onDuplicateTrip,
  onDeleteTrip,
  onNavigate,
}: {
  isAuthenticated: boolean;
  trips: Trip[];
  loading: boolean;
  onOpenTrip: (trip: Trip) => void;
  onDuplicateTrip: (tripId: string) => Promise<void>;
  onDeleteTrip: (tripId: string) => Promise<void>;
  onNavigate: (page: AppPage) => void;
}) {
  const [filter, setFilter] = useState<'All' | TripStatus>('All');
  const [deleteTarget, setDeleteTarget] = useState<Trip | null>(null);

  const source = isAuthenticated ? trips : SAMPLE_TRIPS;
  const filtered =
    filter === 'All' ? source : source.filter((t) => t.status === filter);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-1.5 rounded-lg bg-slate-200/70 p-1">
          {STATUS_TABS.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setFilter(status)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                filter === status
                  ? 'bg-white text-[#0B1F3A] shadow-xs'
                  : 'text-slate-600 hover:text-[#0B1F3A]'
              }`}
            >
              {status}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => onNavigate('plan')}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-medium text-white hover:bg-[#1E40AF] whitespace-nowrap cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Create Trip</span>
        </button>
      </div>

      {!isAuthenticated && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          Showing sample road trips. Sign in to create, edit, and store private trips in PostgreSQL.
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-48 animate-pulse rounded-xl border border-slate-200 bg-white" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-16 text-center">
          <p className="font-display text-base font-semibold text-[#0B1F3A]">No trips found</p>
          <p className="mt-1 text-sm text-slate-500">
            Generate your first itinerary to start managing your road trips here.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('plan')}
            className="mt-5 rounded-lg bg-[#1D4ED8] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1E40AF] cursor-pointer"
          >
            Plan a Trip
          </button>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((trip) => (
            <article
              key={trip.id}
              className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300"
            >
              <div className="text-xs text-slate-500">
                {trip.status} · {trip.category} · {trip.durationDays} days
              </div>
              <h3 className="mt-1.5 font-display text-lg font-semibold text-[#0B1F3A]">
                {trip.title}
              </h3>
              <p className="mt-1 text-xs font-medium text-slate-600">
                {trip.origin} → {trip.destination}
              </p>
              <p className="mt-2 line-clamp-2 flex-1 text-xs leading-relaxed text-slate-500">
                {trip.summary || 'Custom road trip plan.'}
              </p>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <VerificationLabel status={trip.verificationSource} />
                <span className="font-mono text-sm font-semibold tabular-nums text-[#0B1F3A]">
                  {formatCurrency(trip.budget, trip.currency)}
                </span>
              </div>

              <div className="mt-4 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onOpenTrip(trip)}
                  className="flex-1 rounded-lg bg-[#0B1F3A] px-3 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8] cursor-pointer"
                >
                  Open Itinerary
                </button>
                {!trip.isDemo && (
                  <>
                    <button
                      type="button"
                      onClick={() => void onDuplicateTrip(trip.id)}
                      aria-label={`Duplicate ${trip.title}`}
                      title="Duplicate Trip"
                      className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:border-[#1D4ED8]/40 hover:bg-blue-50 hover:text-[#1D4ED8] cursor-pointer"
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(trip)}
                      aria-label={`Delete ${trip.title}`}
                      title="Delete Trip"
                      className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete this trip?"
        description={`"${deleteTarget?.title ?? ''}" and all associated itinerary days will be permanently removed from PostgreSQL.`}
        confirmLabel="Delete Trip"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await onDeleteTrip(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
}

export function TripDetailPage({
  trip,
  isAuthenticated,
  onBack,
  onUpdateStatus,
  onRefine,
  onApplyDraft,
  onDuplicateTrip,
  onSaveSnapshot,
  onSaveFavorite,
}: {
  trip: Trip;
  isAuthenticated: boolean;
  onBack: () => void;
  onUpdateStatus: (tripId: string, status: TripStatus) => Promise<void>;
  onRefine: (tripId: string, instruction: string) => Promise<Partial<Trip> | null>;
  onApplyDraft: (tripId: string, draft: Partial<Trip>) => Promise<void>;
  onDuplicateTrip: (tripId: string) => Promise<void>;
  onSaveSnapshot: (trip: Trip) => Promise<void>;
  onSaveFavorite: (dest: MapDestination) => void;
}) {
  const [refineInput, setRefineInput] = useState('');
  const [refining, setRefining] = useState(false);
  const [draft, setDraft] = useState<Partial<Trip> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmApply, setConfirmApply] = useState(false);

  const displayedDays = draft?.days ?? trip.days;
  const displayedBudget = draft?.budgetBreakdown ?? trip.budgetBreakdown;

  const mapMarkers: MapDestination[] = displayedDays.flatMap((day) =>
    day.places
      .filter((p) => typeof p.latitude === 'number' && typeof p.longitude === 'number')
      .map((p, idx) => ({
        id: `${day.dayNumber}-${idx}-${p.name}`,
        name: `Day ${day.dayNumber}: ${p.name}`,
        category: p.category,
        address: p.address,
        description: p.description,
        lat: p.latitude!,
        lng: p.longitude!,
        verificationStatus: p.verificationStatus,
      }))
  );

  const handleRefine = async (e?: React.FormEvent, preset?: string) => {
    e?.preventDefault();
    const instruction = (preset ?? refineInput).trim();
    if (!instruction) return;
    setError(null);
    if (!isAuthenticated || trip.isDemo) {
      setError('Sign in and save a live trip to refine it with Gemini.');
      return;
    }
    setRefining(true);
    try {
      const result = await onRefine(trip.id, instruction);
      if (result) {
        setDraft(result);
        if (!preset) setRefineInput('');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to refine itinerary.');
    } finally {
      setRefining(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-[#0B1F3A] cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to My Trips</span>
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          {!trip.isDemo && isAuthenticated && (
            <select
              value={trip.status}
              onChange={(e) => void onUpdateStatus(trip.id, e.target.value as TripStatus)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#0B1F3A]"
            >
              {(['Planned', 'Upcoming', 'Ongoing', 'Completed', 'Cancelled'] as TripStatus[]).map(
                (st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                )
              )}
            </select>
          )}
          {!trip.isDemo && isAuthenticated && (
            <>
              <button
                type="button"
                onClick={() => void onDuplicateTrip(trip.id)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#0B1F3A] hover:bg-slate-50 cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5 text-[#1D4ED8]" />
                <span>Duplicate</span>
              </button>
              <button
                type="button"
                onClick={() => void onSaveSnapshot(trip)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#0B1F3A] hover:bg-slate-50 cursor-pointer"
              >
                <Bookmark className="h-3.5 w-3.5 text-[#0D9488]" />
                <span>Save Snapshot</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Overview Header */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
          <div>
            <div className="text-xs text-slate-500">
              {trip.origin} → {trip.destination} · {draft?.durationDays ?? trip.durationDays} days ·{' '}
              {trip.travelersCount} travelers · {trip.transportPreference}
            </div>
            <h2 className="mt-1.5 font-display text-2xl font-bold text-[#0B1F3A]">
              {draft?.title ?? trip.title}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
              {draft?.summary ?? trip.summary}
            </p>
            <div className="mt-3">
              <VerificationLabel status={trip.verificationSource} />
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 px-5 py-3 text-right shrink-0">
            <p className="text-xs text-slate-500">Target Budget</p>
            <p className="font-mono text-2xl font-bold tabular-nums text-[#0B1F3A]">
              {formatCurrency(draft?.budget ?? trip.budget, trip.currency)}
            </p>
          </div>
        </div>
      </div>

      {/* Draft Confirmation Banner */}
      {draft && (
        <div className="flex flex-col justify-between gap-4 rounded-xl border border-teal-300 bg-teal-50 p-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold text-[#0B1F3A]">
              Previewing revised itinerary draft
            </p>
            <p className="text-xs text-slate-700">
              Your saved itinerary has not been overwritten yet. Confirm below to save these changes.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setDraft(null)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Discard Draft
            </button>
            <button
              type="button"
              onClick={() => setConfirmApply(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0D9488] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#0F766E] cursor-pointer"
            >
              <Check className="h-3.5 w-3.5" />
              <span>Save Revised Itinerary</span>
            </button>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Day-by-Day Itinerary */}
        <div className="space-y-5 lg:col-span-8">
          {/* Refinement Bar */}
          <form
            onSubmit={(e) => void handleRefine(e)}
            className="space-y-3 rounded-xl border border-slate-200 bg-white p-5"
          >
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#1D4ED8]" />
              <h3 className="font-display text-sm font-semibold text-[#0B1F3A]">
                Refine This Itinerary Conversationally
              </h3>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                value={refineInput}
                onChange={(e) => setRefineInput(e.target.value)}
                placeholder="e.g. Reduce the budget to ₹8,000 and add more nature spots..."
                className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
              <button
                type="submit"
                disabled={refining}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-medium text-white hover:bg-[#1E40AF] disabled:opacity-60 whitespace-nowrap cursor-pointer"
              >
                {refining ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                <span>{refining ? 'Refining...' : 'Preview Revision'}</span>
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                'Reduce the budget by 20%',
                'Add more nature destinations',
                'Make day two more relaxed',
                'Suggest family-friendly stops',
              ].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => void handleRefine(undefined, preset)}
                  className="rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-200 cursor-pointer"
                >
                  {preset}
                </button>
              ))}
            </div>
            {error && <p className="text-xs text-red-700">{error}</p>}
          </form>

          {/* Days */}
          {displayedDays.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              No detailed day schedule attached to this summary trip yet.
            </div>
          ) : (
            displayedDays.map((day) => (
              <section
                key={day.dayNumber}
                className="overflow-hidden rounded-xl border border-slate-200 bg-white"
              >
                <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-5 py-3.5">
                  <div>
                    <h3 className="font-display text-base font-semibold text-[#0B1F3A]">
                      Day {day.dayNumber}: {day.theme}
                    </h3>
                    {day.date && <p className="text-xs text-slate-500">{day.date}</p>}
                  </div>
                  <span className="font-mono text-xs font-semibold tabular-nums text-slate-700">
                    Est. {formatCurrency(day.estimatedCost, trip.currency)}
                  </span>
                </div>

                {day.notes && (
                  <p className="border-b border-slate-100 px-5 py-2.5 text-xs text-slate-600">
                    {day.notes}
                  </p>
                )}

                <div className="divide-y divide-slate-100">
                  {day.places.map((place, idx) => (
                    <div key={`${place.name}-${idx}`} className="flex gap-4 p-5">
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0B1F3A] font-mono text-xs font-semibold text-white">
                        {place.visitOrder || idx + 1}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <h4 className="font-display text-sm font-semibold text-[#0B1F3A]">
                              {place.name}
                            </h4>
                            <p className="text-xs text-slate-500">
                              {place.category} · {place.address} · {place.estimatedDuration}
                            </p>
                          </div>
                          <span className="font-mono text-xs font-semibold tabular-nums text-[#0B1F3A]">
                            {formatCurrency(place.estimatedCost, trip.currency)}
                          </span>
                        </div>
                        <p className="mt-2 text-xs leading-relaxed text-slate-600">
                          {place.description}
                        </p>
                        <div className="mt-2.5 flex items-center justify-between gap-2">
                          <VerificationLabel status={place.verificationStatus} />
                          {typeof place.latitude === 'number' &&
                            typeof place.longitude === 'number' && (
                              <button
                                type="button"
                                onClick={() =>
                                  onSaveFavorite({
                                    id: `${day.dayNumber}-${idx}`,
                                    name: place.name,
                                    category: place.category,
                                    address: place.address,
                                    description: place.description,
                                    lat: place.latitude!,
                                    lng: place.longitude!,
                                    verificationStatus: place.verificationStatus,
                                  })
                                }
                                className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
                              >
                                <Heart className="h-3 w-3" />
                                <span>Favorite</span>
                              </button>
                            )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ))
          )}
        </div>

        {/* Right Column: Budget Breakdown, Tips, Map */}
        <aside className="space-y-5 lg:col-span-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="font-display text-base font-semibold text-[#0B1F3A]">
              Budget Breakdown
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Estimated expenses (not guaranteed prices)
            </p>
            <dl className="mt-4 space-y-2.5 text-sm">
              {[
                { label: 'Transportation', val: displayedBudget.transportation },
                { label: 'Accommodation', val: displayedBudget.accommodation },
                { label: 'Food & Dining', val: displayedBudget.food },
                { label: 'Activities', val: displayedBudget.activities },
                { label: 'Other / Buffer', val: displayedBudget.other },
              ].map((row) => (
                <div key={row.label} className="flex justify-between">
                  <dt className="text-slate-600">{row.label}</dt>
                  <dd className="font-mono font-medium tabular-nums text-[#0B1F3A]">
                    {formatCurrency(row.val, trip.currency)}
                  </dd>
                </div>
              ))}
              <div className="flex justify-between border-t border-slate-200 pt-2.5 font-semibold">
                <dt className="text-[#0B1F3A]">Total Estimated</dt>
                <dd className="font-mono tabular-nums text-[#0B1F3A]">
                  {formatCurrency(displayedBudget.totalEstimated, trip.currency)}
                </dd>
              </div>
              <div className="flex justify-between text-xs font-medium">
                <dt className="text-slate-600">Remaining Budget</dt>
                <dd
                  className={`font-mono tabular-nums ${
                    displayedBudget.remaining < 0 ? 'text-red-600' : 'text-[#0D9488]'
                  }`}
                >
                  {formatCurrency(displayedBudget.remaining, trip.currency)}
                </dd>
              </div>
            </dl>
          </div>

          <InteractiveGoogleMap
            destinations={mapMarkers}
            routeOrigin={trip.origin}
            routeDestination={trip.destination}
            onSaveFavorite={onSaveFavorite}
            heightClass="h-[280px]"
          />

          {(draft?.tips ?? trip.tips).length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="font-display text-sm font-semibold text-[#0B1F3A]">
                Travel Recommendations
              </h3>
              <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-600">
                {(draft?.tips ?? trip.tips).map((tip, idx) => (
                  <li key={idx} className="flex gap-2">
                    <span className="font-mono text-[#0D9488]">0{idx + 1}.</span>
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>

      <ConfirmModal
        open={confirmApply}
        title="Overwrite saved itinerary?"
        description="This will replace your current saved days and budget breakdown with the revised draft in PostgreSQL."
        confirmLabel="Save Revision"
        onCancel={() => setConfirmApply(false)}
        onConfirm={async () => {
          if (draft) {
            await onApplyDraft(trip.id, draft);
            setDraft(null);
            setConfirmApply(false);
          }
        }}
      />
    </div>
  );
}

export function FavoritesPage({
  isAuthenticated,
  favorites,
  onRemove,
  onOpenOnMap,
  onNavigate,
}: {
  isAuthenticated: boolean;
  favorites: FavoritePlace[];
  onRemove: (id: string) => Promise<void>;
  onOpenOnMap: (dest: MapDestination) => void;
  onNavigate: (page: AppPage) => void;
}) {
  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-600">
          {isAuthenticated
            ? `${favorites.length} favorite destinations saved in PostgreSQL.`
            : 'Sign in to save favorite destinations permanently to your PostgreSQL account.'}
        </p>
        <button
          type="button"
          onClick={() => onNavigate('explore')}
          className="rounded-lg bg-[#0B1F3A] px-4 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8] cursor-pointer"
        >
          Explore More Places
        </button>
      </div>

      {favorites.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-16 text-center">
          <Heart className="mx-auto h-8 w-8 text-slate-300" />
          <p className="mt-3 font-display text-base font-semibold text-[#0B1F3A]">
            No favorite places saved yet
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Save destinations from Explore Places, the Interactive Map, or any generated itinerary.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {favorites.map((fav) => (
            <article
              key={fav.id}
              className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white"
            >
              <div className="h-36 overflow-hidden bg-slate-100">
                <ResilientImage
                  src={fav.imageUrl}
                  alt={fav.placeName}
                  title={fav.placeName}
                />
              </div>
              <div className="flex flex-1 flex-col p-4">
                <span className="text-xs text-slate-500">
                  {fav.category}
                  {fav.rating ? ` · ${fav.rating.toFixed(1)} ★` : ''}
                </span>
                <h3 className="mt-1 font-display text-base font-semibold text-[#0B1F3A]">
                  {fav.placeName}
                </h3>
                <p className="mt-1 text-xs text-slate-500">{fav.address}</p>
                <div className="mt-3 flex-1">
                  <VerificationLabel status={fav.verificationStatus} />
                </div>
                <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3">
                  {typeof fav.latitude === 'number' && typeof fav.longitude === 'number' && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenOnMap({
                          id: fav.id,
                          name: fav.placeName,
                          category: fav.category,
                          address: fav.address,
                          description: fav.description,
                          lat: fav.latitude!,
                          lng: fav.longitude!,
                          verificationStatus: fav.verificationStatus,
                        })
                      }
                      className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-[#0B1F3A] hover:bg-slate-50 cursor-pointer"
                    >
                      <MapPin className="h-3.5 w-3.5 text-[#0D9488]" />
                      <span>Map</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void onRemove(fav.id)}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export function SavedPlansPage({
  isAuthenticated,
  plans,
  onDelete,
  onNavigate,
}: {
  isAuthenticated: boolean;
  plans: SavedTravelPlan[];
  onDelete: (id: string) => Promise<void>;
  onNavigate: (page: AppPage) => void;
}) {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-600">
          {isAuthenticated
            ? `${plans.length} saved travel plan snapshots.`
            : 'Sign in to archive snapshots of your favorite itineraries in PostgreSQL.'}
        </p>
        <button
          type="button"
          onClick={() => onNavigate('trips')}
          className="rounded-lg bg-[#0B1F3A] px-4 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8] cursor-pointer"
        >
          View My Trips
        </button>
      </div>

      {plans.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-16 text-center">
          <Bookmark className="mx-auto h-8 w-8 text-slate-300" />
          <p className="mt-3 font-display text-base font-semibold text-[#0B1F3A]">
            No saved snapshots yet
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Open any trip and select &ldquo;Save Snapshot&rdquo; to keep a versioned copy.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">
          {plans.map((plan) => (
            <div key={plan.id} className="flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center">
              <div>
                <h3 className="font-display text-base font-semibold text-[#0B1F3A]">{plan.title}</h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  {plan.origin} → {plan.destination}
                  {plan.createdAt ? ` · Saved ${plan.createdAt.slice(0, 10)}` : ''}
                </p>
                <div className="mt-1.5">
                  <VerificationLabel status={plan.sourceMode} />
                </div>
              </div>
              <button
                type="button"
                onClick={() => void onDelete(plan.id)}
                className="self-start rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 sm:self-center cursor-pointer"
              >
                Delete
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
