import { useEffect, useMemo, useState } from 'react';
import {
  IndianRupee,
  CalendarRange,
  Monitor,
  Gamepad2,
  Activity,
  ArrowUpRight,
  Clock,
  Zap,
} from 'lucide-react';
import StatCard, { Card, Badge } from '@/components/StatCard';
import BarChart from '@/components/BarChart';
import { useStore } from '@/store';
import { formatINR, formatINRExact, formatDuration, formatTime, relativeTime, getSessionMinutes } from '@/utils/format';
import type { PageKey } from '@/types';

export default function Dashboard({ onNavigate }: { onNavigate: (p: PageKey) => void }) {
  const { sessions, transactions, stations, customers, memberships } = useStore();
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const todayRevenue = useMemo(
    () =>
      transactions
        .filter((t) => new Date(t.time).toDateString() === new Date().toDateString() && t.status === 'paid')
        .reduce((sum, t) => sum + t.amount, 0),
    [transactions],
  );

  const monthRevenue = useMemo(
    () =>
      transactions
        .filter((t) => {
          const d = new Date(t.time);
          const n = new Date();
          return d.getMonth() === n.getMonth() && d.getFullYear() === n.getFullYear() && t.status === 'paid';
        })
        .reduce((sum, t) => sum + t.amount, 0),
    [transactions],
  );

  const activeSessions = sessions.filter((s) => s.status === 'running').length;
  const availableStations = stations.filter((s) => s.status === 'available').length;
  const activeMembers = memberships.filter((m) => m.status === 'active').length;

  const revenueTrend = useMemo(() => {
    const today = new Date();
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(today);
      date.setDate(today.getDate() - (6 - index));
      const dayKey = date.toDateString();
      const value = transactions
        .filter((t) => t.status === 'paid' && new Date(t.time).toDateString() === dayKey)
        .reduce((sum, t) => sum + t.amount, 0);
      return {
        label: date.toLocaleDateString('en-IN', { weekday: 'short' }),
        value,
      };
    });
  }, [transactions]);

  const recent = transactions.slice(0, 6);

  const stationsOverview = stations.slice(0, 6);

  return (
    <div className="space-y-5">
      {/* Greeting */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-slate-400">
            {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
          <h2 className="font-display text-2xl font-semibold text-white sm:text-3xl">
            Welcome back, Admin
          </h2>
        </div>
        <button onClick={() => onNavigate('billing')} className="btn-primary self-start sm:self-auto">
          <Zap className="h-4 w-4" /> New Billing
        </button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Today's Revenue"
          value={formatINRExact(todayRevenue)}
          sub="Recorded paid transactions"
          icon={IndianRupee}
          accent="neon"
        />
        <StatCard
          label="Monthly Revenue"
          value={formatINR(monthRevenue)}
          sub={new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
          icon={CalendarRange}
          accent="grape"
        />
        <StatCard
          label="Active Sessions"
          value={String(activeSessions)}
          sub={`${availableStations} stations available`}
          icon={Activity}
          accent="amber"
        />
        <StatCard
          label="Active Members"
          value={String(activeMembers)}
          sub={`${customers.length} total customers`}
          icon={Monitor}
          accent="sky"
        />
      </div>

      {/* Chart + stations overview */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card
          title="Revenue Trend"
          className="lg:col-span-2"
          action={<Badge tone="neon">Last 7 days</Badge>}
        >
          <BarChart data={revenueTrend} />
        </Card>

        <Card title="Station Status">
          <div className="space-y-3">
            {stationsOverview.map((s) => {
              const session = sessions.find((se) => se.stationId === s.id);
              const tone =
                s.status === 'active'
                  ? 'neon'
                  : s.status === 'available'
                    ? 'sky'
                    : s.status === 'maintenance'
                      ? 'amber'
                      : 'rose';
              const Icon = s.type === 'pc' ? Monitor : Gamepad2;
              return (
                <div
                  key={s.id}
                  className="flex items-center gap-3 rounded-lg border border-white/5 bg-ink-900/40 p-3"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-ink-700/60 text-slate-300">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-white">{s.name}</p>
                    <p className="truncate text-xs text-slate-500">
                      {session ? session.customerName : s.specs}
                    </p>
                  </div>
                  {s.status === 'active' && session ? (
                    <span className="text-xs font-medium text-neon-300">
                      {formatDuration(getSessionMinutes(session.startTime, session.minutesUsed, session.status === 'running', now))}
                    </span>
                  ) : (
                    <Badge tone={tone as 'neon' | 'sky' | 'amber' | 'rose'}>{s.status}</Badge>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Recent transactions + live sessions */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card
          title="Recent Transactions"
          className="lg:col-span-2"
          action={
            <button
              onClick={() => onNavigate('billing')}
              className="inline-flex items-center gap-1 text-xs font-medium text-neon-300 hover:text-neon-200"
            >
              View all <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          }
        >
          <div className="-mx-5 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-2 font-medium">Customer</th>
                  <th className="px-5 py-2 font-medium">Station</th>
                  <th className="hidden px-5 py-2 font-medium sm:table-cell">Type</th>
                  <th className="px-5 py-2 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {recent.map((t) => (
                  <tr key={t.id} className="transition hover:bg-white/[0.02]">
                    <td className="px-5 py-3">
                      <p className="font-medium text-white">{t.customerName}</p>
                      <p className="text-xs text-slate-500">{relativeTime(t.time)}</p>
                    </td>
                    <td className="px-5 py-3 text-slate-300">{t.stationName}</td>
                    <td className="hidden px-5 py-3 sm:table-cell">
                      <Badge tone={t.type === 'membership' ? 'grape' : 'slate'}>{t.type}</Badge>
                    </td>
                    <td className="px-5 py-3 text-right font-semibold text-neon-300">
                      {formatINRExact(t.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card title="Live Sessions">
          <div className="space-y-3">
            {sessions.filter((s) => s.status === 'running').map((s) => (
              <div
                key={s.id}
                className="rounded-lg border border-neon-500/15 bg-neon-500/[0.04] p-3"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-white">{s.customerName}</p>
                  <span className="flex items-center gap-1 text-xs text-neon-300">
                    <Clock className="h-3 w-3" /> {formatDuration(getSessionMinutes(s.startTime, s.minutesUsed, s.status === 'running', now))}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
                  <span>{s.stationName}</span>
                  <span>Started {formatTime(s.startTime)}</span>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <Badge tone="neon">
                    <span className="h-1.5 w-1.5 animate-pulseGlow rounded-full bg-neon-400" /> Live
                  </Badge>
                  <span className="text-sm font-semibold text-white">
                    {formatINRExact((s.ratePerHour / 60) * getSessionMinutes(s.startTime, s.minutesUsed, s.status === 'running', now))}
                  </span>
                </div>
              </div>
            ))}
            {sessions.filter((s) => s.status === 'running').length === 0 && (
              <p className="py-6 text-center text-sm text-slate-500">No live sessions right now.</p>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
