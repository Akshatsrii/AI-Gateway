import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTheme } from '../context/ThemeContext';
import type { TimeseriesPoint } from '../types';
import { formatCurrency } from '../utils/formatCurrency';
import { formatShortDate } from '../utils/formatDate';

export function CostChart({ data }: { data: TimeseriesPoint[] }) {
  const { isDark } = useTheme();
  const gridColor = isDark ? 'rgba(148,163,184,0.1)' : '#e2e8f0';
  const axisColor = isDark ? '#94a3b8' : '#64748b';

  return (
    <div className="surface-card p-5">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Cost vs Cache Savings
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Daily LLM spend aur cache hits se bachaye gaye paise (USD)
          </p>
        </div>
        <span className="rounded-full bg-emerald-500/12 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-emerald-700 dark:text-emerald-300">
          Net Positive
        </span>
      </div>

      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="costGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.32} />
                <stop offset="95%" stopColor="#6366f1" stopOpacity={0.01} />
              </linearGradient>
              <linearGradient id="savedGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.32} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0.01} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
            <XAxis
              dataKey="date"
              tickFormatter={formatShortDate}
              tick={{ fill: axisColor, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tickFormatter={(v: number) => `$${v.toFixed(0)}`}
              tick={{ fill: axisColor, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              width={44}
            />
            <Tooltip
              labelFormatter={(label) => formatShortDate(String(label))}
              formatter={(value: number, name: string) => [
                formatCurrency(value, 3),
                name === 'costUsd' ? 'Model Cost' : 'Cache Savings',
              ]}
              contentStyle={{
                borderRadius: '12px',
                border: isDark ? '1px solid rgba(148,163,184,0.2)' : '1px solid #e2e8f0',
                backgroundColor: isDark ? '#0f172a' : '#ffffff',
                color: isDark ? '#f1f5f9' : '#0f172a',
                fontSize: '12px',
                boxShadow: '0 10px 28px rgba(0,0,0,0.22)',
              }}
            />
            <Legend
              wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }}
              formatter={(value) => (value === 'costUsd' ? 'Model Cost' : 'Cache Savings')}
            />
            <Area
              type="monotone"
              dataKey="savedUsd"
              stroke="#10b981"
              strokeWidth={2.25}
              fill="url(#savedGrad)"
            />
            <Area
              type="monotone"
              dataKey="costUsd"
              stroke="#6366f1"
              strokeWidth={2.25}
              fill="url(#costGrad)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
