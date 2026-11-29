import { useState, type FormEvent } from 'react';
import { Gamepad2, Loader2 } from 'lucide-react';
import Layout from '@/components/Layout';
import Dashboard from '@/pages/Dashboard';
import GamingPage from '@/pages/GamingPage';
import Billing from '@/pages/Billing';
import Customers from '@/pages/Customers';
import Memberships from '@/pages/Memberships';
import Inventory from '@/pages/Inventory';
import Expenses from '@/pages/Expenses';
import Reports from '@/pages/Reports';
import Settings from '@/pages/Settings';
import Profile from '@/pages/Profile';
import DeviceControl from '@/pages/DeviceControl';
import { StoreProvider, useStore } from '@/store';
import type { PageKey } from '@/types';

function AuthScreen() {
  const { signIn, signInWithGoogle, signUp } = useStore();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleGoogleSignIn = async () => {
    setError(null);
    setInfo(null);
    setSubmitting(true);
    try {
      const res = await signInWithGoogle();
      if (res.error) setError(res.error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setSubmitting(true);
    try {
      if (mode === 'signin') {
        const res = await signIn(email, password);
        if (res.error) setError(res.error);
      } else {
        const res = await signUp(email, password, fullName);
        if (res.error) {
          setError(res.error);
        } else {
          setInfo('Account created. Check your email if confirmation is enabled, or sign in.');
          setMode('signin');
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-ink-950 bg-grid-dark [background-size:32px_32px] px-4">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-ink-900/95 p-6 shadow-2xl">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-neon-400 to-neon-600 text-ink-950 shadow-neon">
            <Gamepad2 className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-xl font-semibold text-white">GameHub Manager</h1>
            <p className="text-xs text-slate-400">
              {mode === 'signin' ? 'Sign in to access your café workspace' : 'Create your account'}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your name"
                className="w-full rounded-lg border border-white/10 bg-ink-950 px-3 py-2 text-sm text-white outline-none focus:border-neon-400"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-lg border border-white/10 bg-ink-950 px-3 py-2 text-sm text-white outline-none focus:border-neon-400"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-lg border border-white/10 bg-ink-950 px-3 py-2 text-sm text-white outline-none focus:border-neon-400"
            />
          </div>

          {error && (
            <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {error}
            </p>
          )}
          {info && (
            <p className="rounded-lg border border-neon-500/30 bg-neon-500/10 px-3 py-2 text-xs text-neon-300">
              {info}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="btn-primary flex w-full items-center justify-center gap-2 py-2.5 text-sm font-medium disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {mode === 'signin' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <button
          type="button"
          disabled={submitting}
          onClick={() => void handleGoogleSignIn()}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-white py-2.5 text-sm font-medium text-slate-900 hover:bg-slate-100 disabled:opacity-60"
        >
          Continue with Google
        </button>

        <div className="mt-5 border-t border-white/5 pt-4 text-center text-xs text-slate-400">
          {mode === 'signin' ? (
            <>
              Need an account?{' '}
              <button
                type="button"
                onClick={() => { setError(null); setInfo(null); setMode('signup'); }}
                className="font-medium text-neon-300 hover:underline"
              >
                Sign up
              </button>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => { setError(null); setInfo(null); setMode('signin'); }}
                className="font-medium text-neon-300 hover:underline"
              >
                Sign in
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function BusinessSetupScreen() {
  const { createBusiness, signOut, user } = useStore();
  const [name, setName] = useState('GameHub Manager — Kakkanad');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const res = await createBusiness(name);
      if (res.error) setError(res.error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-ink-950 bg-grid-dark [background-size:32px_32px] px-4">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-ink-900/95 p-6 shadow-2xl">
        <h1 className="font-display text-xl font-semibold text-white">Create Your Gaming Café</h1>
        <p className="mt-1 text-xs text-slate-400">
          Signed in as <span className="text-slate-200">{user?.email}</span>. Link a business workspace to continue.
        </p>

        <form onSubmit={handleCreate} className="mt-5 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Café Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-ink-950 px-3 py-2 text-sm text-white outline-none focus:border-neon-400"
            />
          </div>

          {error && (
            <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="btn-primary flex w-full items-center justify-center gap-2 py-2.5 text-sm font-medium disabled:opacity-60"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Create Workspace
          </button>
        </form>

        <button
          type="button"
          onClick={() => signOut()}
          className="mt-4 w-full text-center text-xs text-slate-400 hover:text-white"
        >
          Sign out
        </button>
      </div>
    </div>
  );
}

function AppContent() {
  const { user, authLoading, businessId, role } = useStore();
  const [page, setPage] = useState<PageKey>('dashboard');

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ink-950 text-slate-300">
        <div className="flex items-center gap-2.5 text-sm">
          <Loader2 className="h-5 w-5 animate-spin text-neon-400" />
          <span>Loading session…</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  if (!businessId) {
    return <BusinessSetupScreen />;
  }

  const safePage = page === 'settings' && role !== 'owner' ? 'dashboard' : page;

  const render = () => {
    switch (safePage) {
      case 'dashboard':
        return <Dashboard onNavigate={setPage} />;
      case 'pc':
        return <GamingPage type="pc" />;
      case 'ps5':
        return <GamingPage type="ps5" />;
      case 'xbox':
        return <GamingPage type="xbox" />;
      case 'billing':
        return <Billing />;
      case 'customers':
        return <Customers />;
      case 'memberships':
        return <Memberships />;
      case 'inventory':
        return <Inventory />;
      case 'expenses':
        return <Expenses />;
      case 'reports':
        return <Reports />;
      case 'settings':
        return <Settings />;
      case 'profile':
        return <Profile />;
      case 'devices':
        return <DeviceControl />;
      default:
        return <Dashboard onNavigate={setPage} />;
    }
  };

  return (
    <Layout current={safePage} onNavigate={setPage}>
      {render()}
    </Layout>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <AppContent />
    </StoreProvider>
  );
}
