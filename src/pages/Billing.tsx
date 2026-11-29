import { useState, useMemo, useEffect } from 'react';
import { Receipt, Search, IndianRupee, Plus, X, Printer, Check } from 'lucide-react';
import { useStore } from '@/store';
import { Card, Badge, EmptyState } from '@/components/StatCard';
import { formatINRExact, formatTime, formatDate, formatDuration, getSessionMinutes } from '@/utils/format';
import type { Transaction } from '@/types';

const typeTone: Record<Transaction['type'], 'neon' | 'grape' | 'amber' | 'sky'> = {
  session: 'neon',
  membership: 'grape',
  snack: 'amber',
  topup: 'sky',
};

export default function Billing() {
  const { transactions, addTransaction, sessions, endSession, stations, markTransactionPaid } = useStore();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | Transaction['type']>('all');
  const [showNew, setShowNew] = useState(false);
  const [receipt, setReceipt] = useState<Transaction | null>(null);
  const [pendingMethods, setPendingMethods] = useState<Record<string, Transaction['method']>>({});

  // new invoice form
  const [form, setForm] = useState({
    customerName: '',
    stationName: '',
    type: 'session' as Transaction['type'],
    amount: '',
    method: 'cash' as Transaction['method'],
  });

  const filtered = useMemo(
    () =>
      transactions.filter((t) => {
        const matchQ =
          t.customerName.toLowerCase().includes(query.toLowerCase()) ||
          t.stationName.toLowerCase().includes(query.toLowerCase());
        const matchF = filter === 'all' || t.type === filter;
        return matchQ && matchF;
      }),
    [transactions, query, filter],
  );

  const totalRevenue = transactions
    .filter((t) => t.status === 'paid')
    .reduce((s, t) => s + t.amount, 0);
  const pendingTotal = transactions
    .filter((t) => t.status === 'pending')
    .reduce((s, t) => s + t.amount, 0);

  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const openSessions = sessions;

  const submitInvoice = () => {
    const amount = Number(form.amount);
    if (!form.customerName || !amount) return;
    addTransaction({
      customerName: form.customerName,
      stationName: form.stationName || 'Counter',
      type: form.type,
      amount,
      method: form.method,
    });
    setForm({ customerName: '', stationName: '', type: 'session', amount: '', method: 'cash' });
    setShowNew(false);
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider text-slate-400">Total Collected</p>
          <p className="mt-1 font-display text-2xl font-semibold text-neon-300">
            {formatINRExact(totalRevenue)}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider text-slate-400">Pending</p>
          <p className="mt-1 font-display text-2xl font-semibold text-amber-300">
            {formatINRExact(pendingTotal)}
          </p>
        </div>
        <div className="card p-4 col-span-2 sm:col-span-1">
          <p className="text-xs uppercase tracking-wider text-slate-400">Transactions</p>
          <p className="mt-1 font-display text-2xl font-semibold text-white">{transactions.length}</p>
        </div>
      </div>

      {/* Open sessions to bill */}
      {openSessions.length > 0 && (
        <Card title="Open Sessions — Quick Checkout">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {openSessions.map((s) => {
              const minutes = getSessionMinutes(s.startTime, s.minutesUsed, s.status === 'running', now);
              const amount = (s.ratePerHour / 60) * minutes;
              return (
                <div
                  key={s.id}
                  className="rounded-lg border border-white/5 bg-ink-900/40 p-3"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-white">{s.customerName}</p>
                    <Badge tone={s.status === 'running' ? 'neon' : 'amber'}>{s.status}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {s.stationName} · {formatDuration(minutes)}
                  </p>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="font-display text-lg font-semibold text-white">
                      {formatINRExact(amount)}
                    </span>
                    <button
                      onClick={async (event) => {
                        const button = event.currentTarget;
                        button.disabled = true;
                        try {
                          const tx = await endSession(s.id);
                          if (tx) setReceipt(tx);
                        } finally {
                          button.disabled = false;
                        }
                      }}
                      className="btn-primary !py-1.5 !px-3 text-xs"
                    >
                      <IndianRupee className="h-3.5 w-3.5" /> Checkout
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      <Card
        title="All Transactions"
        action={
          <button onClick={() => setShowNew(true)} className="btn-primary !py-1.5 text-xs">
            <Plus className="h-3.5 w-3.5" /> New Invoice
          </button>
        }
      >
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex flex-1 items-center gap-2 rounded-lg border border-white/10 bg-ink-900/70 px-3 py-2">
            <Search className="h-4 w-4 text-slate-500" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search customer or station…"
              className="w-full bg-transparent text-sm text-white placeholder-slate-500 outline-none"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {(['all', 'session', 'snack', 'membership', 'topup'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  filter === f
                    ? 'bg-neon-500/15 text-neon-300 ring-1 ring-neon-500/30'
                    : 'text-slate-400 hover:bg-white/5'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState icon={Receipt} message="No transactions match your search." />
        ) : (
          <div className="-mx-5 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-2 font-medium">Invoice</th>
                  <th className="px-5 py-2 font-medium">Customer</th>
                  <th className="hidden px-5 py-2 font-medium sm:table-cell">Station</th>
                  <th className="hidden px-5 py-2 font-medium md:table-cell">Type</th>
                  <th className="hidden px-5 py-2 font-medium lg:table-cell">Method</th>
                  <th className="px-5 py-2 font-medium">Status</th>
                  <th className="px-5 py-2 text-right font-medium">Amount</th>
                  <th className="px-5 py-2 font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filtered.map((t) => (
                  <tr key={t.id} className="transition hover:bg-white/[0.02]">
                    <td className="px-5 py-3">
                      <p className="font-mono text-xs text-slate-400">#{t.id.toUpperCase()}</p>
                      <p className="text-xs text-slate-600">{formatDate(t.time)} · {formatTime(t.time)}</p>
                    </td>
                    <td className="px-5 py-3 font-medium text-white">{t.customerName}</td>
                    <td className="hidden px-5 py-3 text-slate-300 sm:table-cell">{t.stationName}</td>
                    <td className="hidden px-5 py-3 md:table-cell">
                      <Badge tone={typeTone[t.type]}>{t.type}</Badge>
                    </td>
                    <td className="hidden px-5 py-3 text-slate-400 lg:table-cell">{t.method}</td>
                    <td className="px-5 py-3">
                      <Badge tone={t.status === 'paid' ? 'neon' : 'amber'}>{t.status}</Badge>
                    </td>
                    <td className="px-5 py-3 text-right font-semibold text-white">
                      {formatINRExact(t.amount)}
                    </td>
                    <td className="px-5 py-3">
                      {t.status === 'pending' && (
                        <div className="flex items-center gap-2">
                          <select
                            aria-label={`Payment method for ${t.customerName}`}
                            value={pendingMethods[t.id] || t.method}
                            onChange={(e) => setPendingMethods((current) => ({ ...current, [t.id]: e.target.value as Transaction['method'] }))}
                            className="rounded-md border border-white/10 bg-ink-900 px-2 py-1 text-xs text-white"
                          >
                            <option value="cash">Cash</option>
                            <option value="upi">UPI</option>
                            <option value="card">Card</option>
                          </select>
                          <button onClick={() => void markTransactionPaid(t.id, pendingMethods[t.id] || t.method)} className="btn-primary !px-2 !py-1 text-xs">Mark paid</button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* New invoice modal */}
      {showNew && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-ink-950/70 backdrop-blur-sm" onClick={() => setShowNew(false)} />
          <div className="relative w-full max-w-md rounded-2xl border border-white/10 bg-ink-850 p-5 shadow-2xl animate-fadeUp">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-white">New Invoice</h3>
              <button onClick={() => setShowNew(false)} className="text-slate-400 hover:text-white" aria-label="Close">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="label">Customer name</label>
                <input
                  value={form.customerName}
                  onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                  className="input"
                  placeholder="e.g. Aarav Mehta"
                />
              </div>
              <div>
                <label className="label">Station</label>
                <select
                  value={form.stationName}
                  onChange={(e) => setForm({ ...form, stationName: e.target.value })}
                  className="input"
                >
                  <option value="">Counter sale</option>
                  {stations.map((s) => (
                    <option key={s.id} value={s.name}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Type</label>
                <select
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value as Transaction['type'] })}
                  className="input"
                >
                  <option value="session">Session</option>
                  <option value="snack">Snack / Beverage</option>
                  <option value="membership">Membership</option>
                  <option value="topup">Wallet Top-up</option>
                </select>
              </div>
              <div>
                <label className="label">Amount (₹)</label>
                <input
                  type="number"
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  className="input"
                  placeholder="0"
                />
              </div>
              <div>
                <label className="label">Method</label>
                <select
                  value={form.method}
                  onChange={(e) => setForm({ ...form, method: e.target.value as Transaction['method'] })}
                  className="input"
                >
                  <option value="cash">Cash</option>
                  <option value="upi">UPI</option>
                  <option value="card">Card</option>
                </select>
              </div>
            </div>
            <div className="mt-5 flex gap-2">
              <button onClick={() => setShowNew(false)} className="btn-ghost flex-1">Cancel</button>
              <button onClick={submitInvoice} className="btn-primary flex-1">
                <Check className="h-4 w-4" /> Create Invoice
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Receipt modal */}
      {receipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-ink-950/70 backdrop-blur-sm" onClick={() => setReceipt(null)} />
          <div className="relative w-full max-w-sm rounded-2xl border border-neon-500/20 bg-ink-850 p-6 shadow-neon animate-fadeUp">
            <div className="text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-neon-500/15 text-neon-300">
                <Check className="h-6 w-6" />
              </div>
              <h3 className="font-display text-lg font-semibold text-white">Payment Received</h3>
              <p className="text-xs text-slate-500">Receipt #{receipt.id.toUpperCase()}</p>
            </div>
            <div className="mt-5 space-y-2 text-sm">
              <Row label="Customer" value={receipt.customerName} />
              <Row label="Station" value={receipt.stationName} />
              <Row label="Type" value={receipt.type} />
              <Row label="Method" value={receipt.method} />
              <div className="my-2 border-t border-dashed border-white/10" />
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Total</span>
                <span className="font-display text-2xl font-semibold text-neon-300">
                  {formatINRExact(receipt.amount)}
                </span>
              </div>
            </div>
            <div className="mt-5 flex gap-2">
              <button onClick={() => setReceipt(null)} className="btn-ghost flex-1">Close</button>
              <button onClick={() => window.print()} className="btn-secondary flex-1">
                <Printer className="h-4 w-4" /> Print
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-slate-400">{label}</span>
      <span className="font-medium capitalize text-white">{value}</span>
    </div>
  );
}
