import { Check, Copy, KeyRound, Plus, Power, ShieldAlert, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { useApiKeys, useCreateApiKey, useUpdateApiKey } from '../hooks/useKeys';
import { formatNumber } from '../utils/formatCurrency';
import { formatRelativeTime } from '../utils/formatDate';

const PRESET_LIMITS = [30, 60, 120, 300, 1000];

export function ApiKeys() {
  const keysQuery = useApiKeys();
  const createMutation = useCreateApiKey();
  const updateMutation = useUpdateApiKey();

  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [rateLimit, setRateLimit] = useState('60');
  const [revealedKey, setRevealedKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [editingLimitId, setEditingLimitId] = useState<string | null>(null);
  const [limitDraft, setLimitDraft] = useState('');

  const keys = keysQuery.data ?? [];
  const activeKeys = keys.filter((k) => k.active).length;
  const totalToday = keys.reduce((s, k) => s + k.requestsToday, 0);
  const avgLimit =
    keys.length > 0 ? Math.round(keys.reduce((s, k) => s + k.rateLimitPerMin, 0) / keys.length) : 0;

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const parsed = Math.max(1, Number.parseInt(rateLimit, 10) || 60);
    const res = await createMutation.mutateAsync({
      name: name.trim(),
      rateLimitPerMin: parsed,
    });
    setRevealedKey(res.plainTextKey);
    setCopied(false);
    setName('');
    setRateLimit('60');
    setShowCreate(false);
  };

  const handleCopy = async () => {
    if (!revealedKey) return;
    await navigator.clipboard.writeText(revealedKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSaveLimit = async (id: string) => {
    const parsed = Math.max(1, Number.parseInt(limitDraft, 10) || 60);
    await updateMutation.mutateAsync({ id, payload: { rateLimitPerMin: parsed } });
    setEditingLimitId(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            API Keys
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Client apps ke liye SHA-256 hashed gateway keys aur per-key Redis rate limits.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:from-indigo-500 hover:to-violet-500"
        >
          <Plus className="h-4 w-4" />
          New API Key
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="surface-card px-4 py-3.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Total Keys
          </div>
          <div className="mt-1 font-mono text-xl font-bold text-slate-900 dark:text-white">
            {keys.length}
          </div>
        </div>
        <div className="surface-card px-4 py-3.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Active
          </div>
          <div className="mt-1 font-mono text-xl font-bold text-emerald-600 dark:text-emerald-400">
            {activeKeys}
          </div>
        </div>
        <div className="surface-card px-4 py-3.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Requests Today
          </div>
          <div className="mt-1 font-mono text-xl font-bold text-indigo-600 tabular-nums dark:text-indigo-400">
            {formatNumber(totalToday)}
          </div>
        </div>
        <div className="surface-card px-4 py-3.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Avg Limit
          </div>
          <div className="mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums dark:text-white">
            {avgLimit} <span className="text-xs font-normal text-slate-400">/min</span>
          </div>
        </div>
      </div>

      {revealedKey && (
        <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-300">
                <ShieldAlert className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-amber-900 dark:text-amber-200">
                  Apni nayi API key abhi copy kar lein
                </h3>
                <p className="mt-0.5 text-xs text-amber-800/90 dark:text-amber-300/80">
                  Security ke liye DB mein sirf SHA-256 hash store hota hai. Yeh key dubara nahi
                  dikhayi jayegi.
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <code className="rounded-xl border border-amber-500/30 bg-white px-3.5 py-2 font-mono text-xs font-medium text-slate-900 select-all dark:bg-slate-950 dark:text-amber-200">
                    {revealedKey}
                  </code>
                  <button
                    type="button"
                    onClick={() => void handleCopy()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-amber-500"
                  >
                    {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? 'Copied!' : 'Copy key'}
                  </button>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setRevealedKey(null)}
              className="rounded-lg p-1.5 text-amber-700 hover:bg-amber-500/20 dark:text-amber-300"
              aria-label="Dismiss"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {showCreate && (
        <form onSubmit={(e) => void handleCreate(e)} className="surface-card p-5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Create New Gateway API Key
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label
                htmlFor="keyName"
                className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                App / Service Name
              </label>
              <input
                id="keyName"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Mobile App (Production)"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
              />
            </div>
            <div>
              <label
                htmlFor="rateLimit"
                className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Rate Limit (req / min)
              </label>
              <input
                id="rateLimit"
                type="number"
                min={1}
                max={10000}
                required
                value={rateLimit}
                onChange={(e) => setRateLimit(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 font-mono text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
              />
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-slate-500 dark:text-slate-400">Presets:</span>
            {PRESET_LIMITS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setRateLimit(String(preset))}
                className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-medium transition ${
                  rateLimit === String(preset)
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-white/[0.06] dark:text-slate-300 dark:hover:bg-white/[0.12]'
                }`}
              >
                {preset}/m
              </button>
            ))}
          </div>

          <div className="mt-5 flex items-center justify-end gap-2 border-t border-slate-100 pt-4 dark:border-white/[0.07]">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/10"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:opacity-60"
            >
              {createMutation.isPending ? 'Creating...' : 'Generate Key'}
            </button>
          </div>
        </form>
      )}

      {keysQuery.isError ? (
        <ErrorState
          message={
            keysQuery.error instanceof Error
              ? keysQuery.error.message
              : 'API keys load karne mein problem hui.'
          }
          onRetry={() => void keysQuery.refetch()}
        />
      ) : keysQuery.isLoading ? (
        <LoadingState rows={4} label="Loading API keys..." />
      ) : keys.length === 0 ? (
        <EmptyState
          title="Koi API key nahi bani hai"
          description="Client apps ko authenticate karne ke liye apni pehli gateway API key generate karein."
          icon={<KeyRound className="h-5 w-5" />}
        />
      ) : (
        <div className="surface-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200/80 bg-slate-50/80 text-[10px] font-semibold uppercase tracking-widest text-slate-500 dark:border-white/[0.07] dark:bg-white/[0.02] dark:text-slate-400">
                  <th className="px-4 py-3.5">Application &amp; Key</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Rate Limit</th>
                  <th className="px-4 py-3.5 text-right">Requests Today</th>
                  <th className="px-4 py-3.5">Last Used</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05]">
                {keys.map((keyItem) => {
                  const isEditing = editingLimitId === keyItem.id;
                  return (
                    <tr
                      key={keyItem.id}
                      className="transition hover:bg-slate-50 dark:hover:bg-white/[0.03]"
                    >
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-500/12 text-indigo-600 dark:text-indigo-300">
                            <KeyRound className="h-3.5 w-3.5" />
                          </div>
                          <div>
                            <div className="text-xs font-semibold text-slate-900 dark:text-white">
                              {keyItem.name}
                            </div>
                            <div className="mt-0.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                              {keyItem.keyPrefix}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        {keyItem.active ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 ring-1 ring-inset ring-emerald-500/25 dark:text-emerald-300">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-500/12 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 ring-1 ring-inset ring-slate-500/20 dark:text-slate-400">
                            <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                            Disabled
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        {isEditing ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              min={1}
                              max={10000}
                              value={limitDraft}
                              onChange={(e) => setLimitDraft(e.target.value)}
                              className="w-20 rounded-lg border border-indigo-400 bg-white px-2 py-1 font-mono text-xs text-slate-900 focus:outline-none dark:bg-slate-900 dark:text-white"
                            />
                            <button
                              type="button"
                              onClick={() => void handleSaveLimit(keyItem.id)}
                              className="rounded-lg bg-indigo-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-indigo-500"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingLimitId(null)}
                              className="rounded-lg border border-slate-200 px-2 py-1 text-[11px] text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:text-slate-300"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingLimitId(keyItem.id);
                              setLimitDraft(String(keyItem.rateLimitPerMin));
                            }}
                            className="rounded-lg border border-transparent px-2 py-1 font-mono text-xs text-slate-700 transition hover:border-slate-300 hover:bg-white dark:text-slate-200 dark:hover:border-white/20 dark:hover:bg-white/[0.05]"
                            title="Click to edit rate limit"
                          >
                            {keyItem.rateLimitPerMin} / min
                          </button>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums dark:text-white">
                        {formatNumber(keyItem.requestsToday)}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-500 dark:text-slate-400">
                        {formatRelativeTime(keyItem.lastUsedAt)}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          disabled={updateMutation.isPending}
                          onClick={() =>
                            void updateMutation.mutateAsync({
                              id: keyItem.id,
                              payload: { active: !keyItem.active },
                            })
                          }
                          className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-medium transition disabled:opacity-60 ${
                            keyItem.active
                              ? 'border-rose-500/20 bg-rose-500/10 text-rose-600 hover:bg-rose-500/20 dark:text-rose-300'
                              : 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300'
                          }`}
                        >
                          <Power className="h-3.5 w-3.5" />
                          {keyItem.active ? 'Disable' : 'Enable'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
