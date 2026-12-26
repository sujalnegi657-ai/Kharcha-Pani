import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import {
  IndianRupee,
  TrendingUp,
  Target,
  ShieldCheck,
  Wallet,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const FEATURES = [
  {
    icon: Wallet,
    title: 'Daily Expense Tracking',
    desc: 'Log every UPI, cash, and card transaction with custom categories.',
  },
  {
    icon: TrendingUp,
    title: 'Visual Spending Insights',
    desc: 'Interactive Recharts graphs reveal where your money goes each month.',
  },
  {
    icon: Target,
    title: 'Smart Savings Planner',
    desc: 'Set goals like Laptop or Vacation and see daily savings targets instantly.',
  },
  {
    icon: ShieldCheck,
    title: 'Private & Secured',
    desc: 'Protected by Google OAuth and PostgreSQL Row Level Security.',
  },
];

export default function LoginPage() {
  const { session, loading, isConfigured, authError, signInWithGoogle } = useAuth();
  const [signingIn, setSigningIn] = useState(false);
  const [localError, setLocalError] = useState('');

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface">
        <Loader2 className="h-8 w-8 animate-spin text-brand-700" />
      </div>
    );
  }

  if (session) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleGoogleSignIn = async () => {
    setLocalError('');
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setLocalError(err.message || 'Unable to start Google Sign-In.');
      setSigningIn(false);
    }
  };

  const errorMessage = localError || authError;

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-surface">
      {/* Left branding panel */}
      <div className="lg:col-span-7 kp-gradient-hero text-white p-8 sm:p-12 lg:p-16 flex flex-col justify-between relative overflow-hidden">
        <div className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-fuchsia-400/15 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-md border border-white/25">
            <IndianRupee className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xl font-extrabold tracking-tight leading-none">Kharcha Pani</p>
            <p className="text-xs text-purple-200 mt-1">Track Kharch, Plan Behtar!</p>
          </div>
        </div>

        <div className="relative z-10 my-12 lg:my-0 max-w-xl">
          <span className="inline-flex items-center rounded-full bg-white/15 border border-white/20 px-3.5 py-1 text-xs font-semibold text-purple-100 backdrop-blur-sm">
            Made for Indian students & smart savers
          </span>
          <h1 className="mt-5 text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.12]">
            Control every rupee. Plan every goal.
          </h1>
          <p className="mt-4 text-sm sm:text-base text-purple-100/90 leading-relaxed">
            A clean personal expense tracker and savings planner built with Indian Rupee formatting,
            monthly budget alerts, interactive analytics, and real-time savings simulations.
          </p>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="rounded-2xl bg-white/10 border border-white/15 p-4 backdrop-blur-sm"
              >
                <Icon className="h-5 w-5 text-purple-200" />
                <h3 className="mt-2.5 text-sm font-bold">{title}</h3>
                <p className="mt-1 text-xs text-purple-100/80 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="relative z-10 text-xs text-purple-200/80">
          © {new Date().getFullYear()} Kharcha Pani • React + Express + Supabase PostgreSQL
        </p>
      </div>

      {/* Right sign-in panel */}
      <div className="lg:col-span-5 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md kp-card p-8 sm:p-10">
          <div className="text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-700 mb-4">
              <IndianRupee className="h-7 w-7" />
            </div>
            <h2 className="text-2xl font-extrabold text-slate-900">Welcome back</h2>
            <p className="mt-1.5 text-sm text-slate-500">
              Sign in with Google to access your personal expenses, budgets, and savings goals.
            </p>
          </div>

          {!isConfigured && (
            <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800 space-y-1.5">
              <p className="font-bold flex items-center gap-1.5">
                <AlertCircle className="h-4 w-4 shrink-0" />
                Supabase Connection Pending
              </p>
              <p className="leading-relaxed">
                Google Sign-In activates as soon as <code>VITE_SUPABASE_URL</code> and{' '}
                <code>VITE_SUPABASE_ANON_KEY</code> are configured in your environment variables.
              </p>
            </div>
          )}

          {errorMessage && (
            <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <button
            onClick={handleGoogleSignIn}
            disabled={signingIn || !isConfigured}
            className="mt-6 w-full flex items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm font-bold text-slate-800 shadow-sm hover:bg-slate-50 hover:border-slate-300 transition-all disabled:opacity-55 disabled:cursor-not-allowed"
          >
            {signingIn ? (
              <Loader2 className="h-5 w-5 animate-spin text-brand-700" />
            ) : (
              <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.83z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.07 7.94-2.9l-3.88-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.11A12 12 0 0 0 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.3a7.22 7.22 0 0 1 0-4.6V6.59H1.28a12 12 0 0 0 0 10.82l4-3.11z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.59l4 3.11C6.23 6.86 8.88 4.75 12 4.75z"
                />
              </svg>
            )}
            <span>{signingIn ? 'Redirecting to Google...' : 'Continue with Google'}</span>
          </button>

          <p className="mt-6 text-center text-[11px] text-slate-400 leading-relaxed">
            Your financial records are scoped strictly to your Google account using Supabase Auth
            and PostgreSQL Row Level Security.
          </p>
        </div>
      </div>
    </div>
  );
}
