import { useCallback, useEffect, useState } from 'react';
import { MonitorCog, Wifi, WifiOff, ShieldCheck, Copy, RefreshCw, Lock, Clock3, Gamepad2, AlertTriangle } from 'lucide-react';
import { useStore } from '@/store';
import { supabase } from '@/lib/supabase';

type DeviceRow = {
  id: string;
  station_id: string;
  device_family: 'pc' | 'ps5' | 'xbox';
  control_mode: 'manual' | 'automatic';
  connection_status: 'unknown' | 'online' | 'offline';
  device_label: string | null;
  last_seen_at: string | null;
  agent_version: string | null;
};

export default function DeviceControl() {
  const { businessId, role, stations, user } = useStore();
  const [devices, setDevices] = useState<DeviceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState<string | null>(null);
  const [pairingCode, setPairingCode] = useState<{ stationName: string; code: string; expiresAt: string } | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!businessId) return;
    setLoading(true);
    const { data, error: loadError } = await supabase.from('gaming_devices')
      .select('id,station_id,device_family,control_mode,connection_status,device_label,last_seen_at,agent_version')
      .eq('business_id', businessId)
      .order('created_at', { ascending: true });
    if (loadError) setError(loadError.message);
    else setDevices((data ?? []) as DeviceRow[]);
    setLoading(false);
  }, [businessId]);

  useEffect(() => { void refresh(); }, [refresh]);

  const pairPc = async (stationId: string, stationName: string) => {
    if (!businessId) return;
    setWorking(stationId); setError(null); setMessage(null); setPairingCode(null);
    const { data, error: invokeError } = await supabase.functions.invoke('device-agent', {
      body: { action: 'create_pairing', business_id: businessId, station_id: stationId },
    });
    if (invokeError || data?.error) {
      setError(data?.error || invokeError?.message || 'Could not create a pairing code.');
    } else {
      setPairingCode({ stationName, code: String(data.pairing_code), expiresAt: String(data.expires_at) });
      setMessage('Pairing code created. It can be used once and expires in five minutes.');
      await refresh();
    }
    setWorking(null);
  };

  const queueLock = async (device: DeviceRow) => {
    if (!businessId || !user) return;
    setWorking(device.id); setError(null); setMessage(null);
    const { error: insertError } = await supabase.from('device_commands').insert({
      business_id: businessId,
      device_id: device.id,
      command_type: 'lock_session',
      command_status: 'queued',
      requested_by: user.id,
      idempotency_key: crypto.randomUUID(),
    });
    if (insertError) setError(insertError.message);
    else setMessage(`Lock request queued for ${device.device_label || 'the PC'}. It will run when the agent next checks in.`);
    setWorking(null);
  };

  const copyCode = async () => {
    if (!pairingCode) return;
    await navigator.clipboard.writeText(pairingCode.code);
    setMessage('Pairing code copied.');
  };

  const isOnline = (device: DeviceRow) =>
    device.connection_status === 'online' && !!device.last_seen_at &&
    Date.now() - new Date(device.last_seen_at).getTime() < 90_000;

  if (role !== 'owner' && role !== 'manager') {
    return <div className="card p-6 text-sm text-slate-300">Device controls are available to café owners and managers only.</div>;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm text-slate-400">Register and monitor café devices over Wi-Fi.</p>
          <p className="mt-1 text-xs text-slate-500">No router port forwarding is required. Keep devices on a trusted staff/device Wi-Fi network.</p>
        </div>
        <button onClick={() => void refresh()} disabled={loading} className="btn-secondary inline-flex items-center justify-center gap-2">
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="card p-4"><p className="text-xs text-slate-400">Registered PCs</p><p className="mt-1 font-display text-2xl text-white">{devices.filter(d => d.device_family === 'pc').length}</p></div>
        <div className="card p-4"><p className="text-xs text-slate-400">Online now</p><p className="mt-1 font-display text-2xl text-neon-300">{devices.filter(isOnline).length}</p></div>
        <div className="card p-4"><p className="text-xs text-slate-400">Console stations</p><p className="mt-1 font-display text-2xl text-white">{stations.filter(s => s.type !== 'pc').length}</p></div>
      </div>

      {error && <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300">{error}</div>}
      {message && <div className="rounded-xl border border-neon-500/20 bg-neon-500/5 p-3 text-sm text-neon-200">{message}</div>}

      {pairingCode && (
        <section className="card space-y-3 border-neon-500/30 p-5">
          <div className="flex items-center gap-2 text-neon-300"><ShieldCheck className="h-5 w-5" /><h2 className="font-semibold">Pair {pairingCode.stationName}</h2></div>
          <p className="text-sm text-slate-400">Enter this one-time code in the GameHub Windows Agent on that PC. It expires at {new Date(pairingCode.expiresAt).toLocaleTimeString()}.</p>
          <div className="flex items-center justify-between rounded-xl border border-white/10 bg-ink-950 px-4 py-3">
            <span className="font-mono text-2xl font-bold tracking-[0.25em] text-white">{pairingCode.code}</span>
            <button onClick={() => void copyCode()} className="btn-secondary inline-flex items-center gap-2"><Copy className="h-4 w-4" /> Copy</button>
          </div>
          <p className="text-xs text-amber-300">Keep this code private. It can pair only one device and cannot be reused.</p>
        </section>
      )}

      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-white">Windows gaming PCs</h2>
        {stations.filter(s => s.type === 'pc').length === 0 && <div className="card p-5 text-sm text-slate-400">Add PC stations in PC Gaming before pairing hardware.</div>}
        {stations.filter(s => s.type === 'pc').map(station => {
          const device = devices.find(d => d.station_id === station.id);
          const online = device ? isOnline(device) : false;
          return (
            <div key={station.id} className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-neon-500/10 text-neon-300"><MonitorCog className="h-5 w-5" /></div>
                <div>
                  <p className="font-medium text-white">{station.name}</p>
                  <p className="text-xs text-slate-500">{device ? (online ? 'Connected over Wi-Fi' : 'Not connected / agent offline') : 'Not paired yet'}</p>
                </div>
                <span className={`ml-1 inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] ${online ? 'bg-neon-500/10 text-neon-300' : 'bg-slate-700/60 text-slate-400'}`}>
                  {online ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}{online ? 'Online' : 'Offline'}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                <button disabled={working === station.id} onClick={() => void pairPc(station.id, station.name)} className="btn-primary">
                  {device ? 'Re-pair PC' : 'Pair PC'}
                </button>
                {device && (
                  <button disabled={!online || working === device.id} onClick={() => void queueLock(device)} className="btn-secondary inline-flex items-center gap-2">
                    <Lock className="h-4 w-4" /> Lock session
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-white">PlayStation & Xbox consoles</h2>
        <div className="grid gap-3 md:grid-cols-2">
          {stations.filter(s => s.type !== 'pc').map(station => (
            <div key={station.id} className="card p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-grape-500/10 text-grape-300"><Gamepad2 className="h-5 w-5" /></div>
                <div><p className="font-medium text-white">{station.name}</p><p className="text-xs text-slate-500">{station.type === 'ps5' ? 'PlayStation 5' : 'Xbox Series X/S'}</p></div>
              </div>
              <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-500/20 bg-amber-500/5 p-3 text-xs text-amber-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                Timer and manager confirmation only. GameHub will not cut console power or send undocumented shutdown commands.
              </div>
            </div>
          ))}
          {stations.filter(s => s.type !== 'pc').length === 0 && <div className="card p-5 text-sm text-slate-400">No console stations configured yet.</div>}
        </div>
      </section>

      <section className="card p-4">
        <div className="flex items-center gap-2 text-slate-200"><Clock3 className="h-4 w-4" /><h2 className="font-medium">Connection and safety</h2></div>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-slate-400">
          <li>PC agents connect outbound over HTTPS; no inbound ports are opened.</li>
          <li>Pairing codes expire after five minutes and are single-use.</li>
          <li>PC lock requests are queued and require the PC agent to be running.</li>
          <li>Console shutdown remains a manager-confirmed physical/native action.</li>
        </ul>
      </section>
    </div>
  );
}
