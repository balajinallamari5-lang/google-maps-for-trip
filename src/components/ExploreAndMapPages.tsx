import { useState } from 'react';
import { Heart, Loader2, MapPin, Navigation, Search } from 'lucide-react';
import type { MapDestination } from '../types/travel.ts';
import { SAMPLE_DESTINATIONS } from '../lib/demoData.ts';
import { InteractiveGoogleMap, MAPS_API_KEY } from './GoogleMapsView.tsx';
import { ResilientImage, VerificationLabel } from './ShellComponents.tsx';

const EXPLORE_CATEGORIES = [
  'All',
  'Historical',
  'Nature',
  'Adventure',
  'Family Attractions',
  'Restaurants',
];

export function ExplorePage({
  onSaveFavorite,
  onOpenOnMap,
}: {
  onSaveFavorite: (dest: MapDestination) => void;
  onOpenOnMap: (dest: MapDestination) => void;
}) {
  const [query, setQuery] = useState('Historical places and nature in Bengaluru');
  const [activeCategory, setActiveCategory] = useState('All');
  const [liveResults, setLiveResults] = useState<MapDestination[]>([]);
  const [searchTrigger, setSearchTrigger] = useState(0);
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runSearch = (e?: React.FormEvent, customQuery?: string) => {
    e?.preventDefault();
    const q = (customQuery ?? query).trim();
    if (!q) return;
    setError(null);
    if (!MAPS_API_KEY) {
      setError('Google Maps API key is not configured. Showing sample destinations below.');
      return;
    }
    setSubmittedQuery(q);
    setSearchTrigger((c) => c + 1);
  };

  const showingLive = liveResults.length > 0;
  const displayed = showingLive
    ? liveResults
    : SAMPLE_DESTINATIONS.filter(
        (d) =>
          activeCategory === 'All' ||
          d.category.toLowerCase().includes(activeCategory.toLowerCase())
      );

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <form onSubmit={(e) => runSearch(e)} className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search destinations, attractions, or restaurants via Google Maps..."
              className="w-full rounded-lg border border-slate-200 py-2.5 pr-4 pl-10 text-sm focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0B1F3A] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1D4ED8] disabled:opacity-60 whitespace-nowrap cursor-pointer"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            <span>Search Live Places</span>
          </button>
        </form>

        <div className="mt-4 flex flex-wrap gap-2">
          {EXPLORE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setActiveCategory(cat);
                if (cat !== 'All' && showingLive) {
                  const refined = `${cat} in ${query.split(' in ').pop() || 'Bengaluru'}`;
                  setQuery(refined);
                  runSearch(undefined, refined);
                }
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                activeCategory === cat
                  ? 'bg-[#1D4ED8] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-[#0B1F3A]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {error && (
          <p className="mt-3 text-xs font-medium text-amber-700">{error}</p>
        )}
      </div>

      {/* Live Map Bridge + Preview */}
      <InteractiveGoogleMap
        destinations={displayed}
        onSaveFavorite={onSaveFavorite}
        searchQuery={submittedQuery}
        searchTrigger={searchTrigger}
        onSearchResults={(results, err) => {
          setLiveResults(results);
          if (err) setError(err);
          else if (results.length === 0) setError('No places found for that query. Try a broader city name.');
        }}
        onSearchLoading={setLoading}
        heightClass="h-[340px]"
      />

      {/* Results Header */}
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-600">
          {showingLive
            ? `${liveResults.length} live Google Maps results`
            : 'Featured sample destinations — run a search above for live Google Maps places'}
        </p>
        {showingLive && (
          <button
            type="button"
            onClick={() => {
              setLiveResults([]);
              setSubmittedQuery('');
            }}
            className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
          >
            Reset to samples
          </button>
        )}
      </div>

      {/* Destination Cards */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {displayed.map((dest) => (
          <article
            key={dest.id}
            className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white"
          >
            <div className="h-44 w-full overflow-hidden bg-slate-100">
              <ResilientImage
                src={dest.imageUrl}
                alt={dest.name}
                title={dest.name}
                className="h-full w-full object-cover"
              />
            </div>

            <div className="flex flex-1 flex-col p-5">
              <div className="text-xs text-slate-500">
                {dest.category}
                {dest.rating ? ` · ${dest.rating.toFixed(1)} ★` : ''}
              </div>
              <h3 className="mt-1 font-display text-base font-semibold text-[#0B1F3A]">
                {dest.name}
              </h3>
              <p className="mt-1 text-xs text-slate-500">{dest.address}</p>
              <p className="mt-2 line-clamp-2 flex-1 text-xs leading-relaxed text-slate-600">
                {dest.description}
              </p>

              <div className="mt-4">
                <VerificationLabel status={dest.verificationStatus} />
              </div>

              <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => onOpenOnMap(dest)}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-[#0B1F3A] hover:bg-slate-50 cursor-pointer"
                >
                  <MapPin className="h-3.5 w-3.5 text-[#0D9488]" />
                  <span>View on Map</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSaveFavorite(dest)}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#0B1F3A] px-3 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8] cursor-pointer"
                >
                  <Heart className="h-3.5 w-3.5" />
                  <span>Favorite</span>
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export function InteractiveMapPage({
  initialDestinations,
  onSaveFavorite,
}: {
  initialDestinations: MapDestination[];
  onSaveFavorite: (dest: MapDestination) => void;
}) {
  const [originInput, setOriginInput] = useState('Nellore, Andhra Pradesh');
  const [destInput, setDestInput] = useState('Bengaluru, Karnataka');
  const [activeOrigin, setActiveOrigin] = useState('');
  const [activeDest, setActiveDest] = useState('');
  const [travelMode, setTravelMode] = useState<'DRIVING' | 'WALKING'>('DRIVING');
  const [routeInfo, setRouteInfo] = useState<{
    distanceText: string;
    durationText: string;
    error?: string;
  } | null>(null);
  const [selected, setSelected] = useState<MapDestination | null>(initialDestinations[0] ?? null);

  const handleComputeRoute = (e: React.FormEvent) => {
    e.preventDefault();
    setRouteInfo(null);
    setActiveOrigin(originInput.trim());
    setActiveDest(destInput.trim());
  };

  const clearRoute = () => {
    setActiveOrigin('');
    setActiveDest('');
    setRouteInfo(null);
  };

  return (
    <div className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-12">
      <div className="space-y-5 lg:col-span-4">
        <form
          onSubmit={handleComputeRoute}
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-5"
        >
          <div className="flex items-center gap-2">
            <Navigation className="h-4 w-4 text-[#1D4ED8]" />
            <h2 className="font-display text-base font-semibold text-[#0B1F3A]">Route Planner</h2>
          </div>
          <p className="text-xs text-slate-500">
            Calculates real road trip paths, distance, and duration via the Google Maps Routes API.
          </p>

          <div>
            <label htmlFor="map-origin" className="block text-xs font-medium text-slate-600">
              Origin
            </label>
            <input
              id="map-origin"
              value={originInput}
              onChange={(e) => setOriginInput(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            />
          </div>

          <div>
            <label htmlFor="map-dest" className="block text-xs font-medium text-slate-600">
              Destination
            </label>
            <input
              id="map-dest"
              value={destInput}
              onChange={(e) => setDestInput(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            />
          </div>

          <div className="flex gap-2">
            {(['DRIVING', 'WALKING'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setTravelMode(mode)}
                className={`flex-1 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  travelMode === mode
                    ? 'bg-[#0B1F3A] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {mode === 'DRIVING' ? 'Drive' : 'Walk'}
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-medium text-white hover:bg-[#1E40AF] cursor-pointer"
            >
              Show Route
            </button>
            {(activeOrigin || activeDest) && (
              <button
                type="button"
                onClick={clearRoute}
                className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>

          {routeInfo && (
            <div className="border-t border-slate-100 pt-3">
              {routeInfo.error ? (
                <p className="text-xs text-red-700">{routeInfo.error}</p>
              ) : (
                <div className="space-y-1.5">
                  <VerificationLabel status="verified_maps" />
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600">Distance</span>
                    <span className="font-mono font-semibold tabular-nums text-[#0B1F3A]">
                      {routeInfo.distanceText}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600">Estimated Duration</span>
                    <span className="font-mono font-semibold tabular-nums text-[#0B1F3A]">
                      {routeInfo.durationText}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}
        </form>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="font-display text-sm font-semibold text-[#0B1F3A]">Markers on Map</h3>
          <div className="clean-scroll mt-3 max-h-72 space-y-2 overflow-y-auto">
            {initialDestinations.map((dest) => (
              <button
                key={dest.id}
                type="button"
                onClick={() => setSelected(dest)}
                className={`block w-full rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                  selected?.id === dest.id
                    ? 'border-[#1D4ED8] bg-[#1D4ED8]/5'
                    : 'border-slate-100 hover:bg-slate-50'
                }`}
              >
                <p className="text-xs font-semibold text-[#0B1F3A]">{dest.name}</p>
                <p className="mt-0.5 truncate text-[11px] text-slate-500">{dest.address}</p>
                <div className="mt-1.5">
                  <VerificationLabel status={dest.verificationStatus} />
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="lg:col-span-8">
        <InteractiveGoogleMap
          destinations={initialDestinations}
          selectedId={selected?.id ?? null}
          onSelect={setSelected}
          onSaveFavorite={onSaveFavorite}
          routeOrigin={activeOrigin}
          routeDestination={activeDest}
          travelMode={travelMode}
          onRouteInfo={setRouteInfo}
          heightClass="h-[640px]"
        />
      </div>
    </div>
  );
}
