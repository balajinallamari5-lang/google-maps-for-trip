import { useState } from 'react';
import {
  ArrowRight,
  Compass,
  Heart,
  Map as MapIcon,
  MessageSquare,
  Route,
  Sparkles,
  Wallet,
} from 'lucide-react';
import type { AppPage } from '../types/travel.ts';
import { HERO_IMAGE, SAMPLE_DESTINATIONS } from '../lib/demoData.ts';
import { AppFooter, LandingNavbar, ResilientImage } from './ShellComponents.tsx';

export interface QuickPlanDraft {
  origin: string;
  destination: string;
  durationDays: number;
  budget: number;
}

export function LandingPage({
  onNavigate,
  onQuickPlan,
  isAuthenticated,
}: {
  onNavigate: (page: AppPage) => void;
  onQuickPlan: (draft: QuickPlanDraft) => void;
  isAuthenticated: boolean;
}) {
  const [origin, setOrigin] = useState('Nellore');
  const [destination, setDestination] = useState('Bengaluru');
  const [durationDays, setDurationDays] = useState(3);
  const [budget, setBudget] = useState(10000);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onQuickPlan({
      origin: origin.trim() || 'Nellore',
      destination: destination.trim() || 'Bengaluru',
      durationDays: Math.max(1, Math.min(14, Number(durationDays) || 3)),
      budget: Math.max(500, Number(budget) || 10000),
    });
  };

  const features = [
    {
      num: '01',
      title: 'AI-Powered Travel Planning',
      desc: 'Enter natural-language requests and extract origin, destination, duration, budget, and interests automatically.',
      icon: Sparkles,
    },
    {
      num: '02',
      title: 'Intelligent Route Discovery',
      desc: 'Compute real driving or walking routes with distance and travel time via the modern Google Maps Routes API.',
      icon: Route,
    },
    {
      num: '03',
      title: 'Personalized Itineraries',
      desc: 'Generate balanced day-wise plans and refine them conversationally without overwriting saved versions until approved.',
      icon: Compass,
    },
    {
      num: '04',
      title: 'Smart Budget Estimation',
      desc: 'Deterministic arithmetic breakdowns split transport, stays, food, activities, and buffers across INR, USD, EUR, or GBP.',
      icon: Wallet,
    },
    {
      num: '05',
      title: 'Interactive Maps',
      desc: 'Visualize verified places, AI suggestions, and route polylines with clear verification labels on every marker.',
      icon: MapIcon,
    },
    {
      num: '06',
      title: 'Saved Trips and Favorites',
      desc: 'Persist user-owned trips, chat history, preferences, and favorite destinations securely in PostgreSQL.',
      icon: Heart,
    },
  ];

  const steps = [
    { num: '01', title: 'Enter your travel requirements', desc: 'Share where you start, where you want to go, dates, budget, and travel interests.' },
    { num: '02', title: 'AI understands your preferences', desc: 'The Gemini travel agent extracts structured parameters and asks concise follow-up questions if anything is missing.' },
    { num: '03', title: 'Discover verified destinations', desc: 'Explore real places, ratings, and routes through Google Maps Platform with transparent verification labels.' },
    { num: '04', title: 'Generate your itinerary', desc: 'Receive a day-by-day plan paired with a deterministic cost breakdown and practical road trip tips.' },
    { num: '05', title: 'View, save, and refine', desc: 'Inspect stops on the interactive map, adjust pace or budget via chat, and save to your personal library.' },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0B1F3A]">
      <LandingNavbar onNavigate={onNavigate} isAuthenticated={isAuthenticated} />

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[#0B1F3A] text-white">
        <div className="absolute inset-0">
          <ResilientImage
            src={HERO_IMAGE}
            alt="Scenic highway winding along coastal hills at sunrise"
            className="h-full w-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#061325]/92 via-[#0B1F3A]/75 to-[#0B1F3A]/45" />
        </div>

        <div className="relative mx-auto max-w-7xl px-6 py-20 lg:py-24">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-teal-300">
              Plan Smarter. Explore Further. Travel Better.
            </p>
            <h1
              className="mt-4 font-display text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl lg:text-[3.5rem]"
              style={{ textWrap: 'balance' }}
            >
              Explore the World with AI-Powered Travel Planning
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-200">
              Your intelligent travel companion for discovering destinations, planning road trips,
              managing budgets, and creating personalized itineraries grounded with Google Maps.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('plan')}
                className="inline-flex items-center gap-2 rounded-lg bg-[#0D9488] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0F766E] whitespace-nowrap cursor-pointer"
              >
                <span>Start Planning</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('explore')}
                className="rounded-lg border border-white/25 bg-white/10 px-5 py-3 text-sm font-medium text-white backdrop-blur-xs transition-colors hover:bg-white/20 whitespace-nowrap cursor-pointer"
              >
                Explore Destinations
              </button>
              <button
                type="button"
                onClick={() => onNavigate('assistant')}
                className="inline-flex items-center gap-2 px-3 py-3 text-sm font-medium text-teal-200 transition-colors hover:text-white whitespace-nowrap cursor-pointer"
              >
                <MessageSquare className="h-4 w-4" />
                <span>Ask AI Assistant</span>
              </button>
            </div>
          </div>

          {/* Interactive Search Panel */}
          <form
            onSubmit={handleSubmit}
            className="mt-12 grid gap-4 rounded-xl border border-white/15 bg-white p-5 text-[#0B1F3A] shadow-2xl sm:grid-cols-2 lg:grid-cols-5"
          >
            <div>
              <label htmlFor="hero-origin" className="block text-xs font-medium text-slate-500">
                Starting location
              </label>
              <input
                id="hero-origin"
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
                placeholder="e.g. Nellore"
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-[#0B1F3A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
            </div>

            <div>
              <label htmlFor="hero-dest" className="block text-xs font-medium text-slate-500">
                Destination
              </label>
              <input
                id="hero-dest"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="e.g. Bengaluru"
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-[#0B1F3A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
            </div>

            <div>
              <label htmlFor="hero-days" className="block text-xs font-medium text-slate-500">
                Duration (days)
              </label>
              <input
                id="hero-days"
                type="number"
                min={1}
                max={14}
                value={durationDays}
                onChange={(e) => setDurationDays(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm tabular-nums text-[#0B1F3A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
            </div>

            <div>
              <label htmlFor="hero-budget" className="block text-xs font-medium text-slate-500">
                Budget (INR)
              </label>
              <input
                id="hero-budget"
                type="number"
                min={500}
                step={500}
                value={budget}
                onChange={(e) => setBudget(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm tabular-nums text-[#0B1F3A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                className="flex h-[38px] w-full items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#1E40AF] whitespace-nowrap cursor-pointer"
              >
                <span>Build Itinerary</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Featured Sample Destinations — Asymmetric Grid */}
      <section className="mx-auto max-w-7xl px-6 py-20">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#0B1F3A]">
              Curated Road Trip Corridors
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Sample destination showcases to inspire your next route. Open Explore Places to run
              live Google Maps searches.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('explore')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap cursor-pointer"
          >
            <span>Browse all destinations</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-12">
          {SAMPLE_DESTINATIONS.map((dest, idx) => {
            const spanClass = idx === 0 || idx === 3 ? 'md:col-span-7' : 'md:col-span-5';
            return (
              <button
                key={dest.id}
                type="button"
                onClick={() => onNavigate('explore')}
                className={`group relative h-72 overflow-hidden rounded-xl border border-slate-200 text-left ${spanClass} cursor-pointer`}
              >
                <ResilientImage
                  src={dest.imageUrl}
                  alt={dest.name}
                  title={dest.name}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B1F3A]/85 via-[#0B1F3A]/30 to-transparent" />
                <div className="absolute right-6 bottom-5 left-6 text-white">
                  <div className="text-xs font-medium text-teal-200">
                    {dest.category} · Sample showcase
                  </div>
                  <h3 className="mt-1 font-display text-xl font-bold">{dest.name}</h3>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-200">
                    {dest.address}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Capabilities / Features */}
      <section className="border-y border-slate-200 bg-white py-20">
        <div className="mx-auto max-w-7xl px-6">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#0B1F3A]">
              One Centralized Workspace for Every Journey
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              Replace scattered browser tabs for destination research, route checking, budgeting,
              and notes with a structured full-stack travel planning system.
            </p>
          </div>

          <div className="mt-12 grid gap-x-10 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.num} className="border-t border-slate-200 pt-6">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-[#0D9488]">{f.num}</span>
                    <Icon className="h-4 w-4 text-slate-400" />
                  </div>
                  <h3 className="mt-3 font-display text-lg font-semibold text-[#0B1F3A]">
                    {f.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-7xl px-6 py-20">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#0B1F3A]">
              How It Works
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              From a single natural-language prompt to a route-ready itinerary persisted in
              PostgreSQL.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('architecture')}
              className="mt-6 inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-[#0B1F3A] transition-colors hover:bg-slate-50 cursor-pointer"
            >
              <span>View Architecture Guide</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="divide-y divide-slate-200 border-y border-slate-200 lg:col-span-8">
            {steps.map((step) => (
              <div key={step.num} className="flex gap-6 py-5">
                <span className="font-mono text-sm font-semibold text-[#1D4ED8]">{step.num}</span>
                <div>
                  <h3 className="font-display text-base font-semibold text-[#0B1F3A]">
                    {step.title}
                  </h3>
                  <p className="mt-1 text-sm text-slate-600">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <AppFooter onNavigate={onNavigate} />
    </div>
  );
}
