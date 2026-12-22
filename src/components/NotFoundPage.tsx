import { ArrowLeft, Compass, Home, MapPin } from 'lucide-react';
import type { AppPage } from '../types/travel.ts';

export function NotFoundPage({
  requestedPath,
  onNavigate,
}: {
  requestedPath?: string;
  onNavigate: (page: AppPage) => void;
}) {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-2xl flex-col items-center justify-center px-6 py-16 text-center">
      <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0B1F3A] text-white">
        <Compass className="h-7 w-7 text-[#5EEAD4]" />
      </div>
      <p className="font-mono text-xs font-semibold tracking-widest text-[#1D4ED8] uppercase">
        Error 404 · Route Not Found
      </p>
      <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0B1F3A] sm:text-4xl">
        This destination is off the map
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-600">
        {requestedPath
          ? `We could not find a page matching "${requestedPath}". Head back to the dashboard or explore verified places instead.`
          : 'The page you requested does not exist or may have moved. Use the shortcuts below to return to your travel workspace.'}
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="inline-flex items-center gap-2 rounded-lg bg-[#0B1F3A] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1D4ED8] cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Go to Dashboard</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('landing')}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 cursor-pointer"
        >
          <Home className="h-4 w-4" />
          <span>Home Page</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('explore')}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 cursor-pointer"
        >
          <MapPin className="h-4 w-4 text-[#0D9488]" />
          <span>Explore Places</span>
        </button>
      </div>
    </div>
  );
}
