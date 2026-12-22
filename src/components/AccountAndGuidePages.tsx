import { useState } from 'react';
import { CheckCircle2, Database, Layers, MapPin, Save, Shield, Sparkles } from 'lucide-react';
import type { UserPreferences, UserProfile } from '../types/travel.ts';
import {
  ACCOMMODATION_OPTIONS,
  INTEREST_OPTIONS,
  TRANSPORT_OPTIONS,
} from '../lib/demoData.ts';

export function ProfilePage({
  isAuthenticated,
  profile,
  onSave,
}: {
  isAuthenticated: boolean;
  profile: UserProfile | null;
  onSave: (patch: { fullName: string; homeCity: string; phone: string; bio: string }) => Promise<void>;
}) {
  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [homeCity, setHomeCity] = useState(profile?.homeCity || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) return;
    setSaving(true);
    try {
      await onSave({ fullName, homeCity, phone, bio });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <form onSubmit={handleSubmit} className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0B1F3A]">Traveler Profile</h2>
          <p className="mt-1 text-sm text-slate-600">
            {isAuthenticated
              ? 'Stored in your private PostgreSQL users table.'
              : 'Sign in to edit and persist your personal profile.'}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="prof-name" className="block text-xs font-medium text-slate-600">
              Full Name
            </label>
            <input
              id="prof-name"
              disabled={!isAuthenticated}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-50"
            />
          </div>
          <div>
            <label htmlFor="prof-email" className="block text-xs font-medium text-slate-600">
              Email Address
            </label>
            <input
              id="prof-email"
              disabled
              value={profile?.email || 'Not signed in'}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="prof-city" className="block text-xs font-medium text-slate-600">
              Home City
            </label>
            <input
              id="prof-city"
              disabled={!isAuthenticated}
              value={homeCity}
              onChange={(e) => setHomeCity(e.target.value)}
              placeholder="e.g. Nellore"
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-50"
            />
          </div>
          <div>
            <label htmlFor="prof-phone" className="block text-xs font-medium text-slate-600">
              Phone (optional)
            </label>
            <input
              id="prof-phone"
              disabled={!isAuthenticated}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-50"
            />
          </div>
        </div>

        <div>
          <label htmlFor="prof-bio" className="block text-xs font-medium text-slate-600">
            Travel Notes / Bio
          </label>
          <textarea
            id="prof-bio"
            rows={3}
            disabled={!isAuthenticated}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Share your favorite road trip styles, food preferences, or pace."
            className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-50"
          />
        </div>

        <div className="flex justify-end border-t border-slate-100 pt-4">
          <button
            type="submit"
            disabled={!isAuthenticated || saving}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0B1F3A] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1D4ED8] disabled:opacity-50 cursor-pointer"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? 'Saving...' : 'Save Profile'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

