import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  IndianRupee,
  TrendingUp,
  Target,
  ShieldCheck,
  Wallet,
  AlertCircle,
  Loader2,
  Phone,
  User,
  Calendar,
  KeyRound,
  ArrowLeft,
  RotateCcw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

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
    desc: 'Protected by Phone OTP authentication and PostgreSQL Row Level Security.',
  },
];

const RESEND_COOLDOWN_SECONDS = 30;

/**
 * Normalizes an Indian or international phone number into E.164 format.
 * Defaults to +91 if a 10-digit Indian mobile number is entered.
 */
function normalizePhoneNumber(countryCode, rawPhone) {
  const cleaned = String(rawPhone || '').replace(/[\s\-()]/g, '');
  if (!cleaned) return '';
  if (cleaned.startsWith('+')) return cleaned;
  const digitsOnly = cleaned.replace(/\D/g, '');
  return `${countryCode}${digitsOnly}`;
}

function isValidE164Phone(phone) {
  // Indian +91 numbers must have 10 digits starting with 6-9; other countries 8-15 digits
  if (phone.startsWith('+91')) {
    return /^\+91[6-9]\d{9}$/.test(phone);
  }
  return /^\+[1-9]\d{7,14}$/.test(phone);
}

export default function LoginPage() {
  const { session, loading, isConfigured, sendOtp, verifyOtp } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [mode, setMode] = useState('new'); // 'new' | 'returning'
  const [step, setStep] = useState('form'); // 'form' | 'otp'

  const [fullName, setFullName] = useState('');
  const [countryCode, setCountryCode] = useState('+91');
  const [phoneInput, setPhoneInput] = useState('');
  const [age, setAge] = useState('');

  const [otp, setOtp] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Countdown timer for Resend OTP button
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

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

  const normalizedPhone = normalizePhoneNumber(countryCode, phoneInput);

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError('');

    if (mode === 'new') {
      if (fullName.trim().length < 2) {
        return setError('Please enter your full name (at least 2 characters).');
      }
      const numericAge = Number(age);
      if (!Number.isInteger(numericAge) || numericAge < 10 || numericAge > 120) {
        return setError('Please enter a valid age between 10 and 120.');
      }
    }

    if (!isValidE164Phone(normalizedPhone)) {
      return setError(
        countryCode === '+91'
          ? 'Please enter a valid 10-digit Indian mobile number.'
          : 'Please enter a valid phone number.'
      );
    }

    setSubmitting(true);
    try {
      await sendOtp({
        phone: normalizedPhone,
        fullName: mode === 'new' ? fullName.trim() : undefined,
        age: mode === 'new' ? Number(age) : undefined,
      });
      setStep('otp');
      setOtp('');
      setCooldown(RESEND_COOLDOWN_SECONDS);
      toast.success(`OTP sent to ${normalizedPhone}`);
    } catch (err) {
      setError(err.message || 'Could not send OTP. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');

    const cleanOtp = otp.replace(/\D/g, '');
    if (cleanOtp.length !== 6) {
      return setError('Please enter the 6-digit OTP sent to your phone.');
    }

    setSubmitting(true);
    try {
      await verifyOtp({
        phone: normalizedPhone,
        token: cleanOtp,
        fullName: mode === 'new' ? fullName.trim() : undefined,
        age: mode === 'new' ? Number(age) : undefined,
      });
      toast.success('Welcome to Kharcha Pani!');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid or expired OTP.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (cooldown > 0 || submitting) return;
    setError('');
    setSubmitting(true);
    try {
      await sendOtp({
        phone: normalizedPhone,
        fullName: mode === 'new' ? fullName.trim() : undefined,
        age: mode === 'new' ? Number(age) : undefined,
      });
      setCooldown(RESEND_COOLDOWN_SECONDS);
      toast.info('A new OTP has been sent.');
    } catch (err) {
      setError(err.message || 'Could not resend OTP.');
    } finally {
      setSubmitting(false);
    }
  };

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

        <div className="relative z-10 my-10 lg:my-0 max-w-xl">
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

      {/* Right Phone + OTP authentication panel */}
      <div className="lg:col-span-5 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md kp-card p-7 sm:p-9">
          <div className="text-center">
            <div className="mx-auto flex h-13 w-13 h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-700 mb-3">
              {step === 'otp' ? <KeyRound className="h-6 w-6" /> : <Phone className="h-6 w-6" />}
            </div>
            <h2 className="text-2xl font-extrabold text-slate-900">
              {step === 'otp' ? 'Verify OTP' : 'Sign in with Phone'}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {step === 'otp'
                ? `Enter the 6-digit code sent to ${normalizedPhone}`
                : 'Quick, password-free login using a one-time SMS code.'}
            </p>
          </div>

          {!isConfigured && (
            <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800 space-y-1">
              <p className="font-bold flex items-center gap-1.5">
                <AlertCircle className="h-4 w-4 shrink-0" />
                Supabase Connection Pending
              </p>
              <p>
                Configure <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> to
                enable Phone OTP login.
              </p>
            </div>
          )}

          {error && (
            <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {step === 'form' ? (
            <form onSubmit={handleSendOtp} className="mt-6 space-y-4">
              {/* New User / Returning User mode toggle */}
              <div className="grid grid-cols-2 rounded-xl bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode('new');
                    setError('');
                  }}
                  className={`rounded-lg py-2 text-xs font-bold transition-all ${
                    mode === 'new'
                      ? 'bg-white text-brand-800 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  New User
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('returning');
                    setError('');
                  }}
                  className={`rounded-lg py-2 text-xs font-bold transition-all ${
                    mode === 'returning'
                      ? 'bg-white text-brand-800 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Returning User
                </button>
              </div>

              {mode === 'new' && (
                <>
                  <div>
                    <label className="kp-label" htmlFor="login-fullname">
                      Full Name *
                    </label>
                    <div className="relative">
                      <User className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="login-fullname"
                        type="text"
                        className="kp-input pl-10"
                        placeholder="e.g. Sujal Singh Negi"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        maxLength={80}
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="kp-label" htmlFor="login-age">
                      Age *
                    </label>
                    <div className="relative">
                      <Calendar className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="login-age"
                        type="number"
                        min="10"
                        max="120"
                        className="kp-input pl-10 tabular-nums"
                        placeholder="e.g. 19"
                        value={age}
                        onChange={(e) => setAge(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="kp-label" htmlFor="login-phone">
                  Phone Number *
                </label>
                <div className="flex gap-2">
                  <select
                    aria-label="Country code"
                    className="kp-input w-24 shrink-0 font-semibold text-slate-700"
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                  >
                    <option value="+91">+91 🇮🇳</option>
                    <option value="+1">+1 🇺🇸</option>
                    <option value="+44">+44 🇬🇧</option>
                  </select>
                  <input
                    id="login-phone"
                    type="tel"
                    inputMode="numeric"
                    className="kp-input tabular-nums"
                    placeholder="9876543210"
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    maxLength={15}
                    required
                  />
                </div>
                <p className="mt-1 text-[11px] text-slate-400">
                  We'll send a 6-digit verification code via SMS.
                </p>
              </div>

              <button
                type="submit"
                disabled={submitting || !isConfigured}
                className="w-full kp-gradient-btn text-white font-bold py-3 px-4 rounded-xl shadow-glow hover:opacity-95 transition-all flex items-center justify-center gap-2 disabled:opacity-55 disabled:cursor-not-allowed"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{submitting ? 'Sending OTP...' : 'Send OTP'}</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="mt-6 space-y-4">
              <div>
                <label className="kp-label" htmlFor="login-otp">
                  6-Digit OTP *
                </label>
                <input
                  id="login-otp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  className="kp-input text-center text-2xl font-extrabold tracking-[0.45em] tabular-nums py-3"
                  placeholder="••••••"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  autoFocus
                  required
                />
              </div>

              <button
                type="submit"
                disabled={submitting || otp.length !== 6}
                className="w-full kp-gradient-btn text-white font-bold py-3 px-4 rounded-xl shadow-glow hover:opacity-95 transition-all flex items-center justify-center gap-2 disabled:opacity-55 disabled:cursor-not-allowed"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{submitting ? 'Verifying...' : 'Verify OTP & Continue'}</span>
              </button>

              <div className="flex items-center justify-between pt-1 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setStep('form');
                    setError('');
                    setOtp('');
                  }}
                  className="inline-flex items-center gap-1 font-semibold text-slate-500 hover:text-slate-800"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Change number
                </button>

                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={cooldown > 0 || submitting}
                  className="inline-flex items-center gap-1 font-semibold text-brand-700 hover:text-brand-800 disabled:text-slate-400 disabled:cursor-not-allowed"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
                </button>
              </div>
            </form>
          )}

          <p className="mt-6 text-center text-[11px] text-slate-400 leading-relaxed">
            Your expenses, budgets, and savings goals are isolated strictly to your phone account
            using Supabase Auth and PostgreSQL Row Level Security.
          </p>
        </div>
      </div>
    </div>
  );
}
