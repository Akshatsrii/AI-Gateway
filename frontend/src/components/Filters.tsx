import { RotateCcw, Search } from 'lucide-react';
import type { CacheStatus, RequestLogFilters, Tier } from '../types';

interface FiltersProps {
  filters: RequestLogFilters;
  onChange: (next: RequestLogFilters) => void;
  onReset: () => void;
}

const quickChips: Array<{
  label: string;
  apply: Partial<RequestLogFilters>;
  active: (f: RequestLogFilters) => boolean;
}> = [
  {
    label: 'All',
    apply: { cacheStatus: 'all', status: 'all' },
    active: (f) => (!f.cacheStatus || f.cacheStatus === 'all') && (!f.status || f.status === 'all'),
  },
  {
    label: 'Exact Hits',
    apply: { cacheStatus: 'exact', status: 'all' },
    active: (f) => f.cacheStatus === 'exact',
  },
  {
    label: 'Semantic',
    apply: { cacheStatus: 'semantic', status: 'all' },
    active: (f) => f.cacheStatus === 'semantic',
  },
  {
    label: 'LLM Miss',
    apply: { cacheStatus: 'miss', status: 'all' },
    active: (f) => f.cacheStatus === 'miss',
  },
  {
    label: 'Errors Only',
    apply: { cacheStatus: 'all', status: 'error' },
    active: (f) => f.status === 'error',
  },
];

export function Filters({ filters, onChange, onReset }: FiltersProps) {
  const hasActiveFilter =
    Boolean(filters.search) ||
    (filters.cacheStatus && filters.cacheStatus !== 'all') ||
    (filters.tier && filters.tier !== 'all') ||
    (filters.status && filters.status !== 'all') ||
    (filters.provider && filters.provider !== 'all');

  return (
    <div className="surface-card space-y-3 p-4">
      {/* Quick pills */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {quickChips.map((chip) => {
            const isActive = chip.active(filters);
            return (
              <button
                key={chip.label}
                type="button"
                onClick={() => onChange({ ...filters, ...chip.apply, page: 1 })}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/25'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-white/[0.05] dark:text-slate-300 dark:hover:bg-white/[0.1]'
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        {hasActiveFilter && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset all
          </button>
        )}
      </div>

      {/* Detailed inputs */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative min-w-[230px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={filters.search ?? ''}
            onChange={(e) => onChange({ ...filters, search: e.target.value, page: 1 })}
            placeholder="Search ID, model, API key, route reason..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-white/10 dark:bg-white/[0.04] dark:text-white dark:focus:bg-white/[0.07]"
          />
        </div>

        <select
          value={filters.cacheStatus ?? 'all'}
          onChange={(e) =>
            onChange({ ...filters, cacheStatus: e.target.value as CacheStatus | 'all', page: 1 })
          }
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-white/10 dark:bg-slate-900 dark:text-slate-200"
        >
          <option value="all">Cache: All</option>
          <option value="exact">Exact Hit</option>
          <option value="semantic">Semantic Hit</option>
          <option value="miss">Miss</option>
          <option value="bypass">Bypass</option>
        </select>

        <select
          value={filters.tier ?? 'all'}
          onChange={(e) => onChange({ ...filters, tier: e.target.value as Tier | 'all', page: 1 })}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-white/10 dark:bg-slate-900 dark:text-slate-200"
        >
          <option value="all">Tier: All</option>
          <option value="cheap">Cheap</option>
          <option value="strong">Strong</option>
        </select>

        <select
          value={filters.provider ?? 'all'}
          onChange={(e) => onChange({ ...filters, provider: e.target.value, page: 1 })}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-white/10 dark:bg-slate-900 dark:text-slate-200"
        >
          <option value="all">Provider: All</option>
          <option value="Provider A (OpenAI)">Provider A (OpenAI)</option>
          <option value="Provider B (Anthropic)">Provider B (Anthropic)</option>
        </select>
      </div>
    </div>
  );
}
