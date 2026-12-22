import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  ExternalLink,
  Lock,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type { AppPage } from '../types/travel.ts';
import { HERO_IMAGE } from '../lib/demoData.ts';
import { firebaseProjectId } from '../lib/firebase.ts';
import { ResilientImage } from './ShellComponents.tsx';

function getHumanReadableAuthError(rawError: string | null): string | null {
  if (!rawError) return null;
  if (rawError.includes('auth/popup-closed-by-user')) {
    return 'Sign-in was cancelled because the Google popup was closed before completion.';
  }
  if (rawError.includes('auth/popup-blocked')) {
    return 'The Google sign-in popup was blocked by your browser. Please allow popups for this site and try again.';
  }
  if (rawError.includes('auth/cancelled-popup-request')) {
    return 'Previous sign-in popup was cancelled. Please try again.';
  }
  if (rawError.includes('auth/operation-not-allowed')) {
    return 'Google Sign-In is not enabled in Firebase Authentication. Please enable Google provider in Firebase Console.';
  }
  if (rawError.includes('auth/network-request-failed')) {
    return 'Network request failed. Please check your internet connection and try again.';
  }
  return rawError;
}

export function AuthPage({
  mode,
  onGoogleSignIn,
  onNavigate,
  busy,
  error,
}: {
  mode: 'login' | 'register';
  onGoogleSignIn: () => Promise<void>;
  onNavigate: (page: AppPage) => void;
  busy: boolean;
  error: string | null;
}) {
  const [localError, setLocalError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const displayError = error || localError;

  const currentHost =
    typeof window !== 'undefined' && window.location.hostname
      ? window.location.hostname
      : 'google-maps-for-trip.netlify.app';

  const isUnauthorizedDomain = Boolean(
    displayError &&
      (displayError.toLowerCase().includes('unauthorized-domain') ||
        displayError.toLowerCase().includes('auth/unauthorized-domain') ||
        displayError.includes('Domain not authorized'))
  );

  const handleCopyHost = async () => {
    try {
      await navigator.clipboard.writeText(currentHost);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleClick = async () => {
    setLocalError(null);
    try {
      await onGoogleSignIn();
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Sign-in could not be completed.');
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col justify-between bg-white px-8 py-10 sm:px-14">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-[#0B1F3A] cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Home</span>
          </button>
          <span className="font-display text-base font-bold text-[#0B1F3A]">Google Maps AI</span>
        </div>

        <div className="mx-auto w-full max-w-md py-12">
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#0B1F3A]">
            {mode === 'login' ? 'Sign in to your travel workspace' : 'Create your traveler account'}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            {mode === 'login'
              ? 'Access your saved itineraries, PostgreSQL trip history, favorite places, and Gemini travel conversations.'
              : 'Get started in seconds with Google Sign-In to generate personalized road trips and keep every itinerary synced securely.'}
          </p>

          {isUnauthorizedDomain ? (
            <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50/90 p-4 text-slate-800 shadow-xs">
              <div className="flex items-start gap-3">
                <ShieldAlert className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
                <div className="space-y-3 flex-1 min-w-0">
                  <div>
                    <h2 className="font-semibold text-amber-900 text-sm">
                      Firebase Domain Not Authorized
                    </h2>
                    <p className="text-xs text-amber-800/90 mt-1 leading-relaxed">
                      Google Sign-In was blocked by Firebase because this site's domain is not yet
                      added to your Firebase project's Authorized Domains list.
                    </p>
                  </div>

                  <div className="rounded-lg border border-amber-200 bg-white p-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                        Domain to add
                      </p>
                      <code className="text-xs font-mono font-semibold text-slate-900 break-all select-all">
                        {currentHost}
                      </code>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyHost}
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors shrink-0 cursor-pointer"
                      title="Copy domain"
                    >
                      {copied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                          <span className="text-emerald-700 font-semibold">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5 text-slate-500" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="text-xs space-y-1.5 text-slate-700">
                    <p className="font-semibold text-slate-900">How to authorize this domain:</p>
                    <ol className="list-decimal list-inside space-y-1 text-slate-600 pl-0.5">
                      <li>
                        Open{' '}
                        <a
                          href={`https://console.firebase.google.com/project/${firebaseProjectId}/authentication/settings`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-[#1D4ED8] hover:underline inline-flex items-center gap-0.5"
                        >
                          Firebase Authentication Settings
                          <ExternalLink className="h-3 w-3 inline" />
                        </a>
                      </li>
                      <li>
                        Under <strong>Authorized domains</strong>, click <strong>Add domain</strong>
                      </li>
                      <li>
                        Paste{' '}
                        <code className="bg-amber-100/80 px-1.5 py-0.5 rounded text-[11px] font-mono text-slate-900 font-semibold">
                          {currentHost}
                        </code>{' '}
                        and click <strong>Save</strong>
                      </li>
                      <li>Refresh this page and sign in again</li>
                    </ol>
                  </div>

                  <div className="pt-1">
                    <a
                      href={`https://console.firebase.google.com/project/${firebaseProjectId}/authentication/settings`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-amber-700 transition-colors shadow-xs"
                    >
                      <span>Open Firebase Settings</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            displayError && (
              <div className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 flex items-start gap-2.5">
                <AlertCircle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" />
                <span>{getHumanReadableAuthError(displayError)}</span>
              </div>
            )
          )}

          <div className="mt-8 space-y-4">
            <button
              type="button"
              disabled={busy}
              onClick={handleClick}
              className="flex w-full items-center justify-center gap-3 rounded-lg bg-[#0B1F3A] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#1D4ED8] disabled:opacity-60 cursor-pointer"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>
                {busy
                  ? 'Connecting account...'
                  : mode === 'login'
                    ? 'Continue with Google'
                    : 'Register with Google'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-5 py-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 cursor-pointer"
            >
              <Compass className="h-4 w-4" />
              <span>Preview Sample Workspace</span>
            </button>
          </div>

          <div className="mt-8 space-y-2.5 border-t border-slate-200 pt-6 text-xs text-slate-600">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#0D9488]" />
              <span>Authoritative Firebase Authentication with verified ID tokens</span>
            </div>
            <div className="flex items-center gap-2">
              <Lock className="h-3.5 w-3.5 text-[#1D4ED8]" />
              <span>Trips, favorites, and chats stay private to your account</span>
            </div>
          </div>

          <p className="mt-6 text-sm text-slate-600">
            {mode === 'login' ? (
              <>
                New to Google Maps AI?{' '}
                <button
                  type="button"
                  onClick={() => onNavigate('register')}
                  className="font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                >
                  Create an account
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => onNavigate('login')}
                  className="font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                >
                  Sign in
                </button>
              </>
            )}
          </p>
        </div>

        <p className="text-xs text-slate-400">
          Google Sign-In is the single authoritative authentication system used across this app and
          its PostgreSQL database.
        </p>
      </div>

      <div className="relative hidden overflow-hidden bg-[#0B1F3A] lg:block">
        <ResilientImage
          src={HERO_IMAGE}
          alt="Scenic coastal mountain highway at golden hour"
          className="h-full w-full object-cover opacity-85"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B1F3A]/90 via-[#0B1F3A]/35 to-transparent" />
        <div className="absolute right-12 bottom-12 left-12 text-white">
          <p className="font-display text-2xl font-bold leading-snug">
            Plan Smarter. Explore Further. Travel Better.
          </p>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-200">
            Turn natural-language trip ideas into structured day-wise itineraries, deterministic
            budgets, and route-ready interactive Google Maps.
          </p>
        </div>
      </div>
    </div>
  );
}
