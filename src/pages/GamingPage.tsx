import { useState, useEffect } from 'react';
import {
  Monitor,
  Gamepad2,
  Play,
  Square,
  Pause,
  RotateCcw,
  Clock,
  User,
  Wrench,
  Zap,
  X,
} from 'lucide-react';
import { useStore } from '@/store';
import { Card, Badge, EmptyState } from '@/components/StatCard';
import { formatINRExact, formatDuration, formatTime, getSessionMinutes } from '@/utils/format';
import type { StationType } from '@/types';

export default function GamingPage({ type }: { type: StationType }) {
  const {
    stations,
    sessions,
    startSession,
    extendSession,
    endSession,
    pauseSession,
    resumeSession,
    setStationStatus,
  } = useStore();

  const filtered = stations.filter((s) => s.type === type);
  const Icon = type === 'pc' ? Monitor : Gamepad2;

  const [startFor, setStartFor] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const liveMinutes = (sessionId: string) => {
    const s = sessions.find((se) => se.id === sessionId);
    if (!s) return 0;
    return getSessionMinutes(s.startTime, s.minutesUsed, s.status === 'running', now);
  };

  const active = filtered.filter((s) => s.status === 'active').length;
  const available = filtered.filter((s) => s.status === 'available').length;
  const maintenance = filtered.filter((s) => s.status === 'maintenance').length;

  return (
    <div className="space-y-5">
      {/* Summary */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider text-slate-400">Active</p>
          <p className="mt-1 font-display text-2xl font-semibold text-neon-300">{active}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider text-slate-400">Available</p>
          <p className="mt-1 font-display text-2xl font-semibold text-sky-300">{available}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider text-slate-400">Maintenance</p>
          <p className="mt-1 font-display text-2xl font-semibold text-amber-300">{maintenance}</p>
        </div>
      </div>

      {/* Station cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {filtered.map((station) => {
          const session = sessions.find((se) => se.id === station.sessionId);
          const minutes = session ? liveMinutes(session.id) : 0;
          const liveAmount = session ? (session.ratePerHour / 60) * minutes : 0;
          const remainingMinutes = session?.expiresAt ? Math.max(0, Math.ceil((new Date(session.expiresAt).getTime() - now) / 60_000)) : null;

          const statusTone =
            station.status === 'active'
              ? 'neon'
              : station.status === 'available'
                ? 'sky'
                : station.status === 'maintenance'
                  ? 'amber'
                  : 'rose';

          return (
            <div
              key={station.id}
              className={`card relative overflow-hidden p-5 transition-all ${
                station.status === 'active'
                  ? 'border-neon-500/20 shadow-neon'
                  : 'card-hover'
              }`}
            >
              {station.status === 'active' && (
                <div className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-neon-500/15 blur-3xl" />
              )}
              <div className="relative flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl ring-1 ${
                      station.status === 'active'
                        ? 'bg-neon-500/15 text-neon-300 ring-neon-500/30'
                        : 'bg-ink-700/60 text-slate-300 ring-white/5'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-display text-base font-semibold text-white">{station.name}</p>
                    <p className="text-xs text-slate-500">{station.id}</p>
                  </div>
                </div>
                <Badge tone={statusTone as 'neon' | 'sky' | 'amber' | 'rose'}>
                  {station.status === 'active' && (
                    <span className="h-1.5 w-1.5 animate-pulseGlow rounded-full bg-neon-400" />
                  )}
                  {station.status}
                </Badge>
              </div>

              <p className="relative mt-4 text-xs text-slate-400">{station.specs}</p>
              <p className="relative mt-1 text-xs text-slate-500">
                Rate: <span className="text-slate-300">{formatINRExact(station.hourlyRate)}/hr</span>
              </p>

              {session ? (
                <div className="relative mt-4 rounded-lg border border-white/5 bg-ink-900/50 p-3">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-sm font-medium text-white">
                      <User className="h-3.5 w-3.5 text-slate-400" /> {session.customerName}
                    </span>
                    <span
                      className={`text-xs font-medium ${
                        session.status === 'paused' ? 'text-amber-300' : 'text-neon-300'
                      }`}
                    >
                      {session.status === 'paused' ? 'Paused' : 'Live'}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" /> {formatDuration(minutes)}
                    </span>
                    <span>From {formatTime(session.startTime)}</span>
                  </div>
                  {remainingMinutes === 0 && session.stationType !== 'pc' && (
                    <div className="mt-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2 py-2 text-xs text-amber-200">
                      Time expired. Manager must end the session and safely shut down this console.
                    </div>
                  )}
                  {remainingMinutes !== null && (
                    <div className="mt-2 flex items-center justify-between text-xs">
                      <span className="text-slate-500">Time remaining</span>
                      <span className={remainingMinutes <= 5 ? 'font-semibold text-rose-300' : 'font-semibold text-neon-300'}>{formatDuration(remainingMinutes)}</span>
                    </div>
                  )}
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-xs text-slate-500">Running total</span>
                    <span className="font-display text-lg font-semibold text-white">
                      {formatINRExact(liveAmount)}
                    </span>
                  </div>
                </div>
              ) : null}

              <div className="relative mt-4 flex flex-wrap gap-2">
                {station.status === 'available' && (
                  <button
                    onClick={() => {
                      setStartFor(station.id);
                      setName('');
                      setDurationMinutes(60);
                    }}
                    className="btn-primary flex-1"
                  >
                    <Play className="h-4 w-4" /> Start Session
                  </button>
                )}
                {station.status === 'active' && session && (
                  <>
                    {session.status === 'running' ? (
                      <button
                        onClick={() => pauseSession(session.id)}
                        className="btn-secondary flex-1"
                      >
                        <Pause className="h-4 w-4" /> Pause
                      </button>
                    ) : (
                      <button
                        onClick={() => resumeSession(session.id)}
                        className="btn-secondary flex-1"
                      >
                        <RotateCcw className="h-4 w-4" /> Resume
                      </button>
                    )}
                    {session.bookedMinutes && (
                      <button onClick={() => void extendSession(session.id, 15)} className="btn-secondary flex-1">
                        <Clock className="h-4 w-4" /> +15 min
                      </button>
                    )}
                    <button
                      onClick={() => void endSession(session.id)}
                      className="btn flex-1 bg-rose-500/15 text-rose-300 ring-1 ring-rose-500/30 hover:bg-rose-500/25"
                    >
                      <Square className="h-4 w-4" /> End
                    </button>
                  </>
                )}
                {station.status === 'maintenance' && (
                  <button
                    onClick={() => setStationStatus(station.id, 'available')}
                    className="btn-secondary flex-1"
                  >
                    <Zap className="h-4 w-4" /> Mark Available
                  </button>
                )}
                {station.status === 'active' && (
                  <button
                    onClick={() => setStationStatus(station.id, 'maintenance')}
                    className="btn-ghost"
                    aria-label="Set maintenance"
                  >
                    <Wrench className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <Card>
          <EmptyState icon={Icon} message={`No ${type === 'pc' ? 'PC' : type === 'ps5' ? 'PS5' : 'Xbox'} stations configured.`} />
        </Card>
      )}

      {/* Start session modal */}
      {startFor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-ink-950/70 backdrop-blur-sm"
            onClick={() => setStartFor(null)}
          />
          <div className="relative w-full max-w-sm rounded-2xl border border-white/10 bg-ink-850 p-5 shadow-2xl animate-fadeUp">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-white">Start Session</h3>
              <button
                onClick={() => setStartFor(null)}
                className="text-slate-400 hover:text-white"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-1 text-sm text-slate-400">
              {filtered.find((s) => s.id === startFor)?.name} ·{' '}
              {formatINRExact(filtered.find((s) => s.id === startFor)?.hourlyRate ?? 0)}/hr
            </p>
            <div className="mt-4">
              <label className="label">Customer name</label>
              <input
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Aarav Mehta"
                className="input"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    startSession(startFor, name, durationMinutes);
                    setStartFor(null);
                  }
                }}
              />
            </div>
            <div className="mt-4">
              <label className="label">Session duration</label>
              <select value={durationMinutes} onChange={(e) => setDurationMinutes(Number(e.target.value))} className="input">
                <option value={30}>30 minutes</option>
                <option value={60}>1 hour</option>
                <option value={90}>1 hour 30 minutes</option>
                <option value={120}>2 hours</option>
                <option value={180}>3 hours</option>
                <option value={0}>Open session (no automatic expiry)</option>
              </select>
              <p className="mt-1 text-[11px] text-slate-500">PCs lock at expiry when paired. PS5 and Xbox require manager confirmation.</p>
            </div>
            <div className="mt-5 flex gap-2">
              <button onClick={() => setStartFor(null)} className="btn-ghost flex-1">
                Cancel
              </button>
              <button
                onClick={() => {
                  startSession(startFor, name, durationMinutes);
                  setStartFor(null);
                }}
                className="btn-primary flex-1"
              >
                <Play className="h-4 w-4" /> Start
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
