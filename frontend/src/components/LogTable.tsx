import { AlertCircle, Check, ChevronRight, Copy, GitFork, ThumbsDown, ThumbsUp } from 'lucide-react';
import { useState } from 'react';
import type { RequestLog } from '../types';
import { formatCurrency, formatLatency, formatNumber } from '../utils/formatCurrency';
import { formatRelativeTime } from '../utils/formatDate';
import { CacheStatusBadge, TierBadge } from './Badges';

interface LogTableProps {
  logs: RequestLog[];
  onSelect: (log: RequestLog) => void;
  selectedId?: string | null;
}

function getLatencyColor(ms: number): string {
  if (ms < 150) return 'bg-emerald-500';
  if (ms < 600) return 'bg-cyan-500';
  if (ms < 1200) return 'bg-amber-500';
  return 'bg-rose-500';
}

export function LogTable({ logs, onSelect, selectedId }: LogTableProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyId = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    void navigator.clipboard.writeText(id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="surface-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[860px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200/80 bg-slate-50/80 text-[10px] font-semibold uppercase tracking-widest text-slate-500 dark:border-white/[0.07] dark:bg-white/[0.02] dark:text-slate-400">
              <th className="px-4 py-3.5">Request / App</th>
              <th className="px-4 py-3.5">Model &amp; Tier</th>
              <th className="px-4 py-3.5">Cache</th>
              <th className="px-4 py-3.5 text-right">Tokens</th>
              <th className="px-4 py-3.5 text-right">Cost</th>
              <th className="w-36 px-4 py-3.5 text-right">Latency</th>
              <th className="px-4 py-3.5">Status</th>
              <th className="w-10 px-3 py-3.5" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05]">
            {logs.map((log) => {
              const isSelected = selectedId === log.id;
              const isError = Boolean(log.errorCode);
              const latencyPct = Math.min(100, Math.max(6, (log.latencyMs / 2000) * 100));

              return (
                <tr
                  key={log.id}
                  onClick={() => onSelect(log)}
                  className={`cursor-pointer border-l-2 transition-colors ${
                    isSelected
                      ? 'border-l-indigo-500 bg-indigo-500/[0.07]'
                      : isError
                        ? 'border-l-rose-500/70 hover:bg-rose-500/[0.04]'
                        : 'border-l-transparent hover:bg-slate-50 dark:hover:bg-white/[0.03]'
                  }`}
                >
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-xs font-semibold text-slate-900 dark:text-white">
                        {log.id}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => handleCopyId(e, log.id)}
                        title="Copy request ID"
                        className="rounded p-0.5 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
                      >
                        {copiedId === log.id ? (
                          <Check className="h-3 w-3 text-emerald-500" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                      </button>
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      {log.apiKeyName} · {formatRelativeTime(log.createdAt)}
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-medium text-slate-800 dark:text-slate-100">
                        {log.model}
                      </span>
                      <TierBadge tier={log.tier} />
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                      <span>{log.provider}</span>
                      {log.fallbackUsed && (
                        <span className="inline-flex items-center gap-0.5 rounded bg-amber-500/15 px-1.5 py-0.2 font-mono text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                          <GitFork className="h-2.5 w-2.5" />
                          fallback
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <CacheStatusBadge status={log.cacheStatus} />
                    {log.similarity !== null && log.cacheStatus === 'semantic' && (
                      <div className="mt-1 font-mono text-[10px] text-cyan-600 dark:text-cyan-400">
                        {(log.similarity * 100).toFixed(1)}% match
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-700 tabular-nums dark:text-slate-300">
                    {formatNumber(log.inputTokens + log.outputTokens)}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums">
                    <div className="font-medium text-slate-900 dark:text-slate-100">
                      {formatCurrency(log.costUsd)}
                    </div>
                    {log.savedUsd > 0 && (
                      <div className="text-[10px] text-emerald-600 dark:text-emerald-400">
                        -{formatCurrency(log.savedUsd)}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <div className="font-mono text-xs font-medium text-slate-800 tabular-nums dark:text-slate-200">
                      {formatLatency(log.latencyMs)}
                    </div>
                    <div className="mt-1.5 ml-auto h-1.5 w-20 overflow-hidden rounded-full bg-slate-100 dark:bg-white/[0.08]">
                      <div
                        className={`h-full rounded-full ${getLatencyColor(log.latencyMs)}`}
                        style={{ width: `${latencyPct}%` }}
                      />
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-2">
                      {log.errorCode ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/12 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-rose-700 ring-1 ring-inset ring-rose-500/25 dark:text-rose-300">
                          <AlertCircle className="h-3 w-3" />
                          {log.errorCode}
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-emerald-500/12 px-2.5 py-0.5 font-mono text-[11px] font-medium text-emerald-700 ring-1 ring-inset ring-emerald-500/25 dark:text-emerald-300">
                          200
                        </span>
                      )}
                      {log.feedback === 1 && <ThumbsUp className="h-3.5 w-3.5 text-emerald-500" />}
                      {log.feedback === -1 && <ThumbsDown className="h-3.5 w-3.5 text-rose-500" />}
                    </div>
                  </td>
                  <td className="px-3 py-3.5 text-right text-slate-400">
                    <ChevronRight className="h-4 w-4" />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
