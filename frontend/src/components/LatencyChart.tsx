import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTheme } from '../context/ThemeContext';
import type { TimeseriesPoint } from '../types';
import { formatLatency } from '../utils/formatCurrency';
import { formatShortDate } from '../utils/formatDate';

export function LatencyChart({ data }: { data: TimeseriesPoint[] }) {
  const { isDark } = useTheme();
  const gridColor = isDark ? 'rgba(148,163,184,0.1)' : '#e2e8f0';
  const axisColor = isDark ? '#94a3b8' : '#64748b';

  return (
    <div className="surface-card p-5">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Latency Trend (Avg &amp; p95)
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            End-to-end response time with 1000ms SLA target line
          </p>
        </div>
        <span className="rounded-full bg-amber-500/12 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-amber-700 dark:text-amber-300">
          SLA 1.0s
        </span>
      </div>

      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
            <XAxis
              dataKey="date"
              tickFormatter={formatShortDate}
              tick={{ fill: axisColor, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tickFormatter={(v: number) => `${v}ms`}
              tick={{ fill: axisColor, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              width={56}
            />
            <ReferenceLine
              y={1000}
              stroke="#f43f5e"
              strokeDasharray="4 4"
              strokeOpacity={0.65}
            />
            <Tooltip
              labelFormatter={(label) => formatShortDate(String(label))}
              formatter={(value: number, name: string) => [
                formatLatency(value),
                name === 'p95LatencyMs' ? 'p95 Latency' : 'Avg Latency',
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
              formatter={(value) => (value === 'p95LatencyMs' ? 'p95 Latency' : 'Avg Latency')}
            />
            <Line
              type="monotone"
              dataKey="p95LatencyMs"
              stroke="#f59e0b"
              strokeWidth={2.25}
              dot={{ r: 3, fill: '#f59e0b' }}
              activeDot={{ r: 5 }}
            />
            <Line
              type="monotone"
              dataKey="avgLatencyMs"
              stroke="#06b6d4"
              strokeWidth={2.25}
              dot={{ r: 3, fill: '#06b6d4' }}
              activeDot={{ r: 5 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
