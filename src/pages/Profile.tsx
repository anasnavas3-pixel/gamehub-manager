import { useEffect, useState, type FormEvent } from 'react';
import { Mail, UserCircle, Save, Loader2, ShieldCheck } from 'lucide-react';
import { useStore } from '@/store';
import { supabase } from '@/lib/supabase';
import { Card, Badge } from '@/components/StatCard';

export default function Profile() {
  const { user } = useStore();
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setName(
      String(user?.user_metadata?.full_name || user?.email?.split('@')[0] || '')
    );
  }, [user]);

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage('');
    setError('');

    const cleanName = name.trim();

    if (!cleanName) {
      setError('Please enter your display name.');
      return;
    }

    if (!user) {
      setError('Please sign in again.');
      return;
    }

    setSaving(true);

    try {
      const { error: authError } = await supabase.auth.updateUser({
        data: { full_name: cleanName },
      });

      if (authError) {
        setError(authError.message);
        return;
      }

      const { error: profileError } = await supabase
        .from('profiles')
        .upsert(
          { id: user.id, full_name: cleanName },
          { onConflict: 'id' }
        );

      if (profileError) {
        setError(`Your account name was updated, but profile sync failed: ${profileError.message}`);
        return;
      }

      setMessage('Your profile name was updated successfully.');
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const displayName =
    String(user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'User');

  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">My Profile</h1>
        <p className="mt-1 text-sm text-slate-400">
          Manage your personal account information.
        </p>
      </div>

      <Card title="Account overview">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-neon-500/15 text-xl font-bold text-neon-300 ring-1 ring-neon-500/20">
            {initials || <UserCircle className="h-8 w-8" />}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-lg font-semibold text-white">{displayName}</h2>
            <p className="mt-1 flex items-center gap-2 break-all text-sm text-slate-400">
              <Mail className="h-4 w-4 shrink-0" />
              {user?.email || 'No email available'}
            </p>
          </div>
          <Badge tone="neon">Signed in</Badge>
        </div>
      </Card>

      <Card title="Personal information">
        <form onSubmit={handleSave} className="space-y-5">
          <div>
            <label htmlFor="profile-name" className="mb-2 block text-sm font-medium text-slate-300">
              Display name
            </label>
            <input
              id="profile-name"
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={80}
              placeholder="Enter your name"
              className="input w-full"
            />
            <p className="mt-2 text-xs text-slate-500">
              This name is saved to your GameHub account.
            </p>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-300">
              Email address
            </label>
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-ink-900/60 px-4 py-3 text-sm text-slate-400">
              <Mail className="h-4 w-4 shrink-0" />
              <span className="break-all">{user?.email || 'Unavailable'}</span>
              <span className="ml-auto shrink-0 text-xs">Read only</span>
            </div>
          </div>

          {error && (
            <p role="alert" className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-300">
              {error}
            </p>
          )}

          {message && (
            <p role="status" className="rounded-lg bg-neon-500/10 px-3 py-2 text-sm text-neon-300">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={saving || !user}
            className="btn-primary inline-flex items-center gap-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {saving ? 'Saving...' : 'Save changes'}
          </button>
        </form>
      </Card>

      <Card title="Account security">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 text-neon-300" />
          <div>
            <p className="text-sm font-medium text-white">Protected account</p>
            <p className="mt-1 text-sm text-slate-400">
              Your sign-in and account security are managed securely by Supabase.
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
