import React, { useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  Compass,
  Heart,
  Home,
  LayoutDashboard,
  Layers,
  LogOut,
  Map as MapIcon,
  MapPin,
  Menu,
  MessageSquare,
  Route,
  Settings,
  Sparkles,
  User as UserIcon,
  X,
  AlertCircle,
  Info,
} from 'lucide-react';
import type { AppPage, UserProfile, VerificationStatus } from '../types/travel.ts';

export interface ToastItem {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

export function VerificationLabel({
  status,
  className = '',
}: {
  status: VerificationStatus;
  className?: string;
}) {
  if (status === 'verified_maps') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 text-xs font-medium text-[#0D9488] ${className}`}
      >
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
        <span>Verified via Google Maps</span>
      </span>
    );
  }
  if (status === 'demo_sample') {
    return (
      <span className={`inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 ${className}`}>
        <Info className="h-3.5 w-3.5 shrink-0" />
        <span>Sample data</span>
      </span>
    );
  }
  if (status === 'unverified') {
    return (
      <span className={`inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 ${className}`}>
        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
        <span>Unverified</span>
      </span>
    );
  }
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium text-[#1D4ED8] ${className}`}>
      <Sparkles className="h-3.5 w-3.5 shrink-0" />
      <span>AI suggestion</span>
    </span>
  );
}

export function ResilientImage({
  src,
  alt,
  title,
  className = 'w-full h-full object-cover',
}: {
  src?: string | null;
  alt: string;
  title?: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#0B1F3A] via-[#132D52] to-[#0D9488] p-6 text-center text-white">
        <MapPin className="mb-2 h-7 w-7 opacity-80" />
        <span className="font-display text-sm font-semibold">{title || alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  destructive = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1F3A]/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <h3 className="font-display text-lg font-semibold text-[#0B1F3A]">{title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">{description}</p>
        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`rounded-lg px-4 py-2 text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0 ${
              destructive ? 'bg-red-600 hover:bg-red-700' : 'bg-[#1D4ED8] hover:bg-[#1E40AF]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function ToastStack({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;
  return (
    <div className="fixed right-5 bottom-5 z-50 flex flex-col gap-2">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`flex min-w-[260px] max-w-sm items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm shadow-lg ${
            toast.type === 'error'
              ? 'border-red-200 bg-white text-red-800'
              : toast.type === 'success'
                ? 'border-teal-200 bg-white text-[#0B1F3A]'
                : 'border-slate-200 bg-white text-[#0B1F3A]'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {toast.type === 'success' && <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0D9488]" />}
            {toast.type === 'error' && <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />}
            {toast.type === 'info' && <Info className="h-4 w-4 shrink-0 text-[#1D4ED8]" />}
            <span>{toast.message}</span>
          </div>
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            aria-label="Dismiss notification"
            className="text-slate-400 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}

export function LandingNavbar({
  onNavigate,
  isAuthenticated,
}: {
  onNavigate: (page: AppPage) => void;
  isAuthenticated: boolean;
}) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-6">
        <button
          type="button"
          onClick={() => onNavigate('landing')}
          className="font-display text-lg font-bold tracking-tight text-[#0B1F3A] whitespace-nowrap shrink-0 cursor-pointer"
        >
          Google Maps AI
        </button>

        <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="transition-colors hover:text-[#0B1F3A] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Dashboard
          </button>
          <button
            type="button"
            onClick={() => onNavigate('plan')}
            className="transition-colors hover:text-[#0B1F3A] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Plan Trip
          </button>
          <button
            type="button"
            onClick={() => onNavigate('explore')}
            className="transition-colors hover:text-[#0B1F3A] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Explore
          </button>
          <button
            type="button"
            onClick={() => onNavigate('map')}
            className="transition-colors hover:text-[#0B1F3A] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Map
          </button>
          <button
            type="button"
            onClick={() => onNavigate('assistant')}
            className="transition-colors hover:text-[#0B1F3A] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Assistant
          </button>
        </nav>

        <button
          type="button"
          onClick={() => onNavigate(isAuthenticated ? 'plan' : 'login')}
          className="rounded-lg bg-[#0B1F3A] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1D4ED8] whitespace-nowrap shrink-0 cursor-pointer"
        >
          {isAuthenticated ? 'Start Planning' : 'Sign In'}
        </button>
      </div>
    </header>
  );
}

const SIDEBAR_GROUPS: Array<{
  label: string;
  items: Array<{ id: AppPage; label: string; icon: React.ComponentType<{ className?: string }> }>;
}> = [
  {
    label: 'Workspace',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'plan', label: 'Plan a Trip', icon: Route },
      { id: 'assistant', label: 'AI Assistant', icon: MessageSquare },
      { id: 'trips', label: 'My Trips', icon: Compass },
    ],
  },
  {
    label: 'Discover',
    items: [
      { id: 'explore', label: 'Explore Places', icon: MapPin },
      { id: 'map', label: 'Interactive Map', icon: MapIcon },
      { id: 'saved', label: 'Saved Plans', icon: Bookmark },
      { id: 'favorites', label: 'Favorites', icon: Heart },
    ],
  },
  {
    label: 'Account',
    items: [
      { id: 'profile', label: 'Profile', icon: UserIcon },
      { id: 'settings', label: 'Settings', icon: Settings },
      { id: 'architecture', label: 'Project Guide', icon: Layers },
      { id: 'landing', label: 'Home', icon: Home },
    ],
  },
];

