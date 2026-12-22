import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import { auth, authFetch, logOut, signInWithGoogle } from './lib/firebase.ts';
import { SAMPLE_DESTINATIONS, SAMPLE_TRIPS } from './lib/demoData.ts';
import type {
  AppPage,
  ChatConversation,
  ChatMessage,
  ExtractedRequirements,
  FavoritePlace,
  MapDestination,
  SavedTravelPlan,
  Trip,
  TripStatus,
  UserPreferences,
  UserProfile,
} from './types/travel.ts';
import { GoogleMapsProvider } from './components/GoogleMapsView.tsx';
import { ToastStack, WorkspaceLayout, type ToastItem } from './components/ShellComponents.tsx';
import { LandingPage, type QuickPlanDraft } from './components/LandingPage.tsx';
import { AuthPage } from './components/AuthPages.tsx';
import { DashboardPage } from './components/DashboardPage.tsx';
import { PlanTripPage } from './components/PlanTripPage.tsx';
import { AssistantPage } from './components/AssistantPage.tsx';
import { ExplorePage, InteractiveMapPage } from './components/ExploreAndMapPages.tsx';
import {
  FavoritesPage,
  MyTripsPage,
  SavedPlansPage,
  TripDetailPage,
} from './components/TripsPages.tsx';
import {
  ArchitectureGuidePage,
  ProfilePage,
  SettingsPage,
} from './components/AccountAndGuidePages.tsx';
import { NotFoundPage } from './components/NotFoundPage.tsx';
import { OnboardingModal } from './components/OnboardingModal.tsx';

const PATH_TO_PAGE: Record<string, AppPage> = {
  '/': 'landing',
  '/home': 'landing',
  '/login': 'login',
  '/register': 'register',
  '/dashboard': 'dashboard',
  '/plan': 'plan',
  '/assistant': 'assistant',
  '/explore': 'explore',
  '/map': 'map',
  '/trips': 'trips',
  '/saved': 'saved',
  '/favorites': 'favorites',
  '/profile': 'profile',
  '/settings': 'settings',
  '/architecture': 'architecture',
};

function getInitialPage(): { page: AppPage; unknownPath?: string } {
  const path = window.location.pathname || '/';
  if (path in PATH_TO_PAGE) {
    return { page: PATH_TO_PAGE[path] };
  }
  return { page: 'not-found', unknownPath: path };
}

const DEFAULT_PREFERENCES: UserPreferences = {
  preferredCurrency: 'INR',
  defaultBudget: 15000,
  interests: ['Historical Places', 'Nature'],
  transportPreference: 'Car / Road Trip',
  accommodationPreference: 'Mid-range Hotel',
  pacePreference: 'Balanced',
  dietaryPreference: 'No Preference',
};

