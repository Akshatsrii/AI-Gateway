import { Clock, DatabaseZap, Eye, Search, ShieldCheck, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { TierBadge } from '../components/Badges';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { useDeleteCacheEntry, useSemanticCache } from '../hooks/useCache';
import { formatRelativeTime } from '../utils/formatDate';

export function Cache() {
  const [search, setSearch] = useState('');
  const [mode, setMode] = useState<'all' | 'active' | 'shadow'>('all');
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const query = useSemanticCache(search, mode);
  const deleteMutation = useDeleteCacheEntry();
  const entries = query.data ?? [];

  const activeCount = entries.filter((e) => e.mode === 'active').length;
  const shadowCount = entries.filter((e) => e.mode === 'shadow').length;
  const totalHits = entries.reduce((sum, e) => sum + e.hitCount, 0);

  const handleDelete = async (id: string) => {
    try {
      await deleteMutation.mutateAsync(id);
      setConfirmId(null);
    } catch {
      // handled via mutation error state
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Semantic Cache
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Stored pgvector question-answer pairs, similarity thresholds aur shadow mode review.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3.5 py-1.5 text-xs font-semibold text-cyan-700 dark:text-cyan-300">
          <ShieldCheck className="h-3.5 w-3.5" />
          Strict Threshold: <code className="font-mono">0.95</code>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="surface-card px-4 py-3.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Stored Entries
          </div>
          <div className="mt-1 font-mono text-xl font-bold text-slate-900 dark:text-white">
            {entries.length}
          </div>
        </div>
        <div className="surface-card px-4 py-3.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Active Serving
          </div>
          <div className="mt-1 font-mono text-xl font-bold text-emerald-600 dark:text-emerald-400">
            {activeCount}
          </div>
        </div>
        <div className="surface-card px-4 py-3.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Shadow Review
          </div>
          <div className="mt-1 font-mono text-xl font-bold text-amber-600 dark:text-amber-400">
            {shadowCount}
          </div>
        </div>
        <div className="surface-card px-4 py-3.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Total Cache Hits
          </div>
          <div className="mt-1 font-mono text-xl font-bold text-cyan-600 dark:text-cyan-400">
            {totalHits}
          </div>
        </div>
      </div>

      <div className="surface-card flex flex-wrap items-center gap-3 p-3.5">
        <div className="relative min-w-[240px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search cached question, answer or scope hash..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-white/10 dark:bg-white/[0.04] dark:text-white dark:focus:bg-white/[0.07]"
          />
        </div>

        <div className="inline-flex rounded-xl border border-slate-200/80 bg-slate-50 p-1 dark:border-white/10 dark:bg-white/[0.04]">
          {(['all', 'active', 'shadow'] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setMode(item)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                mode === item
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {item === 'shadow' ? 'Shadow Mode' : item}
            </button>
          ))}
        </div>
      </div>

      {deleteMutation.isError && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-700 dark:text-rose-300">
          Entry delete nahi ho payi:{' '}
          {deleteMutation.error instanceof Error ? deleteMutation.error.message : 'Unknown error'}
        </div>
      )}

      {query.isError ? (
        <ErrorState
          message={
            query.error instanceof Error
              ? query.error.message
              : 'Semantic cache entries load karne mein error aaya.'
          }
          onRetry={() => void query.refetch()}
        />
      ) : query.isLoading ? (
        <LoadingState rows={4} label="Loading semantic cache entries..." />
      ) : entries.length === 0 ? (
        <EmptyState
          title="Koi semantic cache entry nahi mili"
          description="Abhi koi matching question stored nahi hai, ya saari entries expire/delete ho gayi hain."
          icon={<DatabaseZap className="h-5 w-5" />}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {entries.map((entry) => {
            const isConfirming = confirmId === entry.id;
            const simPct = entry.similarity * 100;
            const passesThreshold = entry.similarity >= 0.95;

            return (
              <div
                key={entry.id}
                className="surface-card flex flex-col justify-between p-5 transition hover:border-indigo-500/30"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        {entry.id}
                      </span>
                      <TierBadge tier={entry.tier} />
                      {entry.mode === 'shadow' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/12 px-2.5 py-0.5 text-[10px] font-semibold uppercase text-amber-700 ring-1 ring-inset ring-amber-500/25 dark:text-amber-300">
                          <Eye className="h-3 w-3" />
                          Shadow
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[10px] font-semibold uppercase text-emerald-700 ring-1 ring-inset ring-emerald-500/25 dark:text-emerald-300">
                          Active
                        </span>
                      )}
                    </div>

                    <span
                      className={`font-mono text-sm font-bold tabular-nums ${
                        passesThreshold
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {simPct.toFixed(1)}%
                    </span>
                  </div>

                  <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-white/[0.07]">
                    <div
                      className={`h-full rounded-full ${
                        passesThreshold
                          ? 'bg-gradient-to-r from-cyan-500 to-emerald-500'
                          : 'bg-gradient-to-r from-amber-500 to-orange-400'
                      }`}
                      style={{ width: `${Math.min(100, simPct)}%` }}
                    />
                  </div>

                  <h3 className="mt-4 text-sm font-semibold leading-snug text-slate-900 dark:text-white">
                    {entry.question}
                  </h3>
                  <p className="mt-2 rounded-xl border border-slate-100 bg-slate-50/90 px-3.5 py-2.5 text-xs leading-relaxed text-slate-700 dark:border-white/[0.06] dark:bg-white/[0.03] dark:text-slate-300">
                    {entry.answer}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-white/[0.06]">
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
                    <span>
                      Hits:{' '}
                      <strong className="font-mono text-slate-900 dark:text-white">
                        {entry.hitCount}
                      </strong>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      Expires {formatRelativeTime(entry.expiresAt)}
                    </span>
                  </div>

                  {isConfirming ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={deleteMutation.isPending}
                        onClick={() => void handleDelete(entry.id)}
                        className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-500 disabled:opacity-60"
                      >
                        {deleteMutation.isPending ? 'Deleting...' : 'Confirm'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmId(null)}
                        className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/10"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmId(entry.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/20 bg-rose-500/10 px-2.5 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-500/20 dark:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
