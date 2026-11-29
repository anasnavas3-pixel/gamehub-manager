import { useState } from 'react';
import { Copy, ShieldCheck, UserPlus } from 'lucide-react';
import { useStore } from '@/store';

export default function TeamAccess() {
  const { role, createStoreInvite } = useStore();
  const [code, setCode] = useState('');
  const [codeRole, setCodeRole] = useState<'manager'|'staff'|null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const generate = async (inviteRole: 'manager'|'staff') => {
    setBusy(true); setError(''); setCode(''); setCodeRole(null);
    try {
      const result = await createStoreInvite(inviteRole);
      if (result.error) setError(result.error);
      else { setCode(result.code || ''); setCodeRole(inviteRole); }
    } finally { setBusy(false); }
  };

  if (role !== 'owner' && role !== 'manager') return <p className="text-sm text-slate-400">You do not have permission to manage store access.</p>;

  return <div className="space-y-5">
    <div><h2 className="text-xl font-semibold text-white">Team access</h2><p className="mt-1 text-sm text-slate-400">Invite people into this store using a private, single-use code. Codes expire after 72 hours.</p></div>
    <div className="grid gap-3 sm:grid-cols-2">
      {role === 'owner' && <button disabled={busy} onClick={()=>void generate('manager')} className="rounded-xl border border-white/10 bg-ink-900 p-4 text-left hover:border-neon-500/40 disabled:opacity-50"><UserPlus className="mb-3 h-5 w-5 text-neon-300"/><span className="block text-sm font-semibold text-white">Invite manager</span><span className="mt-1 block text-xs text-slate-400">Managers can run daily operations and manage staff.</span></button>}
      <button disabled={busy} onClick={()=>void generate('staff')} className="rounded-xl border border-white/10 bg-ink-900 p-4 text-left hover:border-neon-500/40 disabled:opacity-50"><ShieldCheck className="mb-3 h-5 w-5 text-neon-300"/><span className="block text-sm font-semibold text-white">Invite staff</span><span className="mt-1 block text-xs text-slate-400">Staff can operate sessions and collect payments, without financial administration.</span></button>
    </div>
    {error && <p className="rounded-lg border border-rose-500/20 bg-rose-500/10 p-3 text-sm text-rose-300">{error}</p>}
    {code && <div className="rounded-xl border border-neon-500/20 bg-ink-900 p-4">
      <p className="text-xs font-semibold uppercase tracking-wider text-neon-300">New {codeRole} invitation code</p>
      <div className="mt-3 break-all rounded-lg bg-ink-950 p-3 font-mono text-sm tracking-wider text-white">{code}</div>
      <button onClick={()=>void navigator.clipboard?.writeText(code)} className="mt-3 inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-200"><Copy className="h-3.5 w-3.5"/>Copy code</button>
      <p className="mt-3 text-xs text-slate-400">Share privately with one trusted person. The code can be redeemed once and expires in 72 hours. Generate a new code if it is lost.</p>
    </div>}
    <div className="rounded-lg border border-white/5 bg-ink-900/60 p-4 text-xs leading-5 text-slate-400">Security: invitation codes are stored as SHA-256 hashes. The original code is shown only once, and a redeemed code cannot be reused. Each user account can be linked to one store only.</div>
  </div>;
}