export default function App() {
  const [initialRoute] = useState(() => getInitialPage());
  const [activePage, setActivePage] = useState<AppPage>(initialRoute.page);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [geminiReady, setGeminiReady] = useState(true);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [preferences, setPreferences] = useState<UserPreferences>(DEFAULT_PREFERENCES);
  const [trips, setTrips] = useState<Trip[]>([]);
  const [favorites, setFavorites] = useState<FavoritePlace[]>([]);
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [savedPlans, setSavedPlans] = useState<SavedTravelPlan[]>([]);
  const [dataLoading, setDataLoading] = useState(false);

  const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null);
  const [quickPlanDraft, setQuickPlanDraft] = useState<QuickPlanDraft | null>(null);
  const [mapDestinations, setMapDestinations] = useState<MapDestination[]>(SAMPLE_DESTINATIONS);

  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [extractedReqs, setExtractedReqs] = useState<ExtractedRequirements | null>(null);
  const [chatLoading, setChatLoading] = useState(false);

  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [onboardingOpen, setOnboardingOpen] = useState(false);

  const pushToast = useCallback((message: string, type: ToastItem['type'] = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  // Listen for Google Maps quota exceeded events
  useEffect(() => {
    const handler = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handler);
    return () => window.removeEventListener('gmp-quota-exceeded', handler);
  }, []);

  // Load server health once
  useEffect(() => {
    fetch('/api/v1/health')
      .then((res) => res.json())
      .then((data) => {
        setGeminiReady(Boolean(data?.geminiReady));
      })
      .catch(() => {
        // Leave default state; API routes will report explicit status
      });
  }, []);

  const loadUserData = useCallback(async () => {
    setDataLoading(true);
    try {
      const [meRes, dashRes] = await Promise.all([
        authFetch('/api/v1/auth/me'),
        authFetch('/api/v1/dashboard'),
      ]);

      if (meRes.ok) {
        const me = await meRes.json();
        if (me.user) setProfile(me.user);
        if (me.preferences) setPreferences(me.preferences);
      }

      if (dashRes.ok) {
        const dash = await dashRes.json();
        setTrips(dash.trips ?? []);
        setFavorites(dash.favorites ?? []);
        setConversations(dash.conversations ?? []);
        setSavedPlans(dash.savedPlans ?? []);
      } else {
        const errBody = await dashRes.json().catch(() => ({}));
        pushToast(errBody.error || 'Could not load your saved travel records.', 'error');
      }
    } catch (err) {
      pushToast(
        err instanceof Error ? err.message : 'Unable to sync with PostgreSQL right now.',
        'error'
      );
    } finally {
      setDataLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthLoading(false);
      if (user) {
        void loadUserData();
        const key = `gmai_onboarded_${user.uid}`;
        if (!localStorage.getItem(key)) {
          setOnboardingOpen(true);
        }
      } else {
        setOnboardingOpen(false);
        setProfile(null);
        setPreferences(DEFAULT_PREFERENCES);
        setTrips([]);
        setFavorites([]);
        setConversations([]);
        setSavedPlans([]);
        setChatMessages([]);
        setActiveConvId(null);
        setExtractedReqs(null);
      }
    });
    return () => unsub();
  }, [loadUserData]);

  const isAuthenticated = Boolean(firebaseUser);

  const handleGoogleSignIn = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
      setActivePage('dashboard');
      pushToast('Signed in successfully.', 'success');
    } catch (err) {
      const isUnauthorized =
        (err as { code?: string })?.code === 'auth/unauthorized-domain' ||
        (err instanceof Error && err.message.includes('auth/unauthorized-domain'));
      const msg = isUnauthorized
        ? 'Firebase: Error (auth/unauthorized-domain)'
        : err instanceof Error
          ? err.message
          : 'Sign-in failed. Please try again.';
      setAuthError(msg);
      pushToast(
        isUnauthorized
          ? 'Domain not authorized in Firebase. See instructions below.'
          : msg,
        'error'
      );
      throw err;
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await logOut();
      setActivePage('landing');
      pushToast('Signed out.', 'info');
    } catch {
      pushToast('Unable to sign out right now.', 'error');
    }
  };

  const handleOpenTrip = async (trip: Trip) => {
    if (trip.isDemo || !isAuthenticated) {
      setSelectedTrip(trip);
      setActivePage('trip-detail');
      return;
    }
    try {
      const res = await authFetch(`/api/v1/trips/${trip.id}`);
      if (res.ok) {
        const data = await res.json();
        setSelectedTrip(data.trip);
      } else {
        setSelectedTrip(trip);
      }
    } catch {
      setSelectedTrip(trip);
    }
    setActivePage('trip-detail');
  };

  const handleGenerateTrip = async (payload: {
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
  }) => {
    const res = await authFetch('/api/v1/ai/generate-itinerary', {
      method: 'POST',
      body: JSON.stringify({ ...payload, saveTrip: true }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Could not generate itinerary.');
    }
    const createdTrip: Trip | null = data.trip ?? null;
    if (createdTrip) {
      setTrips((prev) => [createdTrip, ...prev]);
      setSelectedTrip(createdTrip);
      setActivePage('trip-detail');
      pushToast('Itinerary generated and saved to PostgreSQL.', 'success');
    }
    return createdTrip;
  };

  const handleDeleteTrip = async (tripId: string) => {
    const res = await authFetch(`/api/v1/trips/${tripId}`, { method: 'DELETE' });
    if (!res.ok) {
      pushToast('Could not delete trip.', 'error');
      return;
    }
    setTrips((prev) => prev.filter((t) => t.id !== tripId));
    if (selectedTrip?.id === tripId) setSelectedTrip(null);
    pushToast('Trip deleted.', 'success');
  };

  const handleDuplicateTrip = async (tripId: string) => {
    const res = await authFetch(`/api/v1/trips/${tripId}/duplicate`, { method: 'POST' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      pushToast(data.error || 'Could not duplicate trip.', 'error');
      return;
    }
    if (data.trip) {
      setTrips((prev) => [data.trip, ...prev]);
      pushToast('Trip duplicated with a new private copy.', 'success');
    }
  };

  const handleUpdateTripStatus = async (tripId: string, status: TripStatus) => {
    const res = await authFetch(`/api/v1/trips/${tripId}`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      pushToast('Could not update trip status.', 'error');
      return;
    }
    const data = await res.json();
    setTrips((prev) => prev.map((t) => (t.id === tripId ? data.trip : t)));
    if (selectedTrip?.id === tripId) setSelectedTrip(data.trip);
    pushToast(`Status updated to ${status}.`, 'success');
  };

  const handleRefineItinerary = async (tripId: string, instruction: string) => {
    const res = await authFetch('/api/v1/ai/refine-itinerary', {
      method: 'POST',
      body: JSON.stringify({ tripId, instruction }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Refinement failed.');
    pushToast('Revised draft ready. Review and confirm to overwrite.', 'info');
    return data.draft as Partial<Trip>;
  };

  const handleApplyDraft = async (tripId: string, draft: Partial<Trip>) => {
    const res = await authFetch(`/api/v1/trips/${tripId}`, {
      method: 'PUT',
      body: JSON.stringify(draft),
    });
    const data = await res.json();
    if (!res.ok) {
      pushToast(data.error || 'Unable to save revised itinerary.', 'error');
      return;
    }
    setTrips((prev) => prev.map((t) => (t.id === tripId ? data.trip : t)));
    setSelectedTrip(data.trip);
    pushToast('Revised itinerary saved to PostgreSQL.', 'success');
  };

  const handleSaveSnapshot = async (trip: Trip) => {
    const res = await authFetch('/api/v1/saved-plans', {
      method: 'POST',
      body: JSON.stringify({
        tripId: trip.id,
        title: `${trip.title} (Snapshot)`,
        origin: trip.origin,
        destination: trip.destination,
        planSnapshot: trip as unknown as Record<string, unknown>,
        sourceMode: trip.verificationSource,
      }),
    });
    if (!res.ok) {
      pushToast('Unable to save snapshot.', 'error');
      return;
    }
    const data = await res.json();
    setSavedPlans((prev) => [data.plan, ...prev]);
    pushToast('Snapshot saved to Saved Plans.', 'success');
  };

  const handleDeleteSavedPlan = async (planId: string) => {
    const res = await authFetch(`/api/v1/saved-plans/${planId}`, { method: 'DELETE' });
    if (!res.ok) {
      pushToast('Unable to delete snapshot.', 'error');
      return;
    }
    setSavedPlans((prev) => prev.filter((p) => p.id !== planId));
    pushToast('Snapshot deleted.', 'success');
  };

  const handleSaveFavorite = async (dest: MapDestination) => {
    if (!isAuthenticated) {
      pushToast('Sign in to save favorite destinations permanently.', 'info');
      setActivePage('login');
      return;
    }
    const res = await authFetch('/api/v1/favorites', {
      method: 'POST',
      body: JSON.stringify({
        placeName: dest.name,
        googlePlaceId: dest.googlePlaceId ?? null,
        category: dest.category,
        address: dest.address,
        description: dest.description,
        imageUrl: dest.imageUrl ?? null,
        latitude: dest.lat,
        longitude: dest.lng,
        rating: dest.rating ?? null,
        verificationStatus: dest.verificationStatus,
      }),
    });
    if (!res.ok) {
      pushToast('Could not save favorite.', 'error');
      return;
    }
    const data = await res.json();
    setFavorites((prev) => [data.favorite, ...prev]);
    pushToast(`Saved "${dest.name}" to Favorites.`, 'success');
  };

  const handleRemoveFavorite = async (favId: string) => {
    const res = await authFetch(`/api/v1/favorites/${favId}`, { method: 'DELETE' });
    if (!res.ok) {
      pushToast('Could not remove favorite.', 'error');
      return;
    }
    setFavorites((prev) => prev.filter((f) => f.id !== favId));
    pushToast('Removed from Favorites.', 'success');
  };

  const handleSelectConversation = async (convId: string) => {
    try {
      const res = await authFetch(`/api/v1/ai/conversations/${convId}`);
      if (!res.ok) {
        pushToast('Unable to load conversation.', 'error');
        return;
      }
      const data = await res.json();
      setActiveConvId(convId);
      setChatMessages(data.conversation?.messages ?? []);
      setExtractedReqs(data.conversation?.extractedRequirements ?? null);
      setActivePage('assistant');
    } catch {
      pushToast('Unable to load conversation.', 'error');
    }
  };

  const handleSendChatMessage = async (
    message: string,
    coords: { lat: number; lng: number } | null
  ) => {
    setChatLoading(true);
    try {
      const res = await authFetch('/api/v1/ai/chat', {
        method: 'POST',
        body: JSON.stringify({
          conversationId: activeConvId,
          message,
          coordinates: coords,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not reach AI assistant.');
      }
      setActiveConvId(data.conversationId);
      setChatMessages((prev) => [...prev, data.userMessage, data.assistantMessage]);
      if (data.extractedRequirements) {
        setExtractedReqs((prev) => ({ ...(prev ?? {}), ...data.extractedRequirements }));
      }
      // Refresh conversation list quietly
      const convRes = await authFetch('/api/v1/ai/conversations');
      if (convRes.ok) {
        const convData = await convRes.json();
        setConversations(convData.conversations ?? []);
      }
    } finally {
      setChatLoading(false);
    }
  };

  const handleSaveProfile = async (patch: {
    fullName: string;
    homeCity: string;
    phone: string;
    bio: string;
  }) => {
    const res = await authFetch('/api/v1/users/profile', {
      method: 'PUT',
      body: JSON.stringify(patch),
    });
    if (!res.ok) {
      pushToast('Could not update profile.', 'error');
      return;
    }
    const data = await res.json();
    setProfile(data.profile);
    pushToast('Profile saved.', 'success');
  };

  const handleSavePreferences = async (prefs: UserPreferences) => {
    const res = await authFetch('/api/v1/users/preferences', {
      method: 'PUT',
      body: JSON.stringify(prefs),
    });
    if (!res.ok) {
      pushToast('Could not update preferences.', 'error');
      return;
    }
    const data = await res.json();
    setPreferences(data.preferences);
    pushToast('Preferences saved.', 'success');
  };

  const handleOpenOnMap = (dest: MapDestination) => {
    setMapDestinations((prev) => {
      const exists = prev.some((d) => d.id === dest.id);
      return exists ? [dest, ...prev.filter((d) => d.id !== dest.id)] : [dest, ...prev];
    });
    setActivePage('map');
  };

  const quotaBanner = mapsQuotaExceeded ? (
    <div className="sticky top-0 z-50 border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-center text-xs text-amber-900 shadow-sm md:text-sm">
      <span>
        Google Maps Platform quota reached. If you are the app owner, visit{' '}
        <a
          href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-amber-950 underline hover:text-amber-800"
        >
          maps developer site
        </a>{' '}
        for instructions to update your account.
      </span>
    </div>
  ) : null;

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC]">
        <p className="font-display text-sm font-medium text-slate-600">Loading Google Maps AI...</p>
      </div>
    );
  }

  return (
    <GoogleMapsProvider>
      {quotaBanner}

      {activePage === 'landing' && (
        <LandingPage
          isAuthenticated={isAuthenticated}
          onNavigate={setActivePage}
          onQuickPlan={(draft) => {
            setQuickPlanDraft(draft);
            setActivePage('plan');
          }}
        />
      )}

      {(activePage === 'login' || activePage === 'register') && (
        <AuthPage
          mode={activePage}
          onGoogleSignIn={handleGoogleSignIn}
          onNavigate={setActivePage}
          busy={authBusy}
          error={authError}
        />
      )}

      {activePage !== 'landing' && activePage !== 'login' && activePage !== 'register' && (
        <WorkspaceLayout
          activePage={activePage}
          onNavigate={setActivePage}
          userProfile={profile}
          isAuthenticated={isAuthenticated}
          onSignOut={() => void handleSignOut()}
          geminiReady={geminiReady}
        >
          {activePage === 'dashboard' && (
            <DashboardPage
              isAuthenticated={isAuthenticated}
              userProfile={profile}
              trips={trips}
              favorites={favorites}
              conversations={conversations}
              loading={dataLoading}
              onNavigate={setActivePage}
              onOpenTrip={(trip) => void handleOpenTrip(trip)}
              onOpenConversation={(id) => void handleSelectConversation(id)}
            />
          )}

          {activePage === 'plan' && (
            <PlanTripPage
              key={`${quickPlanDraft?.origin ?? ''}-${quickPlanDraft?.destination ?? ''}-${quickPlanDraft?.budget ?? ''}`}
              initialDraft={quickPlanDraft}
              isAuthenticated={isAuthenticated}
              geminiReady={geminiReady}
              onGenerate={handleGenerateTrip}
              onNavigate={setActivePage}
              defaultCurrency={preferences.preferredCurrency}
            />
          )}

          {activePage === 'assistant' && (
            <AssistantPage
              isAuthenticated={isAuthenticated}
              geminiReady={geminiReady}
              conversations={conversations}
              activeConversationId={activeConvId}
              messages={chatMessages}
              extractedRequirements={extractedReqs}
              loading={chatLoading}
              onSelectConversation={(id) => void handleSelectConversation(id)}
              onNewConversation={() => {
                setActiveConvId(null);
                setChatMessages([]);
                setExtractedReqs(null);
              }}
              onSendMessage={handleSendChatMessage}
              onNavigate={setActivePage}
              onUseRequirementsForPlan={(req) => {
                setQuickPlanDraft({
                  origin: req.origin || 'Nellore',
                  destination: req.destination || 'Bengaluru',
                  durationDays: req.durationDays || 3,
                  budget: req.budget || 10000,
                });
                setActivePage('plan');
              }}
            />
          )}

          {activePage === 'explore' && (
            <ExplorePage
              onSaveFavorite={(dest) => void handleSaveFavorite(dest)}
              onOpenOnMap={handleOpenOnMap}
            />
          )}

          {activePage === 'map' && (
            <InteractiveMapPage
              initialDestinations={mapDestinations}
              onSaveFavorite={(dest) => void handleSaveFavorite(dest)}
            />
          )}

          {activePage === 'trips' && (
            <MyTripsPage
              isAuthenticated={isAuthenticated}
              trips={trips}
              loading={dataLoading}
              onOpenTrip={(trip) => void handleOpenTrip(trip)}
              onDuplicateTrip={handleDuplicateTrip}
              onDeleteTrip={handleDeleteTrip}
              onNavigate={setActivePage}
            />
          )}

          {activePage === 'trip-detail' && (
            <TripDetailPage
              trip={selectedTrip ?? SAMPLE_TRIPS[0]}
              isAuthenticated={isAuthenticated}
              onBack={() => setActivePage('trips')}
              onUpdateStatus={handleUpdateTripStatus}
              onRefine={handleRefineItinerary}
              onApplyDraft={handleApplyDraft}
              onDuplicateTrip={handleDuplicateTrip}
              onSaveSnapshot={handleSaveSnapshot}
              onSaveFavorite={(dest) => void handleSaveFavorite(dest)}
            />
          )}

          {activePage === 'favorites' && (
            <FavoritesPage
              isAuthenticated={isAuthenticated}
              favorites={favorites}
              onRemove={handleRemoveFavorite}
              onOpenOnMap={handleOpenOnMap}
              onNavigate={setActivePage}
            />
          )}

          {activePage === 'saved' && (
            <SavedPlansPage
              isAuthenticated={isAuthenticated}
              plans={savedPlans}
              onDelete={handleDeleteSavedPlan}
              onNavigate={setActivePage}
            />
          )}

          {activePage === 'profile' && (
            <ProfilePage
              key={profile?.updatedAt ?? profile?.id ?? 'guest'}
              isAuthenticated={isAuthenticated}
              profile={profile}
              onSave={handleSaveProfile}
            />
          )}

          {activePage === 'settings' && (
            <SettingsPage
              key={preferences.preferredCurrency + preferences.defaultBudget}
              isAuthenticated={isAuthenticated}
              preferences={preferences}
              onSave={handleSavePreferences}
            />
          )}

          {activePage === 'architecture' && <ArchitectureGuidePage />}

          {activePage === 'not-found' && (
            <NotFoundPage requestedPath={initialRoute.unknownPath} onNavigate={setActivePage} />
          )}
        </WorkspaceLayout>
      )}

      <OnboardingModal
        open={onboardingOpen && isAuthenticated}
        initialPreferences={preferences}
        onSkip={() => {
          if (firebaseUser) localStorage.setItem(`gmai_onboarded_${firebaseUser.uid}`, '1');
          setOnboardingOpen(false);
        }}
        onSave={async (prefs, homeCity) => {
          await handleSavePreferences(prefs);
          if (homeCity && profile) {
            await handleSaveProfile({
              fullName: profile.fullName,
              homeCity,
              phone: profile.phone,
              bio: profile.bio,
            });
          }
          if (firebaseUser) localStorage.setItem(`gmai_onboarded_${firebaseUser.uid}`, '1');
          setOnboardingOpen(false);
        }}
      />

      <ToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </GoogleMapsProvider>
  );
}
