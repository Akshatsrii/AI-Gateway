import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  DatabaseZap,
  GitFork,
  ShieldCheck,
  ThumbsDown,
  ThumbsUp,
  X,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import { CacheStatusBadge, TierBadge } from '../components/Badges';
import { Filters } from '../components/Filters';
import { LogTable } from '../components/LogTable';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { useRequests } from '../hooks/useRequests';
import type { RequestLog, RequestLogFilters } from '../types';
import { formatCurrency, formatLatency, formatNumber } from '../utils/formatCurrency';
import { formatDateTime } from '../utils/formatDate';

const DEFAULT_FILTERS: RequestLogFilters = {
  search: '',
  cacheStatus: 'all',
  tier: 'all',
  provider: 'all',
  status: 'all',
  page: 1,
  pageSize: 10,
};

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-slate-100 py-2.5 text-xs last:border-b-0 dark:border-white/[0.06]">
      <span className="text-slate-500 dark:text-slate-400">{label}</span>
      <span className="text-right font-medium text-slate-900 dark:text-slate-100">{value}</span>
    </div>
  );
}

function PipelineTrace({ log }: { log: RequestLog }) {
  const isCacheHit = log.cacheStatus === 'exact' || log.cacheStatus === 'semantic';
  const steps = [
    {
      label: 'Auth & Rate Limit',
      sub: log.apiKeyName,
      status: 'ok' as const,
      icon: ShieldCheck,
    },
    {
      label:
        log.cacheStatus === 'exact'
          ? 'Exact Cache (Redis)'
          : log.cacheStatus === 'semantic'
            ? 'Semantic Cache (pgvector)'
            : log.cacheStatus === 'bypass'
              ? 'Cache Bypassed'
              : 'Cache Miss',
      sub: isCacheHit
        ? `Served directly${log.similarity ? ` (${(log.similarity * 100).toFixed(1)}%)` : ''}`
        : log.cacheStatus === 'bypass'
          ? 'cache: false'
          : 'Proceeded to router',
      status: isCacheHit ? ('hit' as const) : ('skip' as const),
      icon: DatabaseZap,
    },
    {
      label: isCacheHit ? 'Provider Skipped' : log.provider,
      sub: isCacheHit
        ? 'No LLM API call made'
        : log.fallbackUsed
          ? `Fallback used → ${log.model}`
          : `${log.model} (${log.tier})`,
      status: log.errorCode
        ? ('error' as const)
        : log.fallbackUsed
          ? ('warn' as const)
          : isCacheHit
            ? ('skip' as const)
            : ('ok' as const),
      icon: log.fallbackUsed ? GitFork : Zap,
    },
  ];

  const tone = {
    ok: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
    hit: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300',
    warn: 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300',
    error: 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300',
    skip: 'border-slate-200 bg-slate-50 text-slate-600 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-400',
  };

  return (
    <div className="mb-5 space-y-2 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-white/[0.07] dark:bg-white/[0.02]">
      <div className="mb-1 text-[10px] font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400">
        Request Pipeline Trace
      </div>
      {steps.map(({ label, sub, status, icon: Icon }) => (
        <div
          key={label}
          className={`flex items-center gap-2.5 rounded-lg border px-3 py-2 text-xs ${tone[status]}`}
        >
          <Icon className="h-3.5 w-3.5 shrink-0" />
          <div className="min-w-0 flex-1">
            <div className="font-semibold">{label}</div>
            <div className="truncate text-[10px] opacity-80">{sub}</div>
          </div>
          {status === 'ok' || status === 'hit' ? (
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 opacity-80" />
          ) : null}
        </div>
      ))}
    </div>
  );
}

