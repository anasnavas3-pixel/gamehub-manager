import { useState } from 'react';
import { Wallet, Plus, X, TrendingDown } from 'lucide-react';
import { useStore } from '@/store';
import { Card, Badge, EmptyState } from '@/components/StatCard';
import { formatINRExact, formatDate } from '@/utils/format';
import type { Expense } from '@/types';

const catTone: Record<Expense['category'], 'grape' | 'amber' | 'sky' | 'rose' | 'neon' | 'slate'> = {
  rent: 'grape',
  electricity: 'amber',
  salary: 'sky',
  maintenance: 'rose',
  supplies: 'neon',
  other: 'slate',
};

export default function Expenses() {
  const { expenses, addExpense } = useStore();
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState<{ date: string; category: Expense['category']; description: string; amount: string }>({
    date: new Date().toISOString().slice(0, 10),
    category: 'other',
    description: '',
    amount: '',
  });

  const total = expenses.reduce((s, e) => s + e.amount, 0);
  const byCat = expenses.reduce<Record<string, number>>((acc, e) => {
    acc[e.category] = (acc[e.category] ?? 0) + e.amount;
    return acc;
  }, {});
  const topCat = Object.entries(byCat).sort((a, b) => b[1] - a[1])[0];

  const submit = () => {
    if (!form.description || !form.amount) return;
    addExpense({
      date: form.date,
      category: form.category,
      description: form.description,
      amount: Number(form.amount) || 0,
    });
    setForm({ date: new Date().toISOString().slice(0, 10), category: 'other', description: '', amount: '' });
    setShowAdd(false);
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-4">
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider text-slate-400">Total Expenses</p>
          <p className="mt-1 font-display text-2xl font-semibold text-rose-300">{formatINRExact(total)}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider text-slate-400">Entries</p>
          <p className="mt-1 font-display text-2xl font-semibold text-white">{expenses.length}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider text-slate-400">Top Category</p>
          <p className="mt-1 font-display text-base font-semibold capitalize text-grape-300">{topCat?.[0] ?? '—'}</p>
        </div>
      </div>

      {/* Breakdown bar */}
      <Card title="Expense Breakdown">
        <div className="flex h-3 w-full overflow-hidden rounded-full bg-ink-700/40">
          {Object.entries(byCat).map(([cat, amt]) => {
            const pct = (amt / total) * 100;
            const colors: Record<string, string> = {
              rent: 'bg-grape-500', electricity: 'bg-amber-500', salary: 'bg-sky-500',
              maintenance: 'bg-rose-500', supplies: 'bg-neon-500', other: 'bg-slate-500',
            };
            return <div key={cat} className={colors[cat]} style={{ width: `${pct}%` }} title={`${cat}: ${formatINRExact(amt)}`} />;
          })}
        </div>
        <div className="mt-3 flex flex-wrap gap-3 text-xs">
          {Object.entries(byCat).map(([cat, amt]) => (
            <span key={cat} className="flex items-center gap-1.5 text-slate-400">
              <span className={`h-2.5 w-2.5 rounded-full ${catTone[cat as Expense['category']] === 'grape' ? 'bg-grape-500' : catTone[cat as Expense['category']] === 'amber' ? 'bg-amber-500' : catTone[cat as Expense['category']] === 'sky' ? 'bg-sky-500' : catTone[cat as Expense['category']] === 'rose' ? 'bg-rose-500' : catTone[cat as Expense['category']] === 'neon' ? 'bg-neon-500' : 'bg-slate-500'}`} />
              <span className="capitalize">{cat}</span>
              <span className="text-slate-600">{formatINRExact(amt)}</span>
            </span>
          ))}
        </div>
      </Card>

      <Card
        title="Expense Log"
        action={
          <button onClick={() => setShowAdd(true)} className="btn-primary !py-1.5 text-xs">
            <Plus className="h-3.5 w-3.5" /> Add Expense
          </button>
        }
      >
        {expenses.length === 0 ? (
          <EmptyState icon={Wallet} message="No expenses recorded." />
        ) : (
          <div className="-mx-5 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-2 font-medium">Date</th>
                  <th className="px-5 py-2 font-medium">Category</th>
                  <th className="px-5 py-2 font-medium">Description</th>
                  <th className="px-5 py-2 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {expenses.map((e) => (
                  <tr key={e.id} className="transition hover:bg-white/[0.02]">
                    <td className="px-5 py-3 text-slate-400">{formatDate(e.date)}</td>
                    <td className="px-5 py-3"><Badge tone={catTone[e.category]}>{e.category}</Badge></td>
                    <td className="px-5 py-3 text-white">{e.description}</td>
                    <td className="px-5 py-3 text-right font-semibold text-rose-300">
                      <span className="inline-flex items-center gap-1">
                        <TrendingDown className="h-3.5 w-3.5" /> {formatINRExact(e.amount)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-ink-950/70 backdrop-blur-sm" onClick={() => setShowAdd(false)} />
          <div className="relative w-full max-w-md rounded-2xl border border-white/10 bg-ink-850 p-5 shadow-2xl animate-fadeUp">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-white">Add Expense</h3>
              <button onClick={() => setShowAdd(false)} className="text-slate-400 hover:text-white" aria-label="Close">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div>
                <label className="label">Date</label>
                <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="input" />
              </div>
              <div>
                <label className="label">Category</label>
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as Expense['category'] })} className="input">
                  <option value="rent">Rent</option>
                  <option value="electricity">Electricity</option>
                  <option value="salary">Salary</option>
                  <option value="maintenance">Maintenance</option>
                  <option value="supplies">Supplies</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div className="col-span-2">
                <label className="label">Description</label>
                <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input" placeholder="e.g. Monthly internet bill" />
              </div>
              <div className="col-span-2">
                <label className="label">Amount (₹)</label>
                <input type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="input" placeholder="0" />
              </div>
            </div>
            <div className="mt-5 flex gap-2">
              <button onClick={() => setShowAdd(false)} className="btn-ghost flex-1">Cancel</button>
              <button onClick={submit} className="btn-primary flex-1">
                <Plus className="h-4 w-4" /> Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
