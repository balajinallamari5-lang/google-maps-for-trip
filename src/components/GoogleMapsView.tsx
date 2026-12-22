import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { MapPin, Navigation, Heart, CheckCircle2, AlertCircle } from 'lucide-react';
import type { MapDestination } from '../types/travel.ts';
import { VerificationLabel } from './ShellComponents.tsx';

export const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) ?? '';

export function isMapsQuotaError(err: unknown): boolean {
  const msg = String(err ?? '');
  return (
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('OverQuotaMapError') ||
    msg.includes('429')
  );
}

interface RouteOverlayProps {
  origin: string;
  destination: string;
  travelMode: 'DRIVING' | 'WALKING';
  onRouteInfo?: (info: { distanceText: string; durationText: string; error?: string } | null) => void;
}

function RoutePolylineController({
  origin,
  destination,
  travelMode,
  onRouteInfo,
}: RouteOverlayProps) {
  const map = useMap();
  const routesLibrary = useMapsLibrary('routes');
  const coreLibrary = useMapsLibrary('core');

  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const markersRef = useRef<google.maps.marker.AdvancedMarkerElement[]>([]);
  const inFlightRef = useRef<{ key: string; promise: Promise<void> } | null>(null);
  const lastFetchedKeyRef = useRef<string>('');
  const onRouteInfoRef = useRef(onRouteInfo);

  useEffect(() => {
    onRouteInfoRef.current = onRouteInfo;
  });

  const cleanOrigin = origin.trim();
  const cleanDestination = destination.trim();
  const requestKey =
    cleanOrigin && cleanDestination ? `${cleanOrigin}|${cleanDestination}|${travelMode}` : '';

  useEffect(() => {
    if (!map || !routesLibrary || !coreLibrary) return;

    const clearOverlays = () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      markersRef.current.forEach((m) => {
        m.map = null;
      });
      markersRef.current = [];
    };

    if (!requestKey) {
      clearOverlays();
      lastFetchedKeyRef.current = '';
      onRouteInfoRef.current?.(null);
      return;
    }

    if (lastFetchedKeyRef.current === requestKey) {
      return;
    }

    let cancelled = false;

    const run = async () => {
      try {
        // Modern Routes API via Route.computeRoutes() (replaces deprecated DirectionsService)
        const result = await routesLibrary.Route.computeRoutes({
          origin: cleanOrigin,
          destination: cleanDestination,
          travelMode: travelMode as google.maps.TravelMode,
          fields: ['path', 'distanceMeters', 'durationMillis'],
        });

        if (cancelled) return;
        lastFetchedKeyRef.current = requestKey;
        clearOverlays();

        const route = result?.routes?.[0];
        if (!route) {
          onRouteInfoRef.current?.({
            distanceText: '',
            durationText: '',
            error: 'No route was returned for those locations.',
          });
          return;
        }

        const polylines = route.createPolylines({
          polylineOptions: {
            strokeColor: '#1D4ED8',
            strokeOpacity: 0.9,
            strokeWeight: 5,
          },
        });
        polylines.forEach((pl) => pl.setMap(map));
        polylinesRef.current = polylines;

        const waypointMarkers = await route.createWaypointAdvancedMarkers();
        if (!cancelled) {
          waypointMarkers.forEach((mk) => {
            mk.map = map;
          });
          markersRef.current = waypointMarkers;
        }

        if (route.path && route.path.length > 0) {
          const bounds = new coreLibrary.LatLngBounds();
          route.path.forEach((pt) => bounds.extend(pt));
          map.fitBounds(bounds, 48);
        }

        const km =
          typeof route.distanceMeters === 'number'
            ? `${(route.distanceMeters / 1000).toFixed(1)} km`
            : 'Unavailable';
        let durationText = 'Unavailable';
        if (typeof route.durationMillis === 'number') {
          const totalMins = Math.round(route.durationMillis / 60000);
          const hrs = Math.floor(totalMins / 60);
          const mins = totalMins % 60;
          durationText = hrs > 0 ? `${hrs} hr ${mins} min` : `${mins} min`;
        }

        onRouteInfoRef.current?.({ distanceText: km, durationText });
      } catch (err) {
        if (cancelled) return;
        lastFetchedKeyRef.current = requestKey;
        if (isMapsQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        onRouteInfoRef.current?.({
          distanceText: '',
          durationText: '',
          error: 'Unable to calculate a live route right now. Check the locations or try again.',
        });
      }
    };

    if (!inFlightRef.current || inFlightRef.current.key !== requestKey) {
      inFlightRef.current = { key: requestKey, promise: run() };
    }

    return () => {
      cancelled = true;
    };
  }, [map, routesLibrary, coreLibrary, requestKey, cleanOrigin, cleanDestination, travelMode]);

  return null;
}

