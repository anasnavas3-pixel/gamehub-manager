import { useState, useMemo } from 'react';
import { Users, Search, Plus, X, Crown, Phone, Mail, IndianRupee } from 'lucide-react';
import { useStore } from '@/store';
import { Card, Badge, EmptyState } from '@/components/StatCard';
import { formatINRExact, relativeTime } from '@/utils/format';
import type { Customer } from '@/types';

const tierTone: Record<Customer['membershipTier'], 'slate' | 'amber' | 'sky' | 'grape'> = {
  none: 'slate',
  bronze: 'amber',
  silver: 'sky',
  gold: 'grape',
};

export default function Customers() {
  const { customers, addCustomer } = useStore();
  const [query, setQuery] = useState('');
  const [tierFilter, setTierFilter] = useState<'all' | Customer['membershipTier']>('all');
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', email: '', membershipTier: 'none' as Customer['membershipTier'], balance: '0' });

  const filtered = useMemo(
    () =>
      customers.filter((c) => {
        const q = query.toLowerCase();
        const matchQ = c.name.toLowerCase().includes(q) || c.phone.includes(query);
        const matchT = tierFilter === 'all' || c.membershipTier === tierFilter;
        return matchQ && matchT;
      }),
    [customers, query, tierFilter],
  );

  const goldCount = customers.filter((c) => c.membershipTier === 'gold').length;
  const totalSpent = customers.reduce((s, c) => s + c.totalSpent, 0);

  const submit = () => {
    if (!form.name || !form.phone) return;
    addCustomer({
      name: form.name,
      phone: form.phone,
      email: form.email || undefined,
      membershipTier: form.membershipTier,
      balance: Number(form.balance) || 0,
    });
    setForm({ name: '', phone: '', email: '', membershipTier: 'none', balance: '0' });
    setShowAdd(false);
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-4">
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider text-slate-400">Total Customers</p>
          <p className="mt-1 font-display text-2xl font-semibold text-white">{customers.length}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider text-slate-400">Gold Members</p>
          <p className="mt-1 font-display text-2xl font-semibold text-grape-300">{goldCount}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider text-slate-400">Lifetime Value</p>
          <p className="mt-1 font-display text-2xl font-semibold text-neon-300">{formatINRExact(totalSpent)}</p>
        </div>
      </div>

      <Card
        title="Customer Directory"
        action={
          <button onClick={() => setShowAdd(true)} className="btn-primary !py-1.5 text-xs">
            <Plus className="h-3.5 w-3.5" /> Add Customer
          </button>
        }
      >
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex flex-1 items-center gap-2 rounded-lg border border-white/10 bg-ink-900/70 px-3 py-2">
            <Search className="h-4 w-4 text-slate-500" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name or phone…"
              className="w-full bg-transparent text-sm text-white placeholder-slate-500 outline-none"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {(['all', 'gold', 'silver', 'bronze', 'none'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTierFilter(t)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition ${
                  tierFilter === t ? 'bg-grape-500/15 text-grape-300 ring-1 ring-grape-500/30' : 'text-slate-400 hover:bg-white/5'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState icon={Users} message="No customers found." />
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((c) => (
              <div key={c.id} className="rounded-xl border border-white/5 bg-ink-900/40 p-4 transition hover:border-white/10">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-ink-600 to-ink-800 text-sm font-semibold text-white ring-1 ring-white/10">
                      {c.name.split(' ').map((n) => n[0]).slice(0, 2).join('')}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-white">{c.name}</p>
                      <p className="text-xs text-slate-500">Last visit {relativeTime(c.lastVisit)}</p>
                    </div>
                  </div>
                  <Badge tone={tierTone[c.membershipTier]}>
                    {c.membershipTier !== 'none' && <Crown className="h-3 w-3" />}
                    {c.membershipTier}
                  </Badge>
                </div>
                <div className="mt-3 space-y-1.5 text-xs text-slate-400">
                  <p className="flex items-center gap-2"><Phone className="h-3.5 w-3.5 text-slate-500" /> {c.phone}</p>
                  {c.email && <p className="flex items-center gap-2"><Mail className="h-3.5 w-3.5 text-slate-500" /> {c.email}</p>}
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 border-t border-white/5 pt-3 text-center">
                  <div>
                    <p className="text-xs text-slate-500">Visits</p>
                    <p className="font-display text-base font-semibold text-white">{c.visits}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Spent</p>
                    <p className="font-display text-base font-semibold text-neon-300">{formatINRExact(c.totalSpent)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Balance</p>
                    <p className={`font-display text-base font-semibold ${c.balance > 0 ? 'text-amber-300' : 'text-slate-400'}`}>
                      {formatINRExact(c.balance)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-ink-950/70 backdrop-blur-sm" onClick={() => setShowAdd(false)} />
          <div className="relative w-full max-w-md rounded-2xl border border-white/10 bg-ink-850 p-5 shadow-2xl animate-fadeUp">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-white">Add Customer</h3>
              <button onClick={() => setShowAdd(false)} className="text-slate-400 hover:text-white" aria-label="Close">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="label">Full name</label>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input" placeholder="e.g. Aarav Mehta" />
              </div>
              <div>
                <label className="label">Phone</label>
                <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input" placeholder="+91…" />
              </div>
              <div>
                <label className="label">Wallet balance (₹)</label>
                <input type="number" value={form.balance} onChange={(e) => setForm({ ...form, balance: e.target.value })} className="input" placeholder="0" />
              </div>
              <div className="col-span-2">
                <label className="label">Email (optional)</label>
                <input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input" placeholder="name@mail.com" />
              </div>
              <div className="col-span-2">
                <label className="label">Membership tier</label>
                <select value={form.membershipTier} onChange={(e) => setForm({ ...form, membershipTier: e.target.value as Customer['membershipTier'] })} className="input">
                  <option value="none">None</option>
                  <option value="bronze">Bronze</option>
                  <option value="silver">Silver</option>
                  <option value="gold">Gold</option>
                </select>
              </div>
            </div>
            <div className="mt-5 flex gap-2">
              <button onClick={() => setShowAdd(false)} className="btn-ghost flex-1">Cancel</button>
              <button onClick={submit} className="btn-primary flex-1">
                <IndianRupee className="h-4 w-4" /> Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
