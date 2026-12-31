import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Area, AreaChart, ResponsiveContainer } from 'recharts';

export type StatAccent = 'indigo' | 'emerald' | 'cyan' | 'amber' | 'rose' | 'slate';

interface StatCardProps {
  title: string;
  value: string;
  subtitle?: string;
  delta?: string;
  deltaPositive?: boolean;
  icon: ReactNode;
  accent?: StatAccent;
  sparkline?: number[];
  progress?: number; // 0..1 optional radial/bar indicator
}

const accentStyles: Record<StatAccent, { icon: string; stroke: string; glow: string; bar: string }> = {
  indigo: {
    icon: 'bg-indigo-500/12 text-indigo-600 ring-indigo-500/20 dark:text-indigo-300',
    stroke: '#6366f1',
    glow: 'hover:border-indigo-500/35',
    bar: 'bg-indigo-500',
  },
  emerald: {
    icon: 'bg-emerald-500/12 text-emerald-600 ring-emerald-500/20 dark:text-emerald-300',
    stroke: '#10b981',
    glow: 'hover:border-emerald-500/35',
    bar: 'bg-emerald-500',
  },
  cyan: {
    icon: 'bg-cyan-500/12 text-cyan-600 ring-cyan-500/20 dark:text-cyan-300',
    stroke: '#06b6d4',
    glow: 'hover:border-cyan-500/35',
    bar: 'bg-cyan-500',
  },
  amber: {
    icon: 'bg-amber-500/12 text-amber-600 ring-amber-500/20 dark:text-amber-300',
    stroke: '#f59e0b',
    glow: 'hover:border-amber-500/35',
    bar: 'bg-amber-500',
  },
  rose: {
    icon: 'bg-rose-500/12 text-rose-600 ring-rose-500/20 dark:text-rose-300',
    stroke: '#f43f5e',
    glow: 'hover:border-rose-500/35',
    bar: 'bg-rose-500',
  },
  slate: {
    icon: 'bg-slate-500/12 text-slate-600 ring-slate-500/20 dark:text-slate-300',
    stroke: '#94a3b8',
    glow: 'hover:border-slate-400/40',
    bar: 'bg-slate-400',
  },
};

export function StatCard({
  title,
  value,
  subtitle,
  delta,
  deltaPositive,
  icon,
  accent = 'indigo',
  sparkline,
  progress,
}: StatCardProps) {
  const style = accentStyles[accent];
  const gradientId = `spark-${title.replace(/[^a-zA-Z0-9]/g, '')}`;
  const sparkData = sparkline?.map((v, i) => ({ i, v }));

  return (
    <div className={`surface-card group relative overflow-hidden p-5 transition-all duration-200 hover:-translate-y-0.5 ${style.glow}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {title}
          </p>
          <p className="mt-2 font-mono text-[26px] font-bold leading-none tracking-tight text-slate-900 tabular-nums dark:text-white">
            {value}
          </p>
        </div>
        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1 ${style.icon}`}>
          {icon}
        </div>
      </div>

      {sparkData && sparkData.length > 1 && (
        <div className="mt-3 h-10 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={sparkData} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={style.stroke} stopOpacity={0.32} />
                  <stop offset="100%" stopColor={style.stroke} stopOpacity={0} />
                </linearGradient>
              </defs>
              <Area
                type="monotone"
                dataKey="v"
                stroke={style.stroke}
                strokeWidth={2}
                fill={`url(#${gradientId})`}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      {progress !== undefined && (
        <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-white/[0.07]">
          <div
            className={`h-full rounded-full transition-all duration-500 ${style.bar}`}
            style={{ width: `${Math.min(100, Math.max(0, progress * 100))}%` }}
          />
        </div>
      )}

      {(delta || subtitle) && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
          {delta && (
            <span
              className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                deltaPositive
                  ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                  : 'bg-rose-500/12 text-rose-700 dark:text-rose-300'
              }`}
            >
              {deltaPositive ? (
                <ArrowUpRight className="h-3 w-3" />
              ) : (
                <ArrowDownRight className="h-3 w-3" />
              )}
              {delta}
            </span>
          )}
          {subtitle && (
            <span className="truncate text-[11px] text-slate-500 dark:text-slate-400">
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
