import { useState } from 'react';
import { Save, Store, Clock, Tag, Phone, MapPin, Check } from 'lucide-react';
import { useStore } from '@/store';
import { Card } from '@/components/StatCard';
import { formatINRExact } from '@/utils/format';
import type { AppSettings } from '@/types';

export default function Settings() {
  const { settings, setSettings } = useStore();
  const [form, setForm] = useState<AppSettings>(settings);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const update = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setSaved(false);
  };

  const save = async () => {
    if (saving) return;
    if (!form.cafeName.trim()) {
      setSaveError('Please enter a business name.');
      return;
    }
    const numericValues = [form.pcHourlyRate, form.ps5HourlyRate, form.ps5MultiplayerRate, form.taxPct, form.membershipDiscountPct];
    if (numericValues.some((value) => !Number.isFinite(value) || value < 0) || form.taxPct > 100 || form.membershipDiscountPct > 100) {
      setSaveError('Rates must be non-negative, and tax and membership discounts must be between 0 and 100.');
      return;
    }
    setSaving(true);
    setSaveError('');
    setSaved(false);
    try {
      await setSettings({ ...form, cafeName: form.cafeName.trim() });
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2500);
    } catch (error) {
      console.error('Settings save failed:', error);
      setSaveError('Could not save settings. Please check your connection and try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card title="Business Profile">
          <div className="space-y-4">
            <div>
              <label className="label"><Store className="mr-1 inline h-3 w-3" /> Café name</label>
              <input value={form.cafeName} onChange={(e) => update('cafeName', e.target.value)} className="input" />
            </div>
            <div>
              <label className="label"><Phone className="mr-1 inline h-3 w-3" /> Phone</label>
              <input value={form.phone} onChange={(e) => update('phone', e.target.value)} className="input" />
            </div>
            <div>
              <label className="label"><MapPin className="mr-1 inline h-3 w-3" /> Address</label>
              <textarea value={form.address} onChange={(e) => update('address', e.target.value)} rows={2} className="input resize-none" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label"><Clock className="mr-1 inline h-3 w-3" /> Opens</label>
                <input type="time" value={form.openingTime} onChange={(e) => update('openingTime', e.target.value)} className="input" />
              </div>
              <div>
                <label className="label"><Clock className="mr-1 inline h-3 w-3" /> Closes</label>
                <input type="time" value={form.closingTime} onChange={(e) => update('closingTime', e.target.value)} className="input" />
              </div>
            </div>
          </div>
        </Card>

        <Card title="Pricing & Rates">
          <div className="space-y-4">
            <div>
              <label className="label"><Tag className="mr-1 inline h-3 w-3" /> PC hourly rate (₹)</label>
              <input type="number" value={form.pcHourlyRate} onChange={(e) => update('pcHourlyRate', Number(e.target.value))} className="input" />
              <p className="mt-1 text-xs text-slate-500">4 PCs · monthly projection at 6h/day: {formatINRExact(form.pcHourlyRate * 6 * 30 * 4)}</p>
            </div>
            <div>
              <label className="label"><Tag className="mr-1 inline h-3 w-3" /> PS5 hourly rate (₹)</label>
              <input type="number" value={form.ps5HourlyRate} onChange={(e) => update('ps5HourlyRate', Number(e.target.value))} className="input" />
            </div>
            <div>
              <label className="label"><Tag className="mr-1 inline h-3 w-3" /> PS5 multiplayer rate (₹)</label>
              <input type="number" value={form.ps5MultiplayerRate} onChange={(e) => update('ps5MultiplayerRate', Number(e.target.value))} className="input" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Membership discount (%)</label>
                <input type="number" value={form.membershipDiscountPct} onChange={(e) => update('membershipDiscountPct', Number(e.target.value))} className="input" />
              </div>
              <div>
                <label className="label">Tax (%)</label>
                <input type="number" value={form.taxPct} onChange={(e) => update('taxPct', Number(e.target.value))} className="input" />
              </div>
            </div>
            <div>
              <label className="label">Currency</label>
              <select value={form.currency} onChange={(e) => update('currency', e.target.value)} className="input">
                <option value="INR">INR — Indian Rupee (₹)</option>
                <option value="USD">USD — US Dollar ($)</option>
                <option value="EUR">EUR — Euro (€)</option>
              </select>
            </div>
          </div>
        </Card>
      </div>

      <Card title="Station Configuration">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wider text-slate-500">
                <th className="py-2 font-medium">Station</th>
                <th className="py-2 font-medium">Type</th>
                <th className="py-2 font-medium">Specs</th>
                <th className="py-2 text-right font-medium">Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {[
                { id: 'PC-01', name: 'Rig Alpha', type: 'PC', specs: 'RTX 4070 · i7 · 32GB', rate: form.pcHourlyRate },
                { id: 'PC-02', name: 'Rig Bravo', type: 'PC', specs: 'RTX 4060 · i5 · 16GB', rate: form.pcHourlyRate },
                { id: 'PC-03', name: 'Rig Charlie', type: 'PC', specs: 'RTX 4070 Ti · i7 · 32GB', rate: form.pcHourlyRate },
                { id: 'PC-04', name: 'Rig Delta', type: 'PC', specs: 'RTX 3060 · i5 · 16GB', rate: form.pcHourlyRate },
                { id: 'PS5-01', name: 'Console One', type: 'PS5', specs: 'PS5 · 4K TV · DualSense', rate: form.ps5HourlyRate },
                { id: 'PS5-02', name: 'Console Two', type: 'PS5', specs: 'PS5 · 4K TV · DualSense ×2', rate: form.ps5HourlyRate },
              ].map((s) => (
                <tr key={s.id}>
                  <td className="py-3 font-medium text-white">{s.name}</td>
                  <td className="py-3 text-slate-300">{s.type}</td>
                  <td className="py-3 text-slate-400">{s.specs}</td>
                  <td className="py-3 text-right font-semibold text-neon-300">{formatINRExact(s.rate)}/hr</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {saveError && <p role="alert" className="text-right text-sm text-rose-300">{saveError}</p>}
      <div className="flex justify-end">
        <button onClick={() => void save()} disabled={saving} className={saved ? 'btn bg-neon-500/15 text-neon-300 ring-1 ring-neon-500/30' : 'btn-primary disabled:cursor-not-allowed disabled:opacity-60'}>
          {saving ? 'Saving…' : saved ? <><Check className="h-4 w-4" /> Saved</> : <><Save className="h-4 w-4" /> Save Settings</>}
        </button>
      </div>
    </div>
  );
}