function BoundsFitter({ places }: { places: MapDestination[] }) {
  const map = useMap();
  const coreLibrary = useMapsLibrary('core');
  const fitKey = places.map((p) => `${p.id}:${p.lat.toFixed(3)},${p.lng.toFixed(3)}`).join('|');

  useEffect(() => {
    if (!map || !coreLibrary || places.length === 0) return;
    if (places.length === 1) {
      map.panTo({ lat: places[0].lat, lng: places[0].lng });
      map.setZoom(12);
      return;
    }
    const bounds = new coreLibrary.LatLngBounds();
    places.forEach((p) => bounds.extend({ lat: p.lat, lng: p.lng }));
    map.fitBounds(bounds, 56);
  }, [map, coreLibrary, fitKey, places]);

  return null;
}

interface PlacesSearchBridgeProps {
  query: string;
  triggerCount: number;
  onResults: (places: MapDestination[], error?: string) => void;
  onLoading: (loading: boolean) => void;
}

function PlacesSearchController({
  query,
  triggerCount,
  onResults,
  onLoading,
}: PlacesSearchBridgeProps) {
  const placesLibrary = useMapsLibrary('places');
  const onResultsRef = useRef(onResults);
  const onLoadingRef = useRef(onLoading);
  const lastTriggerRef = useRef(0);

  useEffect(() => {
    onResultsRef.current = onResults;
    onLoadingRef.current = onLoading;
  });

  useEffect(() => {
    if (!placesLibrary || !query.trim() || triggerCount === 0) return;
    if (lastTriggerRef.current === triggerCount) return;
    lastTriggerRef.current = triggerCount;

    let cancelled = false;
    onLoadingRef.current(true);

    placesLibrary.Place.searchByText({
      textQuery: query.trim(),
      fields: ['id', 'displayName', 'formattedAddress', 'location', 'rating', 'primaryTypeDisplayName'],
      maxResultCount: 12,
    })
      .then((res) => {
        if (cancelled) return;
        const mapped: MapDestination[] = (res?.places ?? [])
          .filter((p) => p.location)
          .map((p) => {
            const loc = p.location!.toJSON();
            return {
              id: p.id || `${loc.lat}-${loc.lng}`,
              googlePlaceId: p.id,
              name: p.displayName || 'Unnamed place',
              category: p.primaryTypeDisplayName || 'Point of Interest',
              address: p.formattedAddress || 'Address unavailable',
              description: 'Live geographical result retrieved from Google Maps Platform.',
              lat: loc.lat,
              lng: loc.lng,
              rating: typeof p.rating === 'number' ? p.rating : undefined,
              verificationStatus: 'verified_maps',
            };
          });
        onResultsRef.current(mapped);
      })
      .catch((err) => {
        if (cancelled) return;
        if (isMapsQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        onResultsRef.current([], 'Unable to search live places right now. Please try again.');
      })
      .finally(() => {
        if (!cancelled) onLoadingRef.current(false);
      });

    return () => {
      cancelled = true;
    };
  }, [placesLibrary, query, triggerCount]);

  return null;
}

export function GoogleMapsProvider({ children }: { children: React.ReactNode }) {
  if (!MAPS_API_KEY) {
    return <>{children}</>;
  }
  return (
    <APIProvider apiKey={MAPS_API_KEY} language="en" region="IN">
      {children}
    </APIProvider>
  );
}

export function InteractiveGoogleMap({
  destinations,
  selectedId,
  onSelect,
  onSaveFavorite,
  routeOrigin,
  routeDestination,
  travelMode = 'DRIVING',
  onRouteInfo,
  searchQuery,
  searchTrigger,
  onSearchResults,
  onSearchLoading,
  heightClass = 'h-[520px]',
}: {
  destinations: MapDestination[];
  selectedId?: string | null;
  onSelect?: (dest: MapDestination | null) => void;
  onSaveFavorite?: (dest: MapDestination) => void;
  routeOrigin?: string;
  routeDestination?: string;
  travelMode?: 'DRIVING' | 'WALKING';
  onRouteInfo?: (info: { distanceText: string; durationText: string; error?: string } | null) => void;
  searchQuery?: string;
  searchTrigger?: number;
  onSearchResults?: (places: MapDestination[], error?: string) => void;
  onSearchLoading?: (loading: boolean) => void;
  heightClass?: string;
}) {
  const [internalSelected, setInternalSelected] = useState<string | null>(null);
  const activeId = selectedId !== undefined ? selectedId : internalSelected;

  const selectedPlace = useMemo(
    () => destinations.find((d) => d.id === activeId) ?? null,
    [destinations, activeId]
  );

  const defaultCenter = useMemo(() => {
    if (destinations.length > 0) {
      return { lat: destinations[0].lat, lng: destinations[0].lng };
    }
    return { lat: 12.9716, lng: 77.5946 };
  }, [destinations]);

  if (!MAPS_API_KEY) {
    return (
      <div
        className={`flex ${heightClass} w-full flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-100 p-8 text-center`}
      >
        <AlertCircle className="mb-3 h-8 w-8 text-amber-600" />
        <h3 className="font-display text-base font-semibold text-[#0B1F3A]">
          Google Maps API key not configured
        </h3>
        <p className="mt-2 max-w-md text-sm text-slate-600">
          Add VITE_GOOGLE_MAPS_API_KEY in Settings to activate interactive Google Maps, live place
          search, and Routes API calculation. Showing sample destination cards alongside.
        </p>
      </div>
    );
  }

  return (
    <div className={`relative w-full overflow-hidden rounded-xl border border-slate-200 ${heightClass}`}>
      <GoogleMap
        defaultCenter={defaultCenter}
        defaultZoom={7}
        mapId="DEMO_MAP_ID"
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        gestureHandling="greedy"
        streetViewControl={false}
        mapTypeControl={false}
        style={{ width: '100%', height: '100%' }}
      >
        {!routeOrigin && !routeDestination && <BoundsFitter places={destinations} />}

        {routeOrigin && routeDestination && (
          <RoutePolylineController
            origin={routeOrigin}
            destination={routeDestination}
            travelMode={travelMode}
            onRouteInfo={onRouteInfo}
          />
        )}

        {searchQuery !== undefined &&
          searchTrigger !== undefined &&
          onSearchResults &&
          onSearchLoading && (
            <PlacesSearchController
              query={searchQuery}
              triggerCount={searchTrigger}
              onResults={onSearchResults}
              onLoading={onSearchLoading}
            />
          )}

        {destinations.map((dest) => {
          const isSelected = dest.id === activeId;
          const pinBg =
            dest.verificationStatus === 'verified_maps'
              ? '#0D9488'
              : dest.verificationStatus === 'demo_sample'
                ? '#D97706'
                : '#1D4ED8';
          return (
            <AdvancedMarker
              key={dest.id}
              position={{ lat: dest.lat, lng: dest.lng }}
              title={dest.name}
              onClick={() => {
                setInternalSelected(dest.id);
                onSelect?.(dest);
              }}
            >
              <Pin
                background={isSelected ? '#0B1F3A' : pinBg}
                borderColor="#FFFFFF"
                glyphColor="#FFFFFF"
                scale={isSelected ? 1.2 : 1}
              />
            </AdvancedMarker>
          );
        })}

        {selectedPlace && (
          <InfoWindow
            position={{ lat: selectedPlace.lat, lng: selectedPlace.lng }}
            onCloseClick={() => {
              setInternalSelected(null);
              onSelect?.(null);
            }}
          >
            <div className="max-w-[240px] p-1 text-[#0B1F3A]">
              <p className="font-display text-sm font-semibold">{selectedPlace.name}</p>
              <p className="mt-0.5 text-xs text-slate-600">{selectedPlace.address}</p>
              <div className="mt-1.5 flex items-center justify-between gap-2 text-xs">
                <span className="text-slate-500">
                  {selectedPlace.category}
                  {selectedPlace.rating ? ` · ${selectedPlace.rating.toFixed(1)} ★` : ''}
                </span>
              </div>
              <div className="mt-2">
                <VerificationLabel status={selectedPlace.verificationStatus} />
              </div>
              {onSaveFavorite && (
                <button
                  type="button"
                  onClick={() => onSaveFavorite(selectedPlace)}
                  className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-md bg-[#0B1F3A] px-2.5 py-1.5 text-xs font-medium text-white hover:bg-[#1D4ED8] cursor-pointer"
                >
                  <Heart className="h-3 w-3" />
                  <span>Save to Favorites</span>
                </button>
              )}
            </div>
          </InfoWindow>
        )}
      </GoogleMap>

      <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 bg-white/95 px-3 py-1.5 text-[11px] font-medium text-slate-700 shadow-sm">
        <span className="inline-flex items-center gap-1.5">
          <CheckCircle2 className="h-3 w-3 text-[#0D9488]" />
          Verified via Google Maps
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Navigation className="h-3 w-3 text-[#1D4ED8]" />
          AI suggestion
        </span>
        <span className="inline-flex items-center gap-1.5">
          <MapPin className="h-3 w-3 text-amber-600" />
          Sample marker
        </span>
      </div>
    </div>
  );
}

export function LivePlacesSearchBridge({
  query,
  triggerCount,
  onResults,
  onLoading,
}: PlacesSearchBridgeProps) {
  if (!MAPS_API_KEY) return null;
  return (
    <PlacesSearchController
      query={query}
      triggerCount={triggerCount}
      onResults={onResults}
      onLoading={onLoading}
    />
  );
}