export function Requests() {
  const [filters, setFilters] = useState<RequestLogFilters>(DEFAULT_FILTERS);
  const [selected, setSelected] = useState<RequestLog | null>(null);

  const query = useRequests(filters);
  const data = query.data;
  const logs = data?.data ?? [];

  const avgLat = logs.length > 0 ? logs.reduce((s, r) => s + r.latencyMs, 0) / logs.length : 0;
  const pageCost = logs.reduce((s, r) => s + r.costUsd, 0);
  const pageHits = logs.filter((r) => r.cacheStatus === 'exact' || r.cacheStatus === 'semantic').length;
  const pageErrors = logs.filter((r) => r.errorCode !== null).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Request Logs
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Paginated gateway traces with routing reason, cache status, cost &amp; latency bars.
          </p>
        </div>
        {data && (
          <span className="rounded-full border border-slate-200 bg-white px-3 py-1 font-mono text-xs font-medium text-slate-600 tabular-nums dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300">
            {formatNumber(data.total)} logs
          </span>
        )}
      </div>

      {logs.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="surface-card px-4 py-3">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Page Avg Latency
            </div>
            <div className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums dark:text-white">
              {formatLatency(avgLat)}
            </div>
          </div>
          <div className="surface-card px-4 py-3">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Page Cost
            </div>
            <div className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums dark:text-white">
              {formatCurrency(pageCost, 4)}
            </div>
          </div>
          <div className="surface-card px-4 py-3">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Cache Hits
            </div>
            <div className="mt-1 font-mono text-lg font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
              {pageHits} / {logs.length}
            </div>
          </div>
          <div className="surface-card px-4 py-3">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Errors
            </div>
            <div
              className={`mt-1 font-mono text-lg font-bold tabular-nums ${
                pageErrors > 0 ? 'text-rose-500' : 'text-slate-900 dark:text-white'
              }`}
            >
              {pageErrors}
            </div>
          </div>
        </div>
      )}

      <Filters
        filters={filters}
        onChange={setFilters}
        onReset={() => setFilters(DEFAULT_FILTERS)}
      />

      {query.isError ? (
        <ErrorState
          message={
            query.error instanceof Error
              ? query.error.message
              : 'Request logs load karne mein error aaya.'
          }
          onRetry={() => void query.refetch()}
        />
      ) : query.isLoading ? (
        <LoadingState rows={7} label="Loading request logs..." />
      ) : logs.length === 0 ? (
        <EmptyState
          title="Koi matching request log nahi mila"
          description="Filters reset karke dekhein ya naye traffic ka wait karein."
          action={
            <button
              type="button"
              onClick={() => setFilters(DEFAULT_FILTERS)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-white/[0.05] dark:text-white"
            >
              Reset filters
            </button>
          }
        />
      ) : (
        <>
          <LogTable
            logs={logs}
            onSelect={(log) => setSelected(log)}
            selectedId={selected?.id ?? null}
          />

          <div className="surface-card flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs text-slate-600 dark:text-slate-400">
            <span className="tabular-nums">
              Page <strong className="text-slate-900 dark:text-white">{data!.page}</strong> of{' '}
              <strong className="text-slate-900 dark:text-white">{data!.totalPages}</strong> (
              {data!.total} items)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={data!.page <= 1}
                onClick={() => setFilters((f) => ({ ...f, page: Math.max(1, (f.page ?? 1) - 1) }))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/10"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </button>
              <button
                type="button"
                disabled={data!.page >= data!.totalPages}
                onClick={() =>
                  setFilters((f) => ({
                    ...f,
                    page: Math.min(data!.totalPages, (f.page ?? 1) + 1),
                  }))
                }
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/10"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-xs"
            onClick={() => setSelected(null)}
          />
          <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-white/10 dark:bg-[#0c111d]">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-white/[0.08]">
              <div>
                <h2 className="font-mono text-sm font-bold text-slate-900 dark:text-white">
                  {selected.id}
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {formatDateTime(selected.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-white/10 dark:hover:text-white"
                aria-label="Close drawer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              <div className="mb-4 grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-3 dark:border-white/[0.08] dark:bg-white/[0.03]">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Cost (USD)
                  </div>
                  <div className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums dark:text-white">
                    {formatCurrency(selected.costUsd)}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-3 dark:border-white/[0.08] dark:bg-white/[0.03]">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Latency
                  </div>
                  <div className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums dark:text-white">
                    {formatLatency(selected.latencyMs)}
                  </div>
                </div>
              </div>

              <PipelineTrace log={selected} />

              {selected.inputTokens + selected.outputTokens > 0 && (
                <div className="mb-4 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-white/[0.07] dark:bg-white/[0.02]">
                  <div className="mb-2 flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      Token Split
                    </span>
                    <span className="font-mono text-slate-500 dark:text-slate-400">
                      {formatNumber(selected.inputTokens)} in · {formatNumber(selected.outputTokens)} out
                    </span>
                  </div>
                  <div className="flex h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                    <div
                      className="bg-indigo-500"
                      style={{
                        width: `${(selected.inputTokens / (selected.inputTokens + selected.outputTokens)) * 100}%`,
                      }}
                    />
                    <div
                      className="bg-cyan-500"
                      style={{
                        width: `${(selected.outputTokens / (selected.inputTokens + selected.outputTokens)) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              )}

              <div className="rounded-xl border border-slate-200/80 bg-white px-4 py-1 dark:border-white/[0.08] dark:bg-white/[0.02]">
                <DetailRow label="API Key" value={selected.apiKeyName} />
                <DetailRow
                  label="Model"
                  value={<span className="font-mono">{selected.model}</span>}
                />
                <DetailRow label="Provider" value={selected.provider} />
                <DetailRow label="Tier" value={<TierBadge tier={selected.tier} />} />
                <DetailRow
                  label="Route Reason"
                  value={
                    <code className="rounded bg-indigo-500/10 px-1.5 py-0.5 font-mono text-[11px] text-indigo-700 dark:text-indigo-300">
                      {selected.routeReason}
                    </code>
                  }
                />
                <DetailRow
                  label="Cache Status"
                  value={<CacheStatusBadge status={selected.cacheStatus} />}
                />
                <DetailRow
                  label="Similarity"
                  value={
                    selected.similarity !== null ? (
                      <span className="font-mono text-cyan-600 dark:text-cyan-400">
                        {(selected.similarity * 100).toFixed(2)}%
                      </span>
                    ) : (
                      '—'
                    )
                  }
                />
                <DetailRow
                  label="Semantic Cache ID"
                  value={
                    selected.semanticCacheId ? (
                      <span className="font-mono text-cyan-600 dark:text-cyan-400">
                        {selected.semanticCacheId}
                      </span>
                    ) : (
                      '—'
                    )
                  }
                />
                <DetailRow
                  label="Saved USD"
                  value={
                    <span className="font-mono text-emerald-600 dark:text-emerald-400">
                      {formatCurrency(selected.savedUsd)}
                    </span>
                  }
                />
                <DetailRow
                  label="Status / Error"
                  value={
                    selected.errorCode ? (
                      <span className="font-mono text-rose-500">HTTP {selected.errorCode}</span>
                    ) : (
                      <span className="text-emerald-600 dark:text-emerald-400">200 OK</span>
                    )
                  }
                />
                <DetailRow
                  label="User Feedback"
                  value={
                    selected.feedback === 1 ? (
                      <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                        <ThumbsUp className="h-3.5 w-3.5" /> Thumbs Up
                      </span>
                    ) : selected.feedback === -1 ? (
                      <span className="inline-flex items-center gap-1 text-rose-500">
                        <ThumbsDown className="h-3.5 w-3.5" /> Thumbs Down
                      </span>
                    ) : (
                      'None'
                    )
                  }
                />
              </div>

              <div className="mt-4 rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 py-2.5 text-[11px] text-slate-600 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-400">
                Security rule: default request logs mein raw prompt text store nahi hota.
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
