import {
  AlertCircle,
  ArrowRight,
  Cpu,
  DatabaseZap,
  GitBranch,
  Lock,
  Mail,
  Moon,
  ShieldCheck,
  Sun,
  Zap,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { USE_MOCK } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const flowSteps = [
  {
    icon: ShieldCheck,
    title: 'Auth & Rate Limit',
    detail: 'SHA-256 key check · Redis counter',
    latency: '2ms',
    color: 'text-indigo-300 bg-indigo-500/15 ring-indigo-500/30',
  },
  {
    icon: DatabaseZap,
    title: 'Exact + Semantic Cache',
    detail: 'Redis TTL · pgvector similarity',
    latency: '14ms',
    color: 'text-emerald-300 bg-emerald-500/15 ring-emerald-500/30',
  },
  {
    icon: GitBranch,
    title: 'Smart Tier Router',
    detail: 'Cheap vs Strong rule-based routing',
    latency: '1ms',
    color: 'text-cyan-300 bg-cyan-500/15 ring-cyan-500/30',
  },
  {
    icon: Cpu,
    title: 'LLM Provider A / B',
    detail: 'Retry · Fallback · Circuit breaker',
    latency: '420ms',
    color: 'text-amber-300 bg-amber-500/15 ring-amber-500/30',
  },
];

export function Login() {
  const { isAuthenticated, login } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/';

  const [email, setEmail] = useState(USE_MOCK ? 'akshat@aigateway.local' : '');
  const [password, setPassword] = useState(USE_MOCK ? 'admin123' : '');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to={from} replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login({ email, password });
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="gateway-canvas relative flex min-h-screen">
      <button
        type="button"
        onClick={toggleTheme}
        className="fixed top-4 right-4 z-20 flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white/90 text-slate-600 shadow-sm backdrop-blur transition hover:bg-white dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10"
        title="Toggle theme"
      >
        {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
      </button>

      {/* Left visual showcase panel */}
      <div className="dot-grid relative hidden w-1/2 flex-col justify-between overflow-hidden border-r border-white/[0.07] bg-[#070a12] p-12 text-white lg:flex">
        <div className="pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full bg-indigo-600/25 blur-3xl" />
        <div className="pointer-events-none absolute right-0 bottom-0 h-80 w-80 rounded-full bg-emerald-500/15 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-cyan-500 shadow-lg shadow-indigo-500/30">
            <Zap className="h-5 w-5 fill-current text-white" />
          </div>
          <div>
            <div className="text-base font-bold tracking-tight">AI Gateway</div>
            <div className="text-xs text-slate-400">Intelligent LLM Proxy &amp; Control Plane</div>
          </div>
        </div>

        <div className="relative z-10 my-10 max-w-lg">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-medium text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Production-ready Architecture
          </div>
          <h2 className="text-4xl font-bold leading-tight tracking-tight text-white">
            One API.{' '}
            <span className="bg-gradient-to-r from-indigo-400 via-cyan-300 to-emerald-400 bg-clip-text text-transparent">
              Lower Cost.
            </span>{' '}
            Zero Downtime.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-slate-400">
            Monitor token spend, Redis exact &amp; pgvector semantic cache hits, model tier
            routing, fallback health, and rate-limited API keys from a single console.
          </p>

          {/* Live pipeline card */}
          <div className="mt-8 space-y-2.5 rounded-2xl border border-white/10 bg-white/[0.03] p-5 backdrop-blur-md">
            <div className="mb-3 flex items-center justify-between text-[11px] text-slate-400">
              <span className="font-mono uppercase tracking-wider">Request Pipeline</span>
              <span className="font-mono text-emerald-400">POST /v1/chat</span>
            </div>
            {flowSteps.map(({ icon: Icon, title, detail, latency, color }, idx) => (
              <div key={title} className="relative">
                <div className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-slate-900/60 px-3.5 py-2.5">
                  <div className="flex items-center gap-3">
                    <div className={`flex h-8 w-8 items-center justify-center rounded-lg ring-1 ${color}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-slate-100">{title}</div>
                      <div className="text-[11px] text-slate-400">{detail}</div>
                    </div>
                  </div>
                  <span className="rounded-md bg-white/[0.05] px-2 py-0.5 font-mono text-[11px] text-slate-300">
                    {latency}
                  </span>
                </div>
                {idx < flowSteps.length - 1 && (
                  <div className="ml-7 h-2 w-px bg-gradient-to-b from-slate-600 to-transparent" />
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 grid grid-cols-3 gap-4 border-t border-white/10 pt-6">
          <div>
            <div className="font-mono text-2xl font-bold text-emerald-400">59.3%</div>
            <div className="text-[11px] text-slate-400">Avg Cost Saved</div>
          </div>
          <div>
            <div className="font-mono text-2xl font-bold text-cyan-400">43.8%</div>
            <div className="text-[11px] text-slate-400">Cache Hit Rate</div>
          </div>
          <div>
            <div className="font-mono text-2xl font-bold text-indigo-300">99.2%</div>
            <div className="text-[11px] text-slate-400">Resilient Uptime</div>
          </div>
        </div>
      </div>

      {/* Right login form */}
      <div className="flex w-full flex-col items-center justify-center px-6 py-12 lg:w-1/2">
        <div className="w-full max-w-md animate-fade-up">
          <div className="mb-8 lg:hidden">
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 text-white shadow-lg shadow-indigo-500/25">
              <Zap className="h-5 w-5 fill-current" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              AI Gateway
            </h1>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Admin Sign In
          </h1>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            Dashboard metrics, semantic cache aur API keys manage karne ke liye login karein.
          </p>

          <div className="surface-card mt-7 p-7">
            {USE_MOCK && (
              <div className="mb-5 flex items-center gap-2 rounded-xl border border-indigo-500/25 bg-indigo-500/10 px-3.5 py-2.5 text-xs text-indigo-700 dark:text-indigo-200">
                <Zap className="h-3.5 w-3.5 shrink-0 text-indigo-500 dark:text-indigo-300" />
                <span>
                  <strong className="font-semibold">Demo mode:</strong> Pre-filled credentials se
                  seedha dashboard open karein.
                </span>
              </div>
            )}

            {error && (
              <div className="mb-4 flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="email"
                  className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Admin Email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@company.com"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-white/10 dark:bg-white/[0.04] dark:text-white dark:focus:border-indigo-400 dark:focus:bg-white/[0.07]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="password"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-white/10 dark:bg-white/[0.04] dark:text-white dark:focus:border-indigo-400 dark:focus:bg-white/[0.07]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:from-indigo-500 hover:to-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span>{submitting ? 'Signing in...' : 'Open Control Plane'}</span>
                {!submitting && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>
          </div>

          <p className="mt-5 text-center text-[11px] text-slate-500 dark:text-slate-400">
            Protected by dedicated Admin JWT auth — client API keys se dashboard access nahi hota.
          </p>
        </div>
      </div>
    </div>
  );
}
