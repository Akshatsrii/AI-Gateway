import { AlertTriangle, Inbox, RefreshCw } from 'lucide-react';
import type { ReactNode } from 'react';

export function LoadingState({ rows = 5, label = 'Loading data...' }: { rows?: number; label?: string }) {
  return (
    <div className="surface-card p-6" role="status" aria-label={label}>
      <div className="mb-4 flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
        <span className="h-2 w-2 animate-pulse rounded-full bg-indigo-500" />
        {label}
      </div>
      <div className="space-y-3">
        {Array.from({ length: rows }).map((_, i) => (
          <div
            key={i}
            className="h-10 animate-pulse rounded-xl bg-slate-100 dark:bg-white/[0.05]"
            style={{ opacity: 1 - i * 0.1 }}
          />
        ))}
      </div>
    </div>
  );
}

export function CardSkeleton() {
  return (
    <div className="surface-card p-5">
      <div className="h-3.5 w-24 animate-pulse rounded bg-slate-100 dark:bg-white/[0.06]" />
      <div className="mt-3.5 h-8 w-28 animate-pulse rounded bg-slate-100 dark:bg-white/[0.07]" />
      <div className="mt-4 h-8 w-full animate-pulse rounded bg-slate-100 dark:bg-white/[0.04]" />
    </div>
  );
}

export function EmptyState({
  title,
  description,
  icon,
  action,
}: {
  title: string;
  description: string;
  icon?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/70 px-6 py-16 text-center dark:border-white/15 dark:bg-white/[0.02]">
      <div className="mb-3.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 dark:bg-white/[0.06] dark:text-slate-400">
        {icon ?? <Inbox className="h-5 w-5" />}
      </div>
      <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = 'Data load nahi ho paya',
  message = 'Server se response nahi mila. Kripya dubara try karein.',
  onRetry,
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-rose-500/30 bg-rose-500/10 px-6 py-12 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/20 text-rose-600 dark:text-rose-300">
        <AlertTriangle className="h-5 w-5" />
      </div>
      <h3 className="text-sm font-semibold text-rose-900 dark:text-rose-200">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-rose-700 dark:text-rose-300/90">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-white px-4 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 dark:bg-rose-950/60 dark:text-rose-200 dark:hover:bg-rose-950"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </button>
      )}
    </div>
  );
}
