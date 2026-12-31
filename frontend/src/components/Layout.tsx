import {
  Activity,
  Cpu,
  DatabaseZap,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  RefreshCw,
  Sun,
  X,
  Zap,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { USE_MOCK } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useSystemHealth } from '../hooks/useModels';
import { formatUptime } from '../utils/formatDate';

const navGroups = [
  {
    label: 'Monitoring',
    items: [
      { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
      { to: '/requests', label: 'Request Logs', icon: Activity, end: false },
    ],
  },
  {
    label: 'Intelligence',
    items: [
      { to: '/cache', label: 'Semantic Cache', icon: DatabaseZap, end: false },
      { to: '/models', label: 'Models & Health', icon: Cpu, end: false },
    ],
  },
  {
    label: 'Access',
    items: [{ to: '/keys', label: 'API Keys', icon: KeyRound, end: false }],
  },
];

const routeTitles: Record<string, { section: string; title: string }> = {
  '/': { section: 'Monitoring', title: 'Overview' },
  '/requests': { section: 'Monitoring', title: 'Request Logs' },
  '/cache': { section: 'Intelligence', title: 'Semantic Cache' },
  '/models': { section: 'Intelligence', title: 'Models & Health' },
  '/keys': { section: 'Access', title: 'API Keys' },
};

export function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [countdown, setCountdown] = useState(30);
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const { data: health, isFetching } = useSystemHealth();

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCountdown((prev) => (prev <= 1 ? 30 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const handleManualRefresh = () => {
    setCountdown(30);
    void queryClient.invalidateQueries();
  };

  const statusColor =
    health?.status === 'down'
      ? 'bg-rose-500'
      : health?.status === 'degraded'
        ? 'bg-amber-500'
        : 'bg-emerald-500';

  const initials = (user?.name ?? 'AD')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const currentMeta = routeTitles[location.pathname] ?? { section: 'Console', title: 'Dashboard' };

  const sidebarContent = (
    <div className="flex h-full flex-col">
      {/* Brand header */}
      <div className="flex h-16 items-center gap-3 border-b border-slate-200/80 px-5 dark:border-white/[0.07]">
        <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-cyan-500 text-white shadow-lg shadow-indigo-500/25">
          <Zap className="h-4.5 w-4.5 fill-current" />
        </div>
        <div className="leading-tight">
          <div className="flex items-center gap-1.5 text-sm font-bold tracking-tight text-slate-900 dark:text-white">
            AI Gateway
            <span className="rounded bg-indigo-500/15 px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase text-indigo-600 dark:text-indigo-300">
              v1
            </span>
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">Control Plane</div>
        </div>
      </div>

      {/* Grouped nav */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-5">
        {navGroups.map((group) => (
          <div key={group.label}>
            <div className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500">
              {group.label}
            </div>
            <div className="space-y-0.5">
              {group.items.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `group relative flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-all ${
                      isActive
                        ? 'bg-slate-900 text-white shadow-sm dark:bg-white/[0.09] dark:text-white dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.04] dark:hover:text-slate-100'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <span className="absolute top-2 bottom-2 left-0 w-1 rounded-r-full bg-gradient-to-b from-indigo-400 to-cyan-400" />
                      )}
                      <Icon
                        className={`h-4 w-4 shrink-0 transition ${
                          isActive
                            ? 'text-indigo-300 dark:text-indigo-400'
                            : 'text-slate-400 group-hover:text-slate-700 dark:text-slate-500 dark:group-hover:text-slate-200'
                        }`}
                      />
                      <span>{label}</span>
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom system pulse & profile */}
      <div className="space-y-3 border-t border-slate-200/80 p-3 dark:border-white/[0.07]">
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-3 dark:border-white/[0.08] dark:bg-white/[0.03]">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-medium text-slate-600 dark:text-slate-300">System Pulse</span>
            <span className="inline-flex items-center gap-1.5 font-medium capitalize text-slate-800 dark:text-emerald-300">
              <span className="relative flex h-2 w-2">
                <span className={`pulse-ring absolute inline-flex h-full w-full rounded-full ${statusColor}`} />
                <span className={`relative inline-flex h-2 w-2 rounded-full ${statusColor}`} />
              </span>
              {health?.status ?? 'checking'}
            </span>
          </div>

          <div className="mt-2.5 grid grid-cols-2 gap-1.5 text-[10px]">
            <div className="flex items-center justify-between rounded-md bg-white px-2 py-1 text-slate-600 ring-1 ring-slate-200/70 dark:bg-slate-900/70 dark:text-slate-300 dark:ring-white/[0.06]">
              <span>PGVector</span>
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  health?.postgres === 'down' ? 'bg-rose-500' : 'bg-emerald-500'
                }`}
              />
            </div>
            <div className="flex items-center justify-between rounded-md bg-white px-2 py-1 text-slate-600 ring-1 ring-slate-200/70 dark:bg-slate-900/70 dark:text-slate-300 dark:ring-white/[0.06]">
              <span>Redis</span>
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  health?.redis === 'down' ? 'bg-rose-500' : 'bg-emerald-500'
                }`}
              />
            </div>
          </div>

          {health && (
            <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-slate-400">
              <span>up {formatUptime(health.uptimeSeconds)}</span>
              <span>{USE_MOCK ? 'MOCK' : 'LIVE'}</span>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 rounded-xl px-1.5 py-1">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500/20 to-cyan-500/20 font-mono text-[11px] font-bold text-indigo-700 ring-1 ring-indigo-500/20 dark:text-indigo-300">
              {initials}
            </div>
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                {user?.name ?? 'Admin'}
              </div>
              <div className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                {user?.email}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Sign out"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-500"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="gateway-canvas flex min-h-screen">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200/80 bg-white/95 backdrop-blur-xl dark:border-white/[0.07] dark:bg-[#0b0f1a]/95 lg:fixed lg:inset-y-0 lg:flex lg:flex-col">
        {sidebarContent}
      </aside>

      {/* Mobile drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 flex w-64 flex-col bg-white shadow-2xl dark:bg-[#0b0f1a]">
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="absolute top-4 right-3 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10"
              aria-label="Close navigation"
            >
              <X className="h-4 w-4" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/80 px-4 backdrop-blur-xl dark:border-white/[0.07] dark:bg-[#070a12]/80 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden items-center gap-2 text-xs sm:flex">
              <span className="text-slate-400 dark:text-slate-500">{currentMeta.section}</span>
              <span className="text-slate-300 dark:text-slate-600">/</span>
              <span className="font-semibold text-slate-800 dark:text-slate-100">
                {currentMeta.title}
              </span>
            </div>
            {USE_MOCK && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                Demo Data
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-2 rounded-lg border border-slate-200/80 bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-500 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-400 md:flex">
              <span className="relative flex h-1.5 w-1.5">
                <span className="pulse-ring absolute inline-flex h-full w-full rounded-full bg-emerald-500" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
              </span>
              <span className="font-mono tabular-nums">sync {countdown}s</span>
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200/80 bg-white text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:border-white/[0.09] dark:bg-white/[0.04] dark:text-slate-300 dark:hover:bg-white/[0.08] dark:hover:text-white"
            >
              {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={handleManualRefresh}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-white/[0.09] dark:bg-white/[0.04] dark:text-slate-200 dark:hover:bg-white/[0.08]"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin text-indigo-500' : ''}`}
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="animate-fade-up" key={location.pathname}>
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
