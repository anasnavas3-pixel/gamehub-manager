import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string;
  sub?: string;
  icon: LucideIcon;
  accent?: 'neon' | 'grape' | 'amber' | 'sky';
  trend?: { value: string; up: boolean };
}

const accentMap: Record<NonNullable<StatCardProps['accent']>, string> = {
  neon: 'from-neon-500/20 to-neon-500/0 text-neon-300 ring-neon-500/20',
  grape: 'from-grape-500/20 to-grape-500/0 text-grape-300 ring-grape-500/20',
  amber: 'from-amber-500/20 to-amber-500/0 text-amber-300 ring-amber-500/20',
  sky: 'from-sky-500/20 to-sky-500/0 text-sky-300 ring-sky-500/20',
};

export default function StatCard({
  label,
  value,
  sub,
  icon: Icon,
  accent = 'neon',
  trend,
}: StatCardProps) {
  return (
    <div className="card card-hover relative overflow-hidden p-5">
      <div
        className={`pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-gradient-to-br opacity-60 blur-2xl ${accentMap[accent]}`}
      />
      <div className="relative flex items-start justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">{label}</p>
          <p className="mt-2 font-display text-2xl font-semibold text-white sm:text-[28px]">{value}</p>
          {sub && <p className="mt-1 text-xs text-slate-500">{sub}</p>}
        </div>
        <div className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ring-1 ${accentMap[accent]}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
      {trend && (
        <div className="relative mt-3 flex items-center gap-1.5 text-xs">
          <span className={trend.up ? 'text-neon-400' : 'text-rose-400'}>
            {trend.up ? '▲' : '▼'} {trend.value}
          </span>
          <span className="text-slate-500">vs last week</span>
        </div>
      )}
    </div>
  );
}

export function Card({
  title,
  action,
  children,
  className = '',
}: {
  title?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`card ${className}`}>
      {(title || action) && (
        <div className="flex items-center justify-between border-b border-white/5 px-5 py-4">
          {title && <h2 className="section-title">{title}</h2>}
          {action}
        </div>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function EmptyState({ icon: Icon, message }: { icon: LucideIcon; message: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-10 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-ink-700/60 text-slate-500">
        <Icon className="h-6 w-6" />
      </div>
      <p className="text-sm text-slate-400">{message}</p>
    </div>
  );
}

export function Badge({
  children,
  tone = 'slate',
}: {
  children: ReactNode;
  tone?: 'slate' | 'neon' | 'grape' | 'amber' | 'rose' | 'sky';
}) {
  const tones: Record<string, string> = {
    slate: 'bg-white/5 text-slate-300 ring-white/10',
    neon: 'bg-neon-500/10 text-neon-300 ring-neon-500/20',
    grape: 'bg-grape-500/10 text-grape-300 ring-grape-500/20',
    amber: 'bg-amber-500/10 text-amber-300 ring-amber-500/20',
    rose: 'bg-rose-500/10 text-rose-300 ring-rose-500/20',
    sky: 'bg-sky-500/10 text-sky-300 ring-sky-500/20',
  };
  return <span className={`badge ring-1 ${tones[tone]}`}>{children}</span>;
}
