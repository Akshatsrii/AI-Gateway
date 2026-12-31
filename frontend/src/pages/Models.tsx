import { Database, Server, ShieldAlert } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CircuitBadge, HealthBadge, TierBadge } from '../components/Badges';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { useTheme } from '../context/ThemeContext';
import { useModels, useSystemHealth } from '../hooks/useModels';
import {
  formatCompactNumber,
  formatCurrency,
  formatLatency,
  formatNumber,
  formatPercent,
} from '../utils/formatCurrency';
import { formatUptime } from '../utils/formatDate';

export function Models() {
  const { isDark } = useTheme();
  const modelsQuery = useModels();
  const healthQuery = useSystemHealth();

  const models = modelsQuery.data ?? [];
  const health = healthQuery.data;

  const isLoading = modelsQuery.isLoading || healthQuery.isLoading;
  const isError = modelsQuery.isError || healthQuery.isError;

  const cheapModels = models.filter((m) => m.tier === 'cheap');
  const strongModels = models.filter((m) => m.tier === 'strong');
  const totalRequests = models.reduce((acc, m) => acc + m.requests, 0);
  const totalCost = models.reduce((acc, m) => acc + m.costUsd, 0);

  const cheapReqs = cheapModels.reduce((acc, m) => acc + m.requests, 0);
  const strongReqs = strongModels.reduce((acc, m) => acc + m.requests, 0);
  const cheapCost = Number(cheapModels.reduce((acc, m) => acc + m.costUsd, 0).toFixed(2));
  const strongCost = Number(strongModels.reduce((acc, m) => acc + m.costUsd, 0).toFixed(2));

  const tierComparison = [
    { tier: 'Cheap Tier', requests: cheapReqs, costUsd: cheapCost },
    { tier: 'Strong Tier', requests: strongReqs, costUsd: strongCost },
  ];

  const gridColor = isDark ? 'rgba(148,163,184,0.1)' : '#e2e8f0';
  const axisColor = isDark ? '#94a3b8' : '#64748b';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Models &amp; Health
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Cheap vs strong tier routing share, pricing matrix, aur Redis circuit breaker status.
        </p>
      </div>

      {isError ? (
        <ErrorState
          message={
            modelsQuery.error instanceof Error
              ? modelsQuery.error.message
              : 'Model & health data load nahi ho paya.'
          }
          onRetry={() => {
            void modelsQuery.refetch();
            void healthQuery.refetch();
          }}
        />
      ) : isLoading ? (
        <LoadingState rows={6} label="Checking provider health and model usage..." />
      ) : (
        <>
          {health && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="surface-card p-4">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <Server className="h-3.5 w-3.5 text-indigo-500" />
                    Gateway API
                  </span>
                  <HealthBadge status={health.status} />
                </div>
                <div className="mt-2.5 font-mono text-xs text-slate-700 dark:text-slate-300">
                  v{health.version} · up {formatUptime(health.uptimeSeconds)}
                </div>
              </div>
              <div className="surface-card p-4">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <Database className="h-3.5 w-3.5 text-cyan-500" />
                    PostgreSQL + pgvector
                  </span>
                  <HealthBadge status={health.postgres} />
                </div>
                <div className="mt-2.5 text-xs text-slate-500 dark:text-slate-400">
                  Logs, pricing, keys &amp; HNSW vectors
                </div>
              </div>
              <div className="surface-card p-4">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <Database className="h-3.5 w-3.5 text-emerald-500" />
                    Redis
                  </span>
                  <HealthBadge status={health.redis} />
                </div>
                <div className="mt-2.5 text-xs text-slate-500 dark:text-slate-400">
                  Exact cache, rate limits &amp; breaker
                </div>
              </div>
              <div className="surface-card p-4">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <ShieldAlert className="h-3.5 w-3.5 text-amber-500" />
                    Circuit Rule
                  </span>
                </div>
                <div className="mt-2.5 text-xs text-slate-700 dark:text-slate-300">
                  <strong className="font-mono text-amber-600 dark:text-amber-400">5</strong> fails
                  / 1m → skip{' '}
                  <strong className="font-mono text-amber-600 dark:text-amber-400">30s</strong>
                </div>
              </div>
            </div>
          )}

          {health && health.providers.length > 0 && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {health.providers.map((provider) => {
                const failPct = Math.min(100, (provider.failuresInWindow / 5) * 100);
                const states = ['closed', 'half-open', 'open'] as const;
                return (
                  <div key={provider.name} className="surface-card p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                          {provider.name}
                        </h2>
                        <div className="mt-1 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <span>Circuit:</span>
                          <CircuitBadge state={provider.circuitState} />
                          {provider.cooldownSecondsRemaining > 0 && (
                            <span className="font-mono text-[10px] text-amber-600 dark:text-amber-300">
                              probe in {provider.cooldownSecondsRemaining}s
                            </span>
                          )}
                        </div>
                      </div>
                      <HealthBadge status={provider.status} />
                    </div>

                    <div className="mt-4 grid grid-cols-3 gap-1.5">
                      {states.map((st) => {
                        const active = provider.circuitState === st;
                        const activeTone =
                          st === 'closed'
                            ? 'bg-emerald-500/20 text-emerald-700 ring-emerald-500/40 dark:text-emerald-300'
                            : st === 'half-open'
                              ? 'bg-amber-500/20 text-amber-700 ring-amber-500/40 dark:text-amber-300'
                              : 'bg-rose-500/20 text-rose-700 ring-rose-500/40 dark:text-rose-300';
                        return (
                          <div
                            key={st}
                            className={`rounded-lg py-1.5 text-center font-mono text-[10px] font-semibold uppercase ring-1 ${
                              active
                                ? activeTone
                                : 'bg-slate-50 text-slate-400 ring-slate-200/70 dark:bg-white/[0.02] dark:text-slate-600 dark:ring-white/[0.05]'
                            }`}
                          >
                            {st}
                          </div>
                        );
                      })}
                    </div>

                    <div className="mt-4 grid grid-cols-3 gap-3 text-xs">
                      <div className="rounded-xl bg-slate-50 p-3 dark:bg-white/[0.03]">
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          Avg Latency
                        </div>
                        <div className="mt-1 font-mono text-sm font-bold text-slate-900 tabular-nums dark:text-white">
                          {formatLatency(provider.avgLatencyMs)}
                        </div>
                      </div>
                      <div className="rounded-xl bg-slate-50 p-3 dark:bg-white/[0.03]">
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          Error Rate
                        </div>
                        <div className="mt-1 font-mono text-sm font-bold text-slate-900 tabular-nums dark:text-white">
                          {formatPercent(provider.errorRate)}
                        </div>
                      </div>
                      <div className="rounded-xl bg-slate-50 p-3 dark:bg-white/[0.03]">
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          Fails (1m)
                        </div>
                        <div className="mt-1 font-mono text-sm font-bold text-slate-900 tabular-nums dark:text-white">
                          {provider.failuresInWindow} / 5
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-white/[0.07]">
                      <div
                        className={`h-full rounded-full transition-all ${
                          failPct >= 80
                            ? 'bg-rose-500'
                            : failPct >= 40
                              ? 'bg-amber-500'
                              : 'bg-emerald-500'
                        }`}
                        style={{ width: `${Math.max(4, failPct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="surface-card p-5 lg:col-span-8">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Cheap vs Strong Tier Comparison
              </h2>
              <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
                Router zyada traffic saste models par bhejta hai aur complex prompts strong tier par
              </p>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={tierComparison}
                    margin={{ top: 8, right: 20, left: 0, bottom: 0 }}
                    barSize={48}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                    <XAxis
                      dataKey="tier"
                      tick={{ fill: axisColor, fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      yAxisId="left"
                      tick={{ fill: axisColor, fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      yAxisId="right"
                      orientation="right"
                      tickFormatter={(v: number) => `$${v}`}
                      tick={{ fill: axisColor, fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      formatter={(value: number, name: string) =>
                        name === 'Total Cost (USD)'
                          ? [formatCurrency(value, 2), 'Total Cost']
                          : [formatNumber(value), 'Requests']
                      }
                      contentStyle={{
                        borderRadius: '12px',
                        border: isDark ? '1px solid rgba(148,163,184,0.2)' : '1px solid #e2e8f0',
                        backgroundColor: isDark ? '#0f172a' : '#ffffff',
                        color: isDark ? '#f1f5f9' : '#0f172a',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar
                      yAxisId="left"
                      dataKey="requests"
                      name="Requests"
                      fill="#06b6d4"
                      radius={[8, 8, 0, 0]}
                    />
                    <Bar
                      yAxisId="right"
                      dataKey="costUsd"
                      name="Total Cost (USD)"
                      fill="#6366f1"
                      radius={[8, 8, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="surface-card flex flex-col justify-between p-5 lg:col-span-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Routing Efficiency
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Request share vs cost share
                </p>

                <div className="mt-6 space-y-5">
                  <div>
                    <div className="mb-1.5 flex justify-between text-xs">
                      <span className="text-slate-600 dark:text-slate-300">Cheap Tier Traffic</span>
                      <span className="font-mono font-bold text-cyan-600 dark:text-cyan-400">
                        {totalRequests > 0 ? ((cheapReqs / totalRequests) * 100).toFixed(1) : 0}%
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-white/[0.07]">
                      <div
                        className="h-full rounded-full bg-cyan-500"
                        style={{
                          width: `${totalRequests > 0 ? (cheapReqs / totalRequests) * 100 : 0}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="mb-1.5 flex justify-between text-xs">
                      <span className="text-slate-600 dark:text-slate-300">
                        Strong Tier Cost Share
                      </span>
                      <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                        {totalCost > 0 ? ((strongCost / totalCost) * 100).toFixed(1) : 0}%
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-white/[0.07]">
                      <div
                        className="h-full rounded-full bg-indigo-500"
                        style={{ width: `${totalCost > 0 ? (strongCost / totalCost) * 100 : 0}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3.5 text-xs text-emerald-800 dark:text-emerald-200">
                Sirf{' '}
                <strong className="font-mono">
                  {totalRequests > 0 ? ((strongReqs / totalRequests) * 100).toFixed(1) : 0}%
                </strong>{' '}
                complex prompts strong model tak gaye — baaki sab saste tier ne handle kiye.
              </div>
            </div>
          </div>

          {models.length === 0 ? (
            <EmptyState
              title="Koi model usage data nahi mila"
              description="Model pricing seed hone ke baad usage details yahan dikhengi."
            />
          ) : (
            <div className="surface-card overflow-hidden">
              <div className="border-b border-slate-200/80 px-5 py-4 dark:border-white/[0.07]">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Model Usage &amp; Pricing Matrix
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Per-million token rates, traffic volume aur fallback counts
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200/80 bg-slate-50/80 text-[10px] font-semibold uppercase tracking-widest text-slate-500 dark:border-white/[0.07] dark:bg-white/[0.02] dark:text-slate-400">
                      <th className="px-4 py-3.5">Model</th>
                      <th className="px-4 py-3.5">Tier</th>
                      <th className="px-4 py-3.5 text-right">Rate (In / Out / 1M)</th>
                      <th className="px-4 py-3.5 text-right">Requests</th>
                      <th className="px-4 py-3.5 text-right">Tokens</th>
                      <th className="px-4 py-3.5 text-right">Cost</th>
                      <th className="px-4 py-3.5 text-right">Avg / p95</th>
                      <th className="px-4 py-3.5 text-right">Fallbacks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05]">
                    {models.map((m) => (
                      <tr key={m.model} className="hover:bg-slate-50 dark:hover:bg-white/[0.03]">
                        <td className="px-4 py-3.5">
                          <div className="font-mono text-xs font-semibold text-slate-900 dark:text-white">
                            {m.model}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {m.provider}
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <TierBadge tier={m.tier} />
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-700 tabular-nums dark:text-slate-300">
                          ${m.inputPerMillion.toFixed(2)} / ${m.outputPerMillion.toFixed(2)}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-900 tabular-nums dark:text-white">
                          {formatNumber(m.requests)}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-600 tabular-nums dark:text-slate-400">
                          {formatCompactNumber(m.inputTokens + m.outputTokens)}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums dark:text-white">
                          {formatCurrency(m.costUsd, 3)}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-600 tabular-nums dark:text-slate-400">
                          {formatLatency(m.avgLatencyMs)} / {formatLatency(m.p95LatencyMs)}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono text-xs font-semibold text-amber-600 tabular-nums dark:text-amber-400">
                          {m.fallbackCount}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
