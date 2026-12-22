import { useState } from 'react';
import { ArrowLeft, CheckCircle2, Compass, Lock, ShieldCheck } from 'lucide-react';
import type { AppPage } from '../types/travel.ts';
import { HERO_IMAGE } from '../lib/demoData.ts';
import { ResilientImage } from './ShellComponents.tsx';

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
  const displayError = error || localError;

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

          {displayError && (
            <div className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {displayError}
            </div>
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
