import {
  Activity,
  AlertTriangle,
  ArrowRight,
  DatabaseZap,
  DollarSign,
  Gauge,
  PiggyBank,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CacheStatusBadge, TierBadge } from '../components/Badges';
import { CostChart } from '../components/CostChart';
import { LatencyChart } from '../components/LatencyChart';
import { StatCard } from '../components/StatCard';
import { CardSkeleton, EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { TrafficChart } from '../components/TrafficChart';
import { useRequests } from '../hooks/useRequests';
import { useSummary, useTimeseries } from '../hooks/useSummary';
import {
  formatCompactNumber,
  formatCurrency,
  formatLatency,
  formatPercent,
} from '../utils/formatCurrency';
import { formatRelativeTime } from '../utils/formatDate';

const PERIODS = [
  { label: '7D', value: 7 },
  { label: '14D', value: 14 },
  { label: '30D', value: 30 },
];

export function Overview() {
  const [days, setDays] = useState(7);
  const summaryQuery = useSummary(days);
  const seriesQuery = useTimeseries(days);
  const recentQuery = useRequests({ page: 1, pageSize: 5 });

  const summary = summaryQuery.data;
  const series = seriesQuery.data ?? [];
  const recentLogs = recentQuery.data?.data ?? [];

  const isLoading = summaryQuery.isLoading || seriesQuery.isLoading;
  const isError = summaryQuery.isError || seriesQuery.isError;

  const grossCost = (summary?.totalCostUsd ?? 0) + (summary?.totalSavedUsd ?? 0);
  const savingsRatio = grossCost > 0 ? (summary!.totalSavedUsd / grossCost) * 100 : 0;
  const totalFeedback =
    (summary?.positiveFeedbackCount ?? 0) + (summary?.negativeFeedbackCount ?? 0);
  const positivePct =
    totalFeedback > 0 ? (summary!.positiveFeedbackCount / totalFeedback) * 100 : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Gateway Command Center
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Real-time token spend, cache savings, latency SLA aur fallback health overview.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200/80 bg-white p-1 dark:border-white/10 dark:bg-white/[0.04]">
          {PERIODS.map((p) => (
            <button
              key={p.value}
              type="button"
              onClick={() => setDays(p.value)}
              className={`rounded-lg px-3.5 py-1.5 font-mono text-xs font-semibold transition ${
                days === p.value
                  ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/25'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {isError ? (
        <ErrorState
          message={
            summaryQuery.error instanceof Error
              ? summaryQuery.error.message
              : 'Overview stats fetch karne mein problem hui.'
          }
          onRetry={() => {
            void summaryQuery.refetch();
            void seriesQuery.refetch();
          }}
        />
      ) : isLoading ? (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <CardSkeleton key={i} />
            ))}
          </div>
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <LoadingState rows={5} label="Loading cost chart..." />
            <LoadingState rows={5} label="Loading latency chart..." />
          </div>
        </>
      ) : !summary || summary.totalRequests === 0 ? (
        <EmptyState
          title="Abhi tak koi request data nahi hai"
          description="Jaise hi client apps POST /v1/chat call karengi, cost aur latency charts yahan dikhenge."
        />
      ) : (
        <>
          {/* Hero Savings Highlight Banner */}
          <div className="relative overflow-hidden rounded-2xl border border-indigo-500/25 bg-gradient-to-br from-slate-900 via-[#11182c] to-indigo-950 p-6 text-white shadow-xl shadow-indigo-950/20">
            <div className="pointer-events-none absolute -top-16 -right-12 h-64 w-64 rounded-full bg-emerald-500/20 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-20 left-1/3 h-56 w-56 rounded-full bg-indigo-500/25 blur-3xl" />

            <div className="relative z-10 grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-[11px] font-semibold text-emerald-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  Last {days} Days Impact
                </div>
                <h2 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
                  Saved{' '}
                  <span className="font-mono text-emerald-400 tabular-nums">
                    {formatCurrency(summary.totalSavedUsd, 2)}
                  </span>{' '}
                  ({savingsRatio.toFixed(1)}% cost avoided)
                </h2>
                <p className="mt-1.5 max-w-xl text-sm text-slate-300">
                  Redis exact cache, pgvector semantic matching aur cheap-tier routing ne direct
                  LLM spend ko{' '}
                  <strong className="font-mono text-white">{formatCurrency(grossCost, 2)}</strong>{' '}
                  se ghata kar{' '}
                  <strong className="font-mono text-white">
                    {formatCurrency(summary.totalCostUsd, 2)}
                  </strong>{' '}
                  par la diya.
                </p>
              </div>

              <div className="space-y-3 rounded-xl border border-white/10 bg-white/[0.05] p-4 backdrop-blur-sm lg:col-span-5">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-300">Without AI Gateway</span>
                    <span className="font-mono font-semibold text-slate-200 tabular-nums">
                      {formatCurrency(grossCost, 2)}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div className="h-full w-full rounded-full bg-slate-400/70" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-emerald-300">With AI Gateway</span>
                    <span className="font-mono font-semibold text-emerald-300 tabular-nums">
                      {formatCurrency(summary.totalCostUsd, 2)}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-indigo-400 to-emerald-400 transition-all duration-700"
                      style={{ width: `${Math.max(8, 100 - savingsRatio)}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* KPI Sparkline Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard
              title="Total Requests"
              value={formatCompactNumber(summary.totalRequests)}
              delta={`${summary.deltas.requestsPct > 0 ? '+' : ''}${summary.deltas.requestsPct.toFixed(1)}%`}
              deltaPositive={summary.deltas.requestsPct >= 0}
              subtitle={`vs previous ${days}d`}
              icon={<Activity className="h-4.5 w-4.5" />}
              accent="indigo"
              sparkline={series.map((p) => p.requests)}
            />
            <StatCard
              title="Model Cost"
              value={formatCurrency(summary.totalCostUsd, 2)}
              delta={`${summary.deltas.costPct > 0 ? '+' : ''}${summary.deltas.costPct.toFixed(1)}%`}
              deltaPositive={summary.deltas.costPct <= 0}
              subtitle="actual LLM + embedding spend"
              icon={<DollarSign className="h-4.5 w-4.5" />}
              accent="slate"
              sparkline={series.map((p) => p.costUsd)}
            />
            <StatCard
              title="Cache Savings"
              value={formatCurrency(summary.totalSavedUsd, 2)}
              delta={`+${summary.deltas.savingsPct.toFixed(1)}%`}
              deltaPositive
              subtitle="avoided via Redis & pgvector"
              icon={<PiggyBank className="h-4.5 w-4.5" />}
              accent="emerald"
              sparkline={series.map((p) => p.savedUsd)}
            />
            <StatCard
              title="Cache Hit Rate"
              value={formatPercent(summary.hitRate)}
              delta={`+${summary.deltas.hitRatePts.toFixed(1)} pts`}
              deltaPositive
              subtitle={`Exact ${formatPercent(summary.exactHitRate)} · Semantic ${formatPercent(summary.semanticHitRate)}`}
              icon={<DatabaseZap className="h-4.5 w-4.5" />}
              accent="cyan"
              progress={summary.hitRate}
            />
            <StatCard
              title="p95 Latency"
              value={formatLatency(summary.p95LatencyMs)}
              delta={`${summary.deltas.p95LatencyPct > 0 ? '+' : ''}${summary.deltas.p95LatencyPct.toFixed(1)}%`}
              deltaPositive={summary.deltas.p95LatencyPct <= 0}
              subtitle={`p50 median: ${formatLatency(summary.p50LatencyMs)}`}
              icon={<Gauge className="h-4.5 w-4.5" />}
              accent="amber"
              sparkline={series.map((p) => p.p95LatencyMs)}
            />
            <StatCard
              title="Error Rate & Fallbacks"
              value={formatPercent(summary.errorRate)}
              subtitle={`${summary.fallbackCount} provider fallback switches`}
              icon={<AlertTriangle className="h-4.5 w-4.5" />}
              accent={summary.errorRate > 0.02 ? 'rose' : 'amber'}
              progress={Math.min(1, summary.errorRate * 10)}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <CostChart data={series} />
            <LatencyChart data={series} />
          </div>

          <TrafficChart data={series} />

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="surface-card p-5 lg:col-span-5">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Cache Breakdown &amp; Quality
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Request resolution ratio &amp; user thumbs feedback
              </p>

              <div className="mt-5 flex h-3.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-white/[0.06]">
                <div
                  className="bg-emerald-500 transition-all"
                  style={{ width: `${summary.exactHitRate * 100}%` }}
                />
                <div
                  className="bg-cyan-500 transition-all"
                  style={{ width: `${summary.semanticHitRate * 100}%` }}
                />
                <div
                  className="bg-slate-300 transition-all dark:bg-slate-700"
                  style={{ width: `${Math.max(0, (1 - summary.hitRate) * 100)}%` }}
                />
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2.5 text-xs">
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-white/[0.03]">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    Exact
                  </div>
                  <div className="mt-1 font-mono text-base font-bold text-slate-900 tabular-nums dark:text-white">
                    {formatPercent(summary.exactHitRate)}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-white/[0.03]">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="h-2 w-2 rounded-full bg-cyan-500" />
                    Semantic
                  </div>
                  <div className="mt-1 font-mono text-base font-bold text-slate-900 tabular-nums dark:text-white">
                    {formatPercent(summary.semanticHitRate)}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-white/[0.03]">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="h-2 w-2 rounded-full bg-slate-400" />
                    Miss
                  </div>
                  <div className="mt-1 font-mono text-base font-bold text-slate-900 tabular-nums dark:text-white">
                    {formatPercent(Math.max(0, 1 - summary.hitRate))}
                  </div>
                </div>
              </div>

              <div className="mt-5 border-t border-slate-100 pt-4 dark:border-white/[0.06]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    User Answer Quality
                  </span>
                  <span className="font-mono text-sm font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
                    {positivePct.toFixed(1)}% positive
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2.5 text-xs">
                  <div className="flex items-center justify-between rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-3 py-2">
                    <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-300">
                      <ThumbsUp className="h-3.5 w-3.5" /> Helpful
                    </span>
                    <span className="font-mono font-bold text-emerald-800 dark:text-emerald-200">
                      {summary.positiveFeedbackCount}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-rose-500/20 bg-rose-500/10 px-3 py-2">
                    <span className="inline-flex items-center gap-1.5 font-medium text-rose-700 dark:text-rose-300">
                      <ThumbsDown className="h-3.5 w-3.5" /> Disliked
                    </span>
                    <span className="font-mono font-bold text-rose-800 dark:text-rose-200">
                      {summary.negativeFeedbackCount}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="surface-card flex flex-col p-5 lg:col-span-7">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Recent Gateway Activity
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Latest 5 requests routed through AI Gateway
                  </p>
                </div>
                <Link
                  to="/requests"
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-500/10 dark:text-indigo-400"
                >
                  View all <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="flex-1 divide-y divide-slate-100 dark:divide-white/[0.05]">
                {recentLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs first:pt-1 last:pb-1"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-semibold text-slate-900 dark:text-white">
                          {log.id}
                        </span>
                        <TierBadge tier={log.tier} />
                        <CacheStatusBadge status={log.cacheStatus} />
                      </div>
                      <div className="mt-1 truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {log.apiKeyName} · <span className="font-mono">{log.model}</span> ·{' '}
                        {formatRelativeTime(log.createdAt)}
                      </div>
                    </div>
                    <div className="text-right font-mono tabular-nums">
                      <div className="font-semibold text-slate-900 dark:text-slate-100">
                        {formatLatency(log.latencyMs)}
                      </div>
                      <div
                        className={`text-[10px] ${
                          log.savedUsd > 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {log.savedUsd > 0
                          ? `saved ${formatCurrency(log.savedUsd)}`
                          : formatCurrency(log.costUsd)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
