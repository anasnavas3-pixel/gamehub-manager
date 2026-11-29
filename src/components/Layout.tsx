import { useState, useEffect } from 'react';
import { Menu, X, Bell, Search, Gamepad2, LogOut } from 'lucide-react';
import { navItems } from '@/nav';
import type { PageKey } from '@/types';
import { useStore } from '@/store';

interface LayoutProps {
  current: PageKey;
  onNavigate: (p: PageKey) => void;
  children: React.ReactNode;
}

const pageTitles: Record<PageKey, string> = {
  dashboard: 'Dashboard',
  pc: 'PC Gaming Stations',
  ps5: 'PS5 Gaming Stations',
  xbox: 'Xbox Gaming Stations',
  billing: 'Billing & Invoices',
  customers: 'Customers',
  memberships: 'Memberships',
  inventory: 'Inventory',
  expenses: 'Expenses',
  reports: 'Reports & Analytics',
  settings: 'Settings',
  profile: 'My Profile',
  devices: 'Device Control',
  team: 'Team Access',
};

export default function Layout({ current, onNavigate, children }: LayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { settings, sessions, user, signOut, role } = useStore();
  const activeCount = sessions.filter((s) => s.status === 'running').length;

  useEffect(() => {
    setMobileOpen(false);
  }, [current]);

  const staffAllowed: PageKey[] = ['dashboard', 'pc', 'ps5', 'xbox', 'billing', 'profile'];
  const mainItems = navItems.filter((n) =>
    n.group === 'main' && (role !== 'staff' || staffAllowed.includes(n.key))
  );
  const manageItems = navItems.filter((n) =>
    n.group === 'manage' &&
    (role !== 'staff' || n.key === 'profile') &&
    (n.key !== 'settings' || role === 'owner') && (n.key !== 'team' || role === 'owner' || role === 'manager')
  );

  const NavList = ({ items }: { items: typeof navItems }) => (
    <nav className="space-y-1">
      {items.map((item) => {
        const Icon = item.icon;
        const active = current === item.key;
        return (
          <button
            key={item.key}
            onClick={() => onNavigate(item.key)}
            className={`group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150 ${
              active
                ? 'bg-neon-500/10 text-neon-300 shadow-[inset_0_0_0_1px_rgba(6,232,94,0.25)]'
                : 'text-slate-400 hover:bg-white/5 hover:text-white'
            }`}
          >
            <Icon
              className={`h-[18px] w-[18px] shrink-0 transition-colors ${
                active ? 'text-neon-400' : 'text-slate-500 group-hover:text-slate-300'
              }`}
            />
            <span className="truncate">{item.label}</span>
            {active && (
              <span className="ml-auto h-1.5 w-1.5 rounded-full bg-neon-400 animate-pulseGlow" />
            )}
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-ink-950 bg-grid-dark [background-size:32px_32px]">
      {/* Sidebar - desktop */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-white/5 bg-ink-900/95 backdrop-blur-xl lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-white/5 px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-neon-400 to-neon-600 text-ink-950 shadow-neon">
            <Gamepad2 className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <p className="font-display text-base font-semibold text-white">{settings.cafeName}</p>
            <p className="text-[10px] uppercase tracking-[0.2em] text-neon-400/80">{role === 'owner' ? 'Owner workspace' : role === 'manager' ? 'Manager workspace' : 'Staff workspace'}</p>
          </div>
        </div>
        <div className="flex-1 space-y-6 overflow-y-auto px-3 py-5 scrollbar-thin">
          <div>
            <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-600">
              Operations
            </p>
            <NavList items={mainItems} />
          </div>
          <div>
            <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-600">
              Manage
            </p>
            <NavList items={manageItems} />
          </div>
        </div>
        <div className="border-t border-white/5 p-3">
          <div className="flex items-center gap-3 rounded-lg bg-ink-850/60 px-3 py-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-grape-500/20 text-grape-300">
              <Gamepad2 className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-sm font-medium text-white">{user?.user_metadata?.full_name || user?.email?.split("@")[0] || "User"}</p>
              <p className="truncate text-xs text-slate-500">{user?.email || ""}</p>
            </div>
            <button onClick={() => void signOut()} className="text-slate-500 hover:text-slate-300" aria-label="Sign out">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-ink-950/70 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 flex w-72 max-w-[85%] flex-col border-r border-white/10 bg-ink-900 shadow-2xl animate-slideIn">
            <div className="flex h-16 items-center justify-between border-b border-white/5 px-5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-neon-400 to-neon-600 text-ink-950">
                  <Gamepad2 className="h-5 w-5" />
                </div>
                <p className="font-display text-base font-semibold text-white">{settings.cafeName}</p>
              </div>
              <button
                onClick={() => setMobileOpen(false)}
                className="text-slate-400 hover:text-white"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 space-y-6 overflow-y-auto px-3 py-5 scrollbar-thin">
              <div>
                <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-600">
                  Operations
                </p>
                <NavList items={mainItems} />
              </div>
              <div>
                <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-600">
                  Manage
                </p>
                <NavList items={manageItems} />
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Main */}
      <div className="flex min-h-screen flex-1 flex-col lg:pl-64">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-white/5 bg-ink-950/80 px-4 backdrop-blur-xl sm:px-6">
          <button
            onClick={() => setMobileOpen(true)}
            className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white lg:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-display text-lg font-semibold text-white sm:text-xl">
              {pageTitles[current]}
            </h1>
          </div>
          <div className="hidden items-center gap-2 rounded-lg border border-white/10 bg-ink-850/60 px-3 py-1.5 text-sm text-slate-400 md:flex">
            <Search className="h-4 w-4 text-slate-500" />
            <input
              placeholder="Search…"
              className="w-32 bg-transparent text-white placeholder-slate-500 outline-none sm:w-44"
            />
          </div>
          <div className="hidden items-center gap-2 rounded-lg border border-neon-500/20 bg-neon-500/5 px-3 py-1.5 sm:flex">
            <span className="h-2 w-2 animate-pulseGlow rounded-full bg-neon-400" />
            <span className="text-xs font-medium text-neon-300">{activeCount} active</span>
          </div>
          <button
            className="relative rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white"
            aria-label="Notifications"
          >
            <Bell className="h-5 w-5" />
            <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-grape-400" />
          </button>
        </header>

        <main className="flex-1 px-4 py-5 sm:px-6 sm:py-6">
          <div className="mx-auto max-w-7xl animate-fadeUp">{children}</div>
        </main>
      </div>
    </div>
  );
}
