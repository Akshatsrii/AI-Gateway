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
import { useTheme } from '../context/ThemeContext';
import type { TimeseriesPoint } from '../types';
import { formatNumber } from '../utils/formatCurrency';
import { formatShortDate } from '../utils/formatDate';

export function TrafficChart({ data }: { data: TimeseriesPoint[] }) {
  const { isDark } = useTheme();
  const gridColor = isDark ? 'rgba(148,163,184,0.1)' : '#e2e8f0';
  const axisColor = isDark ? '#94a3b8' : '#64748b';

  return (
    <div className="surface-card p-5">
      <div className="mb-5">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
          Request Distribution by Resolution
        </h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Daily breakdown: Redis exact hits, pgvector semantic hits, aur LLM cache misses
        </p>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barSize={data.length > 15 ? 10 : 22}>
            <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
            <XAxis
              dataKey="date"
              tickFormatter={formatShortDate}
              tick={{ fill: axisColor, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: axisColor, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              width={44}
            />
            <Tooltip
              labelFormatter={(label) => formatShortDate(String(label))}
              formatter={(value: number, name: string) => [formatNumber(value), name]}
              contentStyle={{
                borderRadius: '12px',
                border: isDark ? '1px solid rgba(148,163,184,0.2)' : '1px solid #e2e8f0',
                backgroundColor: isDark ? '#0f172a' : '#ffffff',
                color: isDark ? '#f1f5f9' : '#0f172a',
                fontSize: '12px',
                boxShadow: '0 10px 28px rgba(0,0,0,0.22)',
              }}
            />
            <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
            <Bar dataKey="exactHits" stackId="a" name="Exact (Redis)" fill="#10b981" radius={[0, 0, 0, 0]} />
            <Bar dataKey="semanticHits" stackId="a" name="Semantic (pgvector)" fill="#06b6d4" />
            <Bar dataKey="misses" stackId="a" name="LLM Miss" fill={isDark ? '#334155' : '#cbd5e1'} radius={[5, 5, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
