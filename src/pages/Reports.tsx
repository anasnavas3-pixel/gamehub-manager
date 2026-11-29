import { useMemo } from 'react';
import { BarChart3, TrendingUp, TrendingDown, Monitor, Gamepad2, Coffee, Download } from 'lucide-react';
import { useStore } from '@/store';
import { Card, Badge } from '@/components/StatCard';
import { formatINR, formatINRExact } from '@/utils/format';

export default function Reports() {
  const { transactions, expenses, customers } = useStore();

  const paidTransactions = transactions.filter((t) => t.status === 'paid');
  const revenue = paidTransactions.reduce((sum, t) => sum + t.amount, 0);
  const totalExpenses = expenses.reduce((sum, expense) => sum + expense.amount, 0);
  const profit = revenue - totalExpenses;
  const margin = revenue > 0 ? (profit / revenue) * 100 : 0;

  const lastSevenDays = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - index));
    const dayKey = date.toDateString();
    const dayTransactions = paidTransactions.filter(
      (transaction) => new Date(transaction.time).toDateString() === dayKey,
    );
    return {
      day: date.toLocaleDateString('en-IN', { weekday: 'short' }),
      total: dayTransactions.reduce((sum, transaction) => sum + transaction.amount, 0),
    };
  });
  const weeklyTotals = lastSevenDays.map((day) => ({ label: day.day, value: day.total }));
  const weeklyTotal = lastSevenDays.reduce((sum, day) => sum + day.total, 0);

  const pcShare = paidTransactions
    .filter((t) => t.type === 'session' && /pc|rig/i.test(t.stationName))
    .reduce((sum, t) => sum + t.amount, 0);
  const ps5Share = paidTransactions
    .filter((t) => t.type === 'session' && /ps5|console/i.test(t.stationName))
    .reduce((sum, t) => sum + t.amount, 0);
  const snackShare = paidTransactions
    .filter((t) => t.type === 'snack')
    .reduce((sum, t) => sum + t.amount, 0);
  const otherShare = Math.max(0, revenue - pcShare - ps5Share - snackShare);
  const revenueMixTotal = pcShare + ps5Share + snackShare + otherShare;

  const topCustomers = [...customers].sort((a, b) => b.totalSpent - a.totalSpent).slice(0, 5);

  const sharePct = (n: number) => (revenueMixTotal > 0 ? (n / revenueMixTotal) * 100 : 0);

  return (
    <div className="space-y-5">
      {/* P&L summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card p-5">
          <div className="flex items-center gap-2 text-slate-400"><TrendingUp className="h-4 w-4 text-neon-400" /><p className="text-xs uppercase tracking-wider">Recorded Revenue</p></div>
          <p className="mt-2 font-display text-2xl font-semibold text-neon-300">{formatINRExact(revenue)}</p>
        </div>
        <div className="card p-5">
          <div className="flex items-center gap-2 text-slate-400"><TrendingDown className="h-4 w-4 text-rose-400" /><p className="text-xs uppercase tracking-wider">Recorded Expenses</p></div>
          <p className="mt-2 font-display text-2xl font-semibold text-rose-300">{formatINRExact(totalExpenses)}</p>
        </div>
        <div className="card p-5">
          <div className="flex items-center gap-2 text-slate-400"><BarChart3 className="h-4 w-4 text-grape-400" /><p className="text-xs uppercase tracking-wider">Recorded Profit</p></div>
          <p className="mt-2 font-display text-2xl font-semibold text-white">{formatINRExact(profit)}</p>
        </div>
        <div className="card p-5">
          <div className="flex items-center gap-2 text-slate-400"><BarChart3 className="h-4 w-4 text-sky-400" /><p className="text-xs uppercase tracking-wider">Margin</p></div>
          <p className="mt-2 font-display text-2xl font-semibold text-sky-300">{margin.toFixed(1)}%</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card title="Revenue — Last 7 Days" className="lg:col-span-2" action={<Badge tone="neon">{formatINR(weeklyTotal)}</Badge>}>
          <div className="flex h-[200px] items-end gap-3">
            {weeklyTotals.map((w) => {
              const max = Math.max(...weeklyTotals.map((x) => x.value));
              const pct = (w.value / max) * 100;
              return (
                <div key={w.label} className="group flex flex-1 flex-col items-center justify-end gap-2">
                  <div className="relative flex w-full flex-1 items-end justify-center">
                    <div
                      className="w-full max-w-[36px] rounded-t-md transition-all duration-300 group-hover:brightness-125"
                      style={{ height: `${pct}%`, background: 'linear-gradient(to top, #06e85e, #8b3df0)', boxShadow: '0 0 18px -4px rgba(6,232,94,0.4)' }}
                    />
                    <div className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-ink-700 px-2 py-1 text-[10px] font-medium text-white opacity-0 transition group-hover:opacity-100">
                      {formatINRExact(w.value)}
                    </div>
                  </div>
                  <span className="text-[10px] text-slate-500">{w.label}</span>
                </div>
              );
            })}
          </div>
        </Card>

        <Card title="Revenue Mix — All Time">
          <div className="space-y-4">
            <ShareRow icon={Monitor} label="PC Gaming" amount={pcShare} pct={sharePct(pcShare)} color="bg-neon-500" text="text-neon-300" />
            <ShareRow icon={Gamepad2} label="PS5 Gaming" amount={ps5Share} pct={sharePct(ps5Share)} color="bg-grape-500" text="text-grape-300" />
            <ShareRow icon={Coffee} label="Snacks & Drinks" amount={snackShare} pct={sharePct(snackShare)} color="bg-amber-500" text="text-amber-300" />
            <ShareRow icon={BarChart3} label="Memberships & Other" amount={otherShare} pct={sharePct(otherShare)} color="bg-sky-500" text="text-sky-300" />
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card title="Top Customers" action={<button className="btn-ghost !py-1.5 text-xs"><Download className="h-3.5 w-3.5" /> Export</button>}>
          <div className="space-y-2">
            {topCustomers.map((c, i) => (
              <div key={c.id} className="flex items-center gap-3 rounded-lg border border-white/5 bg-ink-900/40 p-3">
                <span className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${i === 0 ? 'bg-amber-500/20 text-amber-300' : i === 1 ? 'bg-slate-400/20 text-slate-300' : i === 2 ? 'bg-amber-700/20 text-amber-500' : 'bg-ink-700/60 text-slate-400'}`}>
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-white">{c.name}</p>
                  <p className="text-xs text-slate-500">{c.visits} visits · {c.membershipTier} member</p>
                </div>
                <span className="font-display text-sm font-semibold text-neon-300">{formatINRExact(c.totalSpent)}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Revenue Breakdown">
          <div className="-mx-5 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-2 font-medium">Category</th>
                  <th className="px-5 py-2 font-medium">Value</th>
                  <th className="px-5 py-2 text-right font-medium">Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                <tr><td className="px-5 py-3 text-white">PC Sessions (named PC/Rig)</td><td className="px-5 py-3 text-slate-300">{formatINRExact(pcShare)}</td><td className="px-5 py-3 text-right text-neon-300">{sharePct(pcShare).toFixed(0)}%</td></tr>
                <tr><td className="px-5 py-3 text-white">PS5 Sessions (named PS5/Console)</td><td className="px-5 py-3 text-slate-300">{formatINRExact(ps5Share)}</td><td className="px-5 py-3 text-right text-grape-300">{sharePct(ps5Share).toFixed(0)}%</td></tr>
                <tr><td className="px-5 py-3 text-white">Snacks & Drinks</td><td className="px-5 py-3 text-slate-300">{formatINRExact(snackShare)}</td><td className="px-5 py-3 text-right text-amber-300">{sharePct(snackShare).toFixed(0)}%</td></tr>
                <tr><td className="px-5 py-3 text-white">Memberships & Other</td><td className="px-5 py-3 text-slate-300">{formatINRExact(otherShare)}</td><td className="px-5 py-3 text-right text-sky-300">{sharePct(otherShare).toFixed(0)}%</td></tr>
                <tr className="border-t border-white/10"><td className="px-5 py-3 font-semibold text-white">All-Time Total</td><td className="px-5 py-3 font-semibold text-white">{formatINRExact(revenue)}</td><td className="px-5 py-3 text-right font-semibold text-white">100%</td></tr>
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}

function ShareRow({ icon: Icon, label, amount, pct, color, text }: { icon: typeof Monitor; label: string; amount: number; pct: number; color: string; text: string }) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-sm">
        <span className="flex items-center gap-2 text-slate-300"><Icon className={`h-4 w-4 ${text}`} /> {label}</span>
        <span className="font-semibold text-white">{formatINRExact(amount)}</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-ink-700/40">
        <div className={`h-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <p className={`mt-1 text-right text-xs ${text}`}>{pct.toFixed(0)}%</p>
    </div>
  );
}
