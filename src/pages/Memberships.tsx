import { useState } from 'react';
import { Crown, Plus, X, Check, Sparkles } from 'lucide-react';
import { useStore } from '@/store';
import { Card, Badge, EmptyState } from '@/components/StatCard';
import { formatINRExact, formatDate } from '@/utils/format';
import type { Membership } from '@/types';

const tierConfig: Record<Membership['tier'], { tone: 'amber' | 'sky' | 'grape'; price: number; discount: number; perks: string[]; badge: string; check: string }> = {
  bronze: { tone: 'amber', price: 499, discount: 6, perks: ['6% off sessions', 'Priority booking', 'Free water bottle'], badge: 'bg-amber-500/15 text-amber-300', check: 'text-amber-300' },
  silver: { tone: 'sky', price: 999, discount: 12, perks: ['12% off sessions', 'Free snack daily', 'Extended hours'], badge: 'bg-sky-500/15 text-sky-300', check: 'text-sky-300' },
  gold: { tone: 'grape', price: 1999, discount: 20, perks: ['20% off all services', 'Reserved station', 'Free snack + drink', 'Event invites'], badge: 'bg-grape-500/15 text-grape-300', check: 'text-grape-300' },
};

export default function Memberships() {
  const { memberships, customers, addMembership } = useStore();
  const [showNew, setShowNew] = useState(false);
  const [form, setForm] = useState<{ customerName: string; tier: Membership['tier'] }>({ customerName: '', tier: 'silver' });

  const activeCount = memberships.filter((m) => m.status === 'active').length;
  const revenue = memberships.filter((m) => m.status === 'active').reduce((s, m) => s + m.price, 0);
  const expiringSoon = memberships.filter((m) => {
    const days = (new Date(m.endDate).getTime() - Date.now()) / 86400000;
    return days > 0 && days < 30;
  }).length;

  const submit = () => {
    if (!form.customerName) return;
    const cfg = tierConfig[form.tier];
    const start = new Date();
    const end = new Date(start.getFullYear(), start.getMonth() + 6, start.getDate());
    addMembership({
      tier: form.tier,
      customerName: form.customerName,
      startDate: start.toISOString().slice(0, 10),
      endDate: end.toISOString().slice(0, 10),
      price: cfg.price,
      discountPct: cfg.discount,
      status: 'active',
    });
    setShowNew(false);
    setForm({ customerName: '', tier: 'silver' });
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-4">
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider text-slate-400">Active</p>
          <p className="mt-1 font-display text-2xl font-semibold text-neon-300">{activeCount}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider text-slate-400">Expiring &lt;30d</p>
          <p className="mt-1 font-display text-2xl font-semibold text-amber-300">{expiringSoon}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider text-slate-400">MRR</p>
          <p className="mt-1 font-display text-2xl font-semibold text-grape-300">{formatINRExact(revenue)}</p>
        </div>
      </div>

      {/* Plans */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {(Object.keys(tierConfig) as Membership['tier'][]).map((tier) => {
          const cfg = tierConfig[tier];
          return (
            <div
              key={tier}
              className={`card relative overflow-hidden p-5 ${
                tier === 'gold' ? 'border-grape-500/30 shadow-grape' : 'card-hover'
              }`}
            >
              {tier === 'gold' && (
                <div className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-grape-500/20 blur-3xl" />
              )}
              <div className="relative flex items-center gap-2">
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${cfg.badge}`}>
                  <Crown className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-display text-lg font-semibold capitalize text-white">{tier}</p>
                  <p className="text-xs text-slate-500">{cfg.discount}% discount</p>
                </div>
              </div>
              <p className="relative mt-4 font-display text-3xl font-semibold text-white">
                {formatINRExact(cfg.price)}
                <span className="text-sm font-normal text-slate-500"> / 6mo</span>
              </p>
              <ul className="relative mt-4 space-y-2 text-sm">
                {cfg.perks.map((perk) => (
                  <li key={perk} className="flex items-center gap-2 text-slate-300">
                    <Check className={`h-4 w-4 ${cfg.check}`} /> {perk}
                  </li>
                ))}
              </ul>
              <button
                onClick={() => { setForm({ customerName: '', tier }); setShowNew(true); }}
                className={`relative mt-5 w-full ${tier === 'gold' ? 'btn bg-grape-500 text-white hover:bg-grape-400' : 'btn-secondary'}`}
              >
                <Sparkles className="h-4 w-4" /> Sell {tier}
              </button>
            </div>
          );
        })}
      </div>

      <Card
        title="Active Memberships"
        action={
          <button onClick={() => { setForm({ customerName: '', tier: 'silver' }); setShowNew(true); }} className="btn-primary !py-1.5 text-xs">
            <Plus className="h-3.5 w-3.5" /> New Membership
          </button>
        }
      >
        {memberships.length === 0 ? (
          <EmptyState icon={Crown} message="No memberships sold yet." />
        ) : (
          <div className="-mx-5 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-2 font-medium">Customer</th>
                  <th className="px-5 py-2 font-medium">Tier</th>
                  <th className="hidden px-5 py-2 font-medium sm:table-cell">Start</th>
                  <th className="hidden px-5 py-2 font-medium md:table-cell">End</th>
                  <th className="px-5 py-2 font-medium">Status</th>
                  <th className="px-5 py-2 text-right font-medium">Price</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {memberships.map((m) => (
                  <tr key={m.id} className="transition hover:bg-white/[0.02]">
                    <td className="px-5 py-3 font-medium text-white">{m.customerName}</td>
                    <td className="px-5 py-3">
                      <Badge tone={tierConfig[m.tier].tone}>
                        <Crown className="h-3 w-3" /> {m.tier}
                      </Badge>
                    </td>
                    <td className="hidden px-5 py-3 text-slate-400 sm:table-cell">{formatDate(m.startDate)}</td>
                    <td className="hidden px-5 py-3 text-slate-400 md:table-cell">{formatDate(m.endDate)}</td>
                    <td className="px-5 py-3">
                      <Badge tone={m.status === 'active' ? 'neon' : m.status === 'expired' ? 'amber' : 'rose'}>{m.status}</Badge>
                    </td>
                    <td className="px-5 py-3 text-right font-semibold text-white">{formatINRExact(m.price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {showNew && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-ink-950/70 backdrop-blur-sm" onClick={() => setShowNew(false)} />
          <div className="relative w-full max-w-sm rounded-2xl border border-white/10 bg-ink-850 p-5 shadow-2xl animate-fadeUp">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-white">New Membership</h3>
              <button onClick={() => setShowNew(false)} className="text-slate-400 hover:text-white" aria-label="Close">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3">
              <div>
                <label className="label">Customer</label>
                <select value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} className="input">
                  <option value="">Select customer…</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.name}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Tier</label>
                <select value={form.tier} onChange={(e) => setForm({ ...form, tier: e.target.value as Membership['tier'] })} className="input">
                  <option value="bronze">Bronze — {formatINRExact(499)}</option>
                  <option value="silver">Silver — {formatINRExact(999)}</option>
                  <option value="gold">Gold — {formatINRExact(1999)}</option>
                </select>
              </div>
              <div className="rounded-lg border border-white/5 bg-ink-900/50 p-3 text-xs text-slate-400">
                {tierConfig[form.tier].perks.map((p) => (
                  <p key={p} className="flex items-center gap-1.5 py-0.5">
                    <Check className="h-3 w-3 text-neon-400" /> {p}
                  </p>
                ))}
              </div>
            </div>
            <div className="mt-5 flex gap-2">
              <button onClick={() => setShowNew(false)} className="btn-ghost flex-1">Cancel</button>
              <button onClick={submit} className="btn-primary flex-1">
                <Check className="h-4 w-4" /> Issue
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