const PAGE_TITLES: Record<AppPage, string> = {
  landing: 'Home',
  login: 'Sign In',
  register: 'Create Account',
  dashboard: 'Dashboard',
  plan: 'Plan a Trip',
  assistant: 'AI Travel Assistant',
  explore: 'Explore Places',
  map: 'Interactive Map',
  trips: 'My Trips',
  'trip-detail': 'Trip Itinerary',
  saved: 'Saved Plans',
  favorites: 'Favorite Places',
  profile: 'Profile',
  settings: 'Settings',
  architecture: 'Project Architecture & Stack',
  'not-found': 'Page Not Found',
};

export function WorkspaceLayout({
  activePage,
  onNavigate,
  userProfile,
  isAuthenticated,
  onSignOut,
  geminiReady,
  children,
}: {
  activePage: AppPage;
  onNavigate: (page: AppPage) => void;
  userProfile: UserProfile | null;
  isAuthenticated: boolean;
  onSignOut: () => void;
  geminiReady: boolean;
  children: React.ReactNode;
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navContent = (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
          <button
            type="button"
            onClick={() => {
              onNavigate('landing');
              setMobileMenuOpen(false);
            }}
            className="font-display text-base font-bold tracking-tight text-[#0B1F3A] whitespace-nowrap cursor-pointer"
          >
            Google Maps AI
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-md p-1 text-slate-500 hover:bg-slate-100 lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="clean-scroll space-y-6 overflow-y-auto p-4">
          {SIDEBAR_GROUPS.map((group) => (
            <div key={group.label}>
              <div className="mb-2 px-3 text-xs font-medium text-slate-400">{group.label}</div>
              <ul className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active =
                    activePage === item.id || (activePage === 'trip-detail' && item.id === 'trips');
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => {
                          onNavigate(item.id);
                          setMobileMenuOpen(false);
                        }}
                        className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? 'bg-[#0B1F3A] text-white'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-[#0B1F3A]'
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span>{item.label}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className="border-t border-slate-200 p-4">
        {isAuthenticated ? (
          <div className="space-y-3">
            <div className="flex items-center gap-3 px-1">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1D4ED8]/10 font-display text-sm font-semibold text-[#1D4ED8]">
                {(userProfile?.fullName || userProfile?.email || 'T')[0].toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-[#0B1F3A]">
                  {userProfile?.fullName || 'Traveler'}
                </p>
                <p className="truncate text-xs text-slate-500">{userProfile?.email}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <p className="px-1 text-xs leading-relaxed text-slate-500">
              Browsing sample preview. Sign in to save trips to PostgreSQL and use Gemini AI.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="w-full rounded-lg bg-[#1D4ED8] px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1E40AF] cursor-pointer"
            >
              Sign In
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] text-[#0B1F3A]">
      {/* Desktop sidebar */}
      <aside className="hidden w-60 shrink-0 border-r border-slate-200 bg-white lg:block lg:sticky lg:top-0 lg:h-screen">
        {navContent}
      </aside>

      {/* Mobile drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#0B1F3A]/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] bg-white shadow-xl">{navContent}</aside>
        </div>
      )}

      {/* Main content area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-5 backdrop-blur-sm lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-md p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="truncate font-display text-lg font-semibold text-[#0B1F3A]">
              {PAGE_TITLES[activePage]}
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {!geminiReady && (
              <span className="hidden text-xs font-medium text-amber-700 sm:inline">
                Sample Mode · Gemini key not set
              </span>
            )}
            <button
              type="button"
              onClick={() => onNavigate(activePage === 'plan' ? 'assistant' : 'plan')}
              className="rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1E40AF] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {activePage === 'plan' ? 'Ask AI Assistant' : 'New Trip'}
            </button>
          </div>
        </header>

        <main className="flex-1 p-5 lg:p-8">{children}</main>
      </div>
    </div>
  );
}

export function AppFooter({ onNavigate }: { onNavigate: (page: AppPage) => void }) {
  return (
    <footer className="border-t border-slate-200 bg-[#0B1F3A] text-slate-300">
      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-14 md:grid-cols-4">
        <div className="md:col-span-2">
          <p className="font-display text-lg font-bold text-white">Google Maps AI</p>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-400">
            Plan Smarter. Explore Further. Travel Better. An intelligent agent-based travel
            planning and road trip recommendation system built with Google Gemini, Google Maps
            Platform, React, Express, and PostgreSQL, with a companion FastAPI and Google ADK
            service blueprint.
          </p>
        </div>

        <div>
          <p className="font-display text-sm font-semibold text-white">Explore</p>
          <ul className="mt-3 space-y-2 text-sm text-slate-400">
            <li>
              <button type="button" onClick={() => onNavigate('plan')} className="hover:text-white cursor-pointer">
                Plan a Trip
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('assistant')} className="hover:text-white cursor-pointer">
                AI Travel Assistant
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('explore')} className="hover:text-white cursor-pointer">
                Explore Places
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('map')} className="hover:text-white cursor-pointer">
                Interactive Map
              </button>
            </li>
          </ul>
        </div>

        <div>
          <p className="font-display text-sm font-semibold text-white">Project</p>
          <ul className="mt-3 space-y-2 text-sm text-slate-400">
            <li>
              <button type="button" onClick={() => onNavigate('architecture')} className="hover:text-white cursor-pointer">
                System Architecture
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('dashboard')} className="hover:text-white cursor-pointer">
                Dashboard
              </button>
            </li>
            <li>
              <a
                href="https://cloud.google.com/maps-platform/terms?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white"
              >
                Maps Terms of Service
              </a>
            </li>
            <li>
              <a
                href="https://maps.google.com/help/terms_maps/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white"
              >
                End User Terms
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-6 py-5 text-xs text-slate-400 sm:flex-row">
          <span>Google Maps AI · Academic Travel Planning Project</span>
          <span>Contact: support@example.edu</span>
        </div>
      </div>
    </footer>
  );
}
