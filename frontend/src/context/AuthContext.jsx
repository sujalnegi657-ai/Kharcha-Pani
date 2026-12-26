import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../services/supabaseClient.js';
import { api } from '../services/api.js';

const AuthContext = createContext(null);

/**
 * Formats friendly error messages for Supabase Phone OTP responses.
 */
function formatPhoneAuthError(err) {
  const msg = err?.message || 'Authentication failed. Please try again.';
  if (/phone provider|unsupported phone|sms/i.test(msg)) {
    return 'Phone OTP is not enabled on Supabase yet. Please enable Phone Auth and configure an SMS provider (e.g. Twilio) in the Supabase dashboard.';
  }
  if (/invalid.*otp|token has expired|otp.*expired/i.test(msg)) {
    return 'Incorrect or expired OTP. Please check the 6-digit code or request a new one.';
  }
  if (/rate limit|too many requests/i.test(msg)) {
    return 'Too many OTP requests. Please wait a moment before trying again.';
  }
  return msg;
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  // Syncs the logged-in user's profile from our Express backend (PostgreSQL)
  const syncProfile = useCallback(async (activeSession) => {
    if (!activeSession?.user) {
      setProfile(null);
      return;
    }

    const fallback = {
      id: activeSession.user.id,
      phone: activeSession.user.phone || activeSession.user.user_metadata?.phone || null,
      age: activeSession.user.user_metadata?.age ?? null,
      full_name:
        activeSession.user.user_metadata?.full_name ||
        activeSession.user.user_metadata?.name ||
        (activeSession.user.phone ? `User ${activeSession.user.phone.slice(-4)}` : 'Friend'),
    };

    setProfile(fallback);

    try {
      const res = await api.getMe();
      if (res?.data) setProfile(res.data);
    } catch {
      setProfile(fallback);
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth.getSession().then(async ({ data: { session: initialSession }, error }) => {
      if (!mounted) return;
      if (error) setAuthError(error.message);
      setSession(initialSession);
      await syncProfile(initialSession);
      if (mounted) setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, newSession) => {
      if (!mounted) return;
      setSession(newSession);
      await syncProfile(newSession);
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription?.unsubscribe();
    };
  }, [syncProfile]);

  /**
   * Step 1: Sends an SMS OTP to the given E.164 phone number via Supabase Auth.
   */
  const sendOtp = useCallback(async ({ phone, fullName, age }) => {
    setAuthError(null);
    if (!isSupabaseConfigured || !supabase) {
      const msg = 'Supabase is not configured yet. Please check your environment variables.';
      setAuthError(msg);
      throw new Error(msg);
    }

    const metadata = {};
    if (fullName && fullName.trim()) metadata.full_name = fullName.trim();
    if (age !== undefined && age !== null && age !== '') metadata.age = Number(age);

    const { error } = await supabase.auth.signInWithOtp({
      phone,
      options: {
        shouldCreateUser: true,
        data: Object.keys(metadata).length > 0 ? metadata : undefined,
      },
    });

    if (error) {
      const friendly = formatPhoneAuthError(error);
      setAuthError(friendly);
      throw new Error(friendly);
    }
  }, []);

  /**
   * Step 2: Verifies the 6-digit SMS OTP and creates/updates the user's profile.
   */
  const verifyOtp = useCallback(async ({ phone, token, fullName, age }) => {
    setAuthError(null);
    if (!isSupabaseConfigured || !supabase) {
      const msg = 'Supabase is not configured yet. Please check your environment variables.';
      setAuthError(msg);
      throw new Error(msg);
    }

    const { data, error } = await supabase.auth.verifyOtp({
      phone,
      token,
      type: 'sms',
    });

    if (error) {
      const friendly = formatPhoneAuthError(error);
      setAuthError(friendly);
      throw new Error(friendly);
    }

    if (data?.session) {
      setSession(data.session);

      // Save Full Name, Phone, and Age into public.profiles without creating duplicates
      const payload = { phone };
      if (fullName && fullName.trim()) payload.full_name = fullName.trim();
      if (age !== undefined && age !== null && age !== '') payload.age = Number(age);

      try {
        const res =
          payload.full_name || payload.age
            ? await api.updateProfile(payload)
            : await api.getMe();
        if (res?.data) setProfile(res.data);
      } catch {
        await syncProfile(data.session);
      }
    }

    return data;
  }, [syncProfile]);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        session,
        user: profile || session?.user || null,
        loading,
        authError,
        isConfigured: isSupabaseConfigured,
        sendOtp,
        verifyOtp,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
