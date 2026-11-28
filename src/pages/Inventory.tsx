import { useState, useMemo } from 'react';
import { Boxes, Search, Plus, X, Minus, AlertTriangle, Package } from 'lucide-react';
import { useStore } from '@/store';
import { Card, Badge, EmptyState } from '@/components/StatCard';
import { formatINRExact } from '@/utils/format';
import type { InventoryItem } from '@/types';

const catTone: Record<InventoryItem['category'], 'amber' | 'sky' | 'grape' | 'neon'> = {
  snack: 'amber',
  beverage: 'sky',
  accessory: 'grape',
  peripheral: 'neon',
};

export default function Inventory() {
  const { inventory, addInventoryItem, adjustStock } = useStore();
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<'all' | InventoryItem['category']>('all');
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState<{ name: string; category: InventoryItem['category']; stock: string; unitPrice: string; reorderLevel: string }>({
    name: '', category: 'snack', stock: '', unitPrice: '', reorderLevel: '5',
  });

  const filtered = useMemo(
    () =>
      inventory.filter((i) => {
        const matchQ = i.name.toLowerCase().includes(query.toLowerCase());
        const matchC = cat === 'all' || i.category === cat;
        return matchQ && matchC;
      }),
    [inventory, query, cat],
  );

  const lowStock = inventory.filter((i) => i.stock <= i.reorderLevel);
  const stockValue = inventory.reduce((s, i) => s + i.stock * i.unitPrice, 0);

  const submit = () => {
    if (!form.name) return;
    addInventoryItem({
      name: form.name,
      category: form.category,
      stock: Number(form.stock) || 0,
      unitPrice: Number(form.unitPrice) || 0,
      reorderLevel: Number(form.reorderLevel) || 0,
    });
    setForm({ name: '', category: 'snack', stock: '', unitPrice: '', reorderLevel: '5' });
    setShowAdd(false);
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-4">
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider text-slate-400">Items</p>
          <p className="mt-1 font-display text-2xl font-semibold text-white">{inventory.length}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider text-slate-400">Stock Value</p>
          <p className="mt-1 font-display text-2xl font-semibold text-neon-300">{formatINRExact(stockValue)}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider text-slate-400">Low Stock</p>
          <p className="mt-1 font-display text-2xl font-semibold text-amber-300">{lowStock.length}</p>
        </div>
      </div>

      {lowStock.length > 0 && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/[0.06] p-4">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
          <div>
            <p className="text-sm font-medium text-amber-200">Low stock alert</p>
            <p className="text-xs text-amber-200/70">
              {lowStock.map((i) => i.name).join(', ')} — reorder soon.
            </p>
          </div>
        </div>
      )}

      <Card
        title="Inventory Items"
        action={
          <button onClick={() => setShowAdd(true)} className="btn-primary !py-1.5 text-xs">
            <Plus className="h-3.5 w-3.5" /> Add Item
          </button>
        }
      >
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex flex-1 items-center gap-2 rounded-lg border border-white/10 bg-ink-900/70 px-3 py-2">
            <Search className="h-4 w-4 text-slate-500" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search items…"
              className="w-full bg-transparent text-sm text-white placeholder-slate-500 outline-none"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {(['all', 'snack', 'beverage', 'accessory', 'peripheral'] as const).map((c) => (
              <button
                key={c}
                onClick={() => setCat(c)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition ${
                  cat === c ? 'bg-neon-500/15 text-neon-300 ring-1 ring-neon-500/30' : 'text-slate-400 hover:bg-white/5'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState icon={Boxes} message="No items match your search." />
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((i) => {
              const low = i.stock <= i.reorderLevel;
              return (
                <div key={i.id} className="rounded-xl border border-white/5 bg-ink-900/40 p-4 transition hover:border-white/10">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-ink-700/60 text-slate-300">
                        <Package className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-white">{i.name}</p>
                        <Badge tone={catTone[i.category]}>{i.category}</Badge>
                      </div>
                    </div>
                    {low && <Badge tone="amber"><AlertTriangle className="h-3 w-3" /> low</Badge>}
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-3 border-t border-white/5 pt-3">
                    <div>
                      <p className="text-xs text-slate-500">Unit price</p>
                      <p className="font-display text-base font-semibold text-white">{formatINRExact(i.unitPrice)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">In stock</p>
                      <p className={`font-display text-base font-semibold ${low ? 'text-amber-300' : 'text-neon-300'}`}>{i.stock}</p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <button onClick={() => adjustStock(i.id, -1)} className="btn-ghost !px-2 !py-1 text-xs" aria-label="Remove one">
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="text-xs text-slate-500">Adjust</span>
                    <button onClick={() => adjustStock(i.id, 1)} className="btn-ghost !px-2 !py-1 text-xs" aria-label="Add one">
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-ink-950/70 backdrop-blur-sm" onClick={() => setShowAdd(false)} />
          <div className="relative w-full max-w-md rounded-2xl border border-white/10 bg-ink-850 p-5 shadow-2xl animate-fadeUp">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-white">Add Inventory Item</h3>
              <button onClick={() => setShowAdd(false)} className="text-slate-400 hover:text-white" aria-label="Close">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="label">Item name</label>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input" placeholder="e.g. Cold Coffee 300ml" />
              </div>
              <div>
                <label className="label">Category</label>
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as InventoryItem['category'] })} className="input">
                  <option value="snack">Snack</option>
                  <option value="beverage">Beverage</option>
                  <option value="accessory">Accessory</option>
                  <option value="peripheral">Peripheral</option>
                </select>
              </div>
              <div>
                <label className="label">Stock</label>
                <input type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} className="input" placeholder="0" />
              </div>
              <div>
                <label className="label">Unit price (₹)</label>
                <input type="number" value={form.unitPrice} onChange={(e) => setForm({ ...form, unitPrice: e.target.value })} className="input" placeholder="0" />
              </div>
              <div>
                <label className="label">Reorder level</label>
                <input type="number" value={form.reorderLevel} onChange={(e) => setForm({ ...form, reorderLevel: e.target.value })} className="input" placeholder="5" />
              </div>
            </div>
            <div className="mt-5 flex gap-2">
              <button onClick={() => setShowAdd(false)} className="btn-ghost flex-1">Cancel</button>
              <button onClick={submit} className="btn-primary flex-1">
                <Plus className="h-4 w-4" /> Add Item
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