export function SettingsPage({
  isAuthenticated,
  preferences,
  onSave,
}: {
  isAuthenticated: boolean;
  preferences: UserPreferences;
  onSave: (prefs: UserPreferences) => Promise<void>;
}) {
  const [form, setForm] = useState<UserPreferences>(preferences);
  const [saving, setSaving] = useState(false);

  const toggleInterest = (item: string) => {
    setForm((prev) => ({
      ...prev,
      interests: prev.interests.includes(item)
        ? prev.interests.filter((x) => x !== item)
        : [...prev.interests, item],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) return;
    setSaving(true);
    try {
      await onSave(form);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <form onSubmit={handleSubmit} className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0B1F3A]">Travel Preferences</h2>
          <p className="mt-1 text-sm text-slate-600">
            Default settings applied when you open Plan a Trip or ask the AI Assistant.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="pref-currency" className="block text-xs font-medium text-slate-600">
              Preferred Currency
            </label>
            <select
              id="pref-currency"
              disabled={!isAuthenticated}
              value={form.preferredCurrency}
              onChange={(e) => setForm({ ...form, preferredCurrency: e.target.value })}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm disabled:bg-slate-50"
            >
              <option value="INR">INR (₹)</option>
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
            </select>
          </div>
          <div>
            <label htmlFor="pref-budget" className="block text-xs font-medium text-slate-600">
              Default Trip Budget
            </label>
            <input
              id="pref-budget"
              type="number"
              disabled={!isAuthenticated}
              value={form.defaultBudget}
              onChange={(e) => setForm({ ...form, defaultBudget: Number(e.target.value) })}
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm tabular-nums disabled:bg-slate-50"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="pref-transport" className="block text-xs font-medium text-slate-600">
              Transport Preference
            </label>
            <select
              id="pref-transport"
              disabled={!isAuthenticated}
              value={form.transportPreference}
              onChange={(e) => setForm({ ...form, transportPreference: e.target.value })}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm disabled:bg-slate-50"
            >
              {TRANSPORT_OPTIONS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="pref-stay" className="block text-xs font-medium text-slate-600">
              Accommodation Preference
            </label>
            <select
              id="pref-stay"
              disabled={!isAuthenticated}
              value={form.accommodationPreference}
              onChange={(e) => setForm({ ...form, accommodationPreference: e.target.value })}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm disabled:bg-slate-50"
            >
              {ACCOMMODATION_OPTIONS.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="pref-pace" className="block text-xs font-medium text-slate-600">
              Itinerary Pace
            </label>
            <select
              id="pref-pace"
              disabled={!isAuthenticated}
              value={form.pacePreference}
              onChange={(e) => setForm({ ...form, pacePreference: e.target.value })}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm disabled:bg-slate-50"
            >
              <option value="Relaxed">Relaxed</option>
              <option value="Balanced">Balanced</option>
              <option value="Packed">Packed</option>
            </select>
          </div>
          <div>
            <label htmlFor="pref-diet" className="block text-xs font-medium text-slate-600">
              Dietary Preference
            </label>
            <select
              id="pref-diet"
              disabled={!isAuthenticated}
              value={form.dietaryPreference}
              onChange={(e) => setForm({ ...form, dietaryPreference: e.target.value })}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm disabled:bg-slate-50"
            >
              <option value="No Preference">No Preference</option>
              <option value="Vegetarian">Vegetarian</option>
              <option value="Vegan">Vegan</option>
              <option value="Halal">Halal</option>
            </select>
          </div>
        </div>

        <div>
          <span className="block text-xs font-medium text-slate-600">Default Interests</span>
          <div className="mt-2 flex flex-wrap gap-2">
            {INTEREST_OPTIONS.map((item) => (
              <button
                key={item}
                type="button"
                disabled={!isAuthenticated}
                onClick={() => toggleInterest(item)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer disabled:opacity-60 ${
                  form.interests.includes(item)
                    ? 'border-[#0B1F3A] bg-[#0B1F3A] text-white'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-100 pt-4">
          <button
            type="submit"
            disabled={!isAuthenticated || saving}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0B1F3A] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1D4ED8] disabled:opacity-50 cursor-pointer"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? 'Saving...' : 'Save Preferences'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

export function ArchitectureGuidePage() {
  const tables = [
    'users',
    'user_preferences',
    'trips',
    'itinerary_days',
    'itinerary_places',
    'favorite_places',
    'chat_conversations',
    'chat_messages',
    'saved_travel_plans',
  ];

  const endpoints = [
    'GET  /api/v1/auth/me',
    'GET/PUT /api/v1/users/profile',
    'GET/PUT /api/v1/users/preferences',
    'GET/POST /api/v1/trips',
    'GET/PUT/DELETE /api/v1/trips/:tripId',
    'POST /api/v1/ai/chat',
    'POST /api/v1/ai/generate-itinerary',
    'POST /api/v1/ai/refine-itinerary',
    'GET  /api/v1/ai/conversations',
    'POST /api/v1/budget/calculate',
    'GET/POST/DELETE /api/v1/favorites',
    'GET/POST/DELETE /api/v1/saved-plans',
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <h2 className="font-display text-2xl font-bold text-[#0B1F3A]">
          Google Maps AI — System Architecture Overview
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">
          This academic project transparently separates the live web runtime from the deployable
          Python agent service so every component runs on its authentic platform.
        </p>

        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Layers,
              title: 'Web Frontend',
              desc: 'React 19, TypeScript, Tailwind CSS v4, Recharts, and @vis.gl/react-google-maps.',
            },
            {
              icon: Sparkles,
              title: 'Server AI Agent',
              desc: 'Server-side Gemini Interactions API (gemini-helium) with structured JSON schemas and Google Maps grounding.',
            },
            {
              icon: Database,
              title: 'PostgreSQL Database',
              desc: 'Cloud SQL for PostgreSQL managed via Drizzle ORM with 9 normalized UUID-keyed tables.',
            },
            {
              icon: MapPin,
              title: 'FastAPI + ADK + MCP',
              desc: 'Separately deployable Python backend in /backend with Google ADK, SQLAlchemy 2.x, Alembic, and Maps Grounding Lite MCP.',
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <div key={card.title} className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
                <Icon className="h-5 w-5 text-[#1D4ED8]" />
                <h3 className="mt-3 font-display text-sm font-semibold text-[#0B1F3A]">
                  {card.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{card.desc}</p>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="font-display text-base font-semibold text-[#0B1F3A]">
            9 Normalized PostgreSQL Tables
          </h3>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {tables.map((t) => (
              <div key={t} className="flex items-center gap-2 font-mono text-xs text-slate-700">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#0D9488]" />
                <span>{t}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="font-display text-base font-semibold text-[#0B1F3A]">
            REST API Surface
          </h3>
          <div className="mt-4 space-y-1.5 font-mono text-xs text-slate-700">
            {endpoints.map((ep) => (
              <div key={ep}>{ep}</div>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-[#0B1F3A] p-6 text-white">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-teal-300" />
          <h3 className="font-display text-sm font-semibold">Security & Documentation Package</h3>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-slate-300">
          Complete academic documentation (overview, problem statement, objectives, Mermaid
          architecture & ER diagrams, API guide, testing, and Cloud Run deployment instructions) is
          generated in <code className="font-mono text-teal-200">docs/</code> and{' '}
          <code className="font-mono text-teal-200">README.md</code>, alongside the full Python
          FastAPI service in <code className="font-mono text-teal-200">backend/</code>.
        </p>
      </div>
    </div>
  );
}
