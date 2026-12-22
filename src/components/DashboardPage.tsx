import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, MessageSquare, Plus } from 'lucide-react';
import type {
  AppPage,
  ChatConversation,
  FavoritePlace,
  Trip,
  UserProfile,
} from '../types/travel.ts';
import { formatCurrency } from '../lib/budget.ts';
import { SAMPLE_TRIPS } from '../lib/demoData.ts';
import { VerificationLabel } from './ShellComponents.tsx';

const CHART_COLORS = ['#0B1F3A', '#1D4ED8', '#0D9488', '#38BDF8', '#64748B'];

export function DashboardPage({
  isAuthenticated,
  userProfile,
  trips,
  favorites,
  conversations,
  loading,
  onNavigate,
  onOpenTrip,
  onOpenConversation,
}: {
  isAuthenticated: boolean;
  userProfile: UserProfile | null;
  trips: Trip[];
  favorites: FavoritePlace[];
  conversations: ChatConversation[];
  loading: boolean;
  onNavigate: (page: AppPage) => void;
  onOpenTrip: (trip: Trip) => void;
  onOpenConversation: (convId: string) => void;
}) {
  const usingSample = !isAuthenticated || (trips.length === 0 && !loading);
  const displayTrips = usingSample && !isAuthenticated ? SAMPLE_TRIPS : trips;

  const stats = useMemo(() => {
    const total = displayTrips.length;
    const upcoming = displayTrips.filter((t) => t.status === 'Upcoming' || t.status === 'Planned').length;
    const completed = displayTrips.filter((t) => t.status === 'Completed').length;
    const totalSpend = displayTrips.reduce((sum, t) => sum + (t.budgetBreakdown?.totalEstimated || t.budget || 0), 0);
    return { total, upcoming, completed, totalSpend };
  }, [displayTrips]);

  const monthlyData = useMemo(() => {
    const buckets: Record<string, number> = {};
    for (const trip of displayTrips) {
      const label = trip.startDate ? trip.startDate.slice(0, 7) : 'Flexible';
      buckets[label] = (buckets[label] ?? 0) + (trip.budgetBreakdown?.totalEstimated || trip.budget || 0);
    }
    return Object.entries(buckets)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(0, 6)
      .map(([month, amount]) => ({ month, amount: Math.round(amount) }));
  }, [displayTrips]);

  const categoryData = useMemo(() => {
    const buckets: Record<string, number> = {};
    for (const trip of displayTrips) {
      const cat = trip.category || 'Road Trip';
      buckets[cat] = (buckets[cat] ?? 0) + 1;
    }
    return Object.entries(buckets).map(([name, value]) => ({ name, value }));
  }, [displayTrips]);

  const destinationData = useMemo(() => {
    const buckets: Record<string, number> = {};
    for (const trip of displayTrips) {
      const dest = trip.destination || 'Unknown';
      buckets[dest] = (buckets[dest] ?? 0) + (trip.durationDays || 1);
    }
    return Object.entries(buckets)
      .slice(0, 5)
      .map(([destination, days]) => ({ destination, days }));
  }, [displayTrips]);

  const firstName = userProfile?.fullName?.split(' ')[0] || 'Traveler';

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      {/* Welcome Row */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#0B1F3A] sm:text-3xl">
            Welcome back, {firstName}
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            {isAuthenticated
              ? 'Overview of your saved PostgreSQL trips, budgets, and AI planning sessions.'
              : 'Viewing sample preview metrics. Sign in to track your real trips and favorites in PostgreSQL.'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('assistant')}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-[#0B1F3A] transition-colors hover:bg-slate-50 whitespace-nowrap cursor-pointer"
          >
            <MessageSquare className="h-4 w-4 text-[#0D9488]" />
            <span>Ask AI</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('plan')}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1E40AF] whitespace-nowrap cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Plan a Trip</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {[
          { label: 'Total Trips', value: String(stats.total) },
          { label: 'Upcoming & Planned', value: String(stats.upcoming) },
          { label: 'Completed', value: String(stats.completed) },
          { label: 'Favorite Places', value: String(isAuthenticated ? favorites.length : 4) },
          { label: 'Estimated Spend', value: formatCurrency(stats.totalSpend, 'INR') },
        ].map((metric) => (
          <div
            key={metric.label}
            className="rounded-xl border border-slate-200 bg-white p-5"
          >
            <p className="text-xs font-medium text-slate-500">{metric.label}</p>
            <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#0B1F3A]">
              {loading ? '—' : metric.value}
            </p>
            {!isAuthenticated && (
              <p className="mt-1 text-[11px] text-amber-700">Sample figure</p>
            )}
          </div>
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-semibold text-[#0B1F3A]">
                Monthly Travel Budget Estimate
              </h3>
              <p className="text-xs text-slate-500">
                {isAuthenticated ? 'Calculated from your saved itineraries' : 'Sample showcase distribution'}
              </p>
            </div>
          </div>
          <div className="h-64 w-full">
            {monthlyData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                Plan your first trip to populate monthly budget insights.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyData} margin={{ top: 8, right: 12, left: 4, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(val) => [formatCurrency(Number(val), 'INR'), 'Estimated Budget']}
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #E2E8F0',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="amount" fill="#1D4ED8" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="font-display text-base font-semibold text-[#0B1F3A]">Trip Categories</h3>
          <p className="text-xs text-slate-500">Breakdown by travel style</p>
          <div className="mt-4 h-52 w-full">
            {categoryData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                No categories yet
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={76}
                    paddingAngle={3}
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={entry.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-600">
            {categoryData.map((c, idx) => (
              <span key={c.name} className="inline-flex items-center gap-1.5">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                />
                {c.name} ({c.value})
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Trips + Conversations & Top Destinations */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h3 className="font-display text-base font-semibold text-[#0B1F3A]">Recent Trips</h3>
            <button
              type="button"
              onClick={() => onNavigate('trips')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
            >
              <span>View all</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {displayTrips.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm text-slate-600">You have not saved any trips yet.</p>
              <button
                type="button"
                onClick={() => onNavigate('plan')}
                className="mt-4 rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-medium text-white hover:bg-[#1E40AF] cursor-pointer"
              >
                Create Your First Trip
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {displayTrips.slice(0, 5).map((trip) => (
                <button
                  key={trip.id}
                  type="button"
                  onClick={() => onOpenTrip(trip)}
                  className="flex w-full flex-col justify-between gap-2 py-4 text-left transition-colors hover:bg-slate-50/70 sm:flex-row sm:items-center cursor-pointer px-2 -mx-2 rounded-lg"
                >
                  <div className="min-w-0">
                    <p className="truncate font-display text-sm font-semibold text-[#0B1F3A]">
                      {trip.title}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {trip.origin} → {trip.destination} · {trip.durationDays} days · {trip.status}
                    </p>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <VerificationLabel status={trip.verificationSource} />
                    <span className="font-mono text-sm font-semibold tabular-nums text-[#0B1F3A]">
                      {formatCurrency(trip.budget, trip.currency)}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="font-display text-base font-semibold text-[#0B1F3A]">
              Days by Destination
            </h3>
            <div className="mt-4 space-y-3">
              {destinationData.length === 0 ? (
                <p className="text-xs text-slate-400">No destinations recorded yet.</p>
              ) : (
                destinationData.map((d) => (
                  <div key={d.destination} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700">{d.destination}</span>
                      <span className="font-mono tabular-nums text-slate-500">{d.days}d</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-[#0D9488]"
                        style={{
                          width: `${Math.min(100, (d.days / Math.max(...destinationData.map((x) => x.days), 1)) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-[#0B1F3A]">
                Recent AI Chats
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('assistant')}
                className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
              >
                Open
              </button>
            </div>
            <div className="mt-4 space-y-2.5">
              {!isAuthenticated || conversations.length === 0 ? (
                <p className="text-xs text-slate-500">
                  {isAuthenticated
                    ? 'Start a conversation in AI Assistant to save your planning history.'
                    : 'Sign in to keep persistent Gemini chat conversations.'}
                </p>
              ) : (
                conversations.slice(0, 4).map((conv) => (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => onOpenConversation(conv.id)}
                    className="block w-full truncate rounded-lg px-2 py-1.5 text-left text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-[#0B1F3A] cursor-pointer"
                  >
                    {conv.title}
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
