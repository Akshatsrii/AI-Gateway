import type { CacheStatus, CircuitState, ServiceStatus, Tier } from '../types';

export function CacheStatusBadge({ status }: { status: CacheStatus }) {
  const styles: Record<CacheStatus, string> = {
    exact:
      'bg-emerald-500/10 text-emerald-700 ring-emerald-500/25 dark:bg-emerald-500/15 dark:text-emerald-300',
    semantic:
      'bg-cyan-500/10 text-cyan-700 ring-cyan-500/25 dark:bg-cyan-500/15 dark:text-cyan-300',
    miss: 'bg-slate-500/10 text-slate-700 ring-slate-500/20 dark:bg-white/[0.06] dark:text-slate-300',
    bypass:
      'bg-amber-500/10 text-amber-700 ring-amber-500/25 dark:bg-amber-500/15 dark:text-amber-300',
  };

  const dots: Record<CacheStatus, string> = {
    exact: 'bg-emerald-500',
    semantic: 'bg-cyan-500',
    miss: 'bg-slate-400',
    bypass: 'bg-amber-500',
  };

  const labels: Record<CacheStatus, string> = {
    exact: 'Exact Hit',
    semantic: 'Semantic',
    miss: 'Miss',
    bypass: 'Bypass',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ring-1 ring-inset ${styles[status]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dots[status]}`} />
      {labels[status]}
    </span>
  );
}

export function TierBadge({ tier }: { tier: Tier }) {
  const isStrong = tier === 'strong';
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide ring-1 ring-inset ${
        isStrong
          ? 'bg-indigo-500/10 text-indigo-700 ring-indigo-500/25 dark:bg-indigo-500/20 dark:text-indigo-300'
          : 'bg-slate-500/10 text-slate-600 ring-slate-500/20 dark:bg-white/[0.06] dark:text-slate-300'
      }`}
    >
      {isStrong ? 'Strong' : 'Cheap'}
    </span>
  );
}

export function HealthBadge({ status }: { status: ServiceStatus }) {
  const map: Record<ServiceStatus, { dot: string; wrap: string; label: string }> = {
    healthy: {
      dot: 'bg-emerald-500',
      wrap: 'bg-emerald-500/10 text-emerald-700 ring-emerald-500/25 dark:text-emerald-300',
      label: 'Healthy',
    },
    degraded: {
      dot: 'bg-amber-500',
      wrap: 'bg-amber-500/10 text-amber-700 ring-amber-500/25 dark:text-amber-300',
      label: 'Degraded',
    },
    down: {
      dot: 'bg-rose-500',
      wrap: 'bg-rose-500/10 text-rose-700 ring-rose-500/25 dark:text-rose-300',
      label: 'Down',
    },
  };

  const style = map[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ring-1 ring-inset ${style.wrap}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {style.label}
    </span>
  );
}

export function CircuitBadge({ state }: { state: CircuitState }) {
  const map: Record<CircuitState, string> = {
    closed:
      'bg-emerald-500/10 text-emerald-700 ring-emerald-500/25 dark:text-emerald-300',
    'half-open':
      'bg-amber-500/10 text-amber-700 ring-amber-500/25 dark:text-amber-300',
    open: 'bg-rose-500/10 text-rose-700 ring-rose-500/25 dark:text-rose-300',
  };
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ring-1 ring-inset ${map[state]}`}
    >
      {state}
    </span>
  );
}
