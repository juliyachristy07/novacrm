import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  Sparkles,
  User,
  UserPlus,
} from 'lucide-react';
import { LUXURY_EASE } from '../ui/MotionPrimitives';
import { secondaryBtnClass } from '../ui/Primitives';
import { crmApi } from '../../services/crmApi';
import { isSupabaseConfigured, supabase } from '../../services/supabaseClient';

export type AuthScreenMode = 'login' | 'signup' | 'otp' | 'forgot' | 'reset';

interface AuthFlowProps {
  initialMode?: AuthScreenMode;
  initialEmail?: string;
  onBackToLanding: () => void;
  onLoginSuccess: () => void;
  onSignupVerified: (user: { name: string; email: string }) => void;
}

const fieldWrapperClass =
  'relative flex items-center bg-[#090909] border border-[#292929] rounded-xl transition-all duration-200 focus-within:border-[#D4AF37]/80 focus-within:ring-1 focus-within:ring-[#D4AF37]/25';

const fieldInputClass =
  'w-full bg-transparent pl-10 pr-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:outline-none';

export function AuthFlow({
  initialMode = 'login',
  initialEmail = '',
  onBackToLanding,
  onLoginSuccess,
  onSignupVerified,
}: AuthFlowProps) {
  const [mode, setMode] = useState<AuthScreenMode>(initialMode);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Sign up fields
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState(initialEmail);
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(true);
  const [rememberMe, setRememberMe] = useState(true);

  // OTP & Reset
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    if (initialEmail) {
      setEmail(initialEmail);
    }
  }, [initialEmail]);

  const passwordStrength = useMemo(() => {
    if (!password) return 0;
    let score = 1;
    if (password.length >= 8) score += 1;
    if (/[A-Z]/.test(password) && /[0-9]/.test(password)) score += 1;
    if (/[^A-Za-z0-9]/.test(password) && password.length >= 10) score += 1;
    return score;
  }, [password]);

  const simulateDelay = (ms = 420) => new Promise((r) => setTimeout(r, ms));

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (!fullName.trim() || !email.includes('@')) {
      setError('Enter your full name and a valid work email.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!acceptedTerms) {
      setError('Please accept the Terms & Workspace Security Policy.');
      return;
    }
    setLoading(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: {
              full_name: fullName.trim(),
              phone: phone.trim(),
            },
          },
        });
        if (signUpError) {
          const msg = signUpError.message.toLowerCase();
          if (msg.includes('disabled')) {
            setError(
              'Email login is turned OFF in Supabase. Open Supabase → Authentication → Providers → Email and turn ON "Enable Email provider", then click Save.'
            );
          } else if (msg.includes('rate limit') || msg.includes('over_email_send_rate_limit')) {
            setError(
              'Supabase email limit reached (2 emails/hour on Free plan). Wait a bit, or turn OFF "Confirm email" in Supabase Authentication → Providers → Email to log in instantly.'
            );
          } else {
            setError(signUpError.message);
          }
          return;
        }
        // Supabase silently skips sending email if the address is already registered
        if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
          setError(
            'This email is already registered in Supabase. Switch to "Sign In" above (or delete it from Authentication → Users to test signup again).'
          );
          return;
        }
        // If "Confirm email" is turned OFF in Supabase, user receives a session immediately
        if (data.session) {
          onSignupVerified({ name: fullName.trim() || 'Workspace Owner', email: email.trim() });
          return;
        }
        setNotice(`Verification email requested for ${email.trim()}. Check your inbox & spam folder (note: Supabase free tier allows ~2 emails/hour).`);
        setMode('otp');
        return;
      }

      const res = await crmApi.auth.register({
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
      });
      setNotice(`Verification email sent to ${res.email}. Check your inbox to continue.`);
      setMode('otp');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to register account.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setError(null);
    setNotice(null);
    if (!email.includes('@')) {
      setError('Enter a valid email address first.');
      return;
    }
    setLoading(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const { error: resendError } = await supabase.auth.resend({
          type: 'signup',
          email: email.trim(),
        });
        if (resendError) {
          setError(resendError.message);
          return;
        }
        setNotice(`A new verification email has been sent to ${email.trim()}. Check your inbox and spam folder.`);
        return;
      }
      setNotice(`A new verification email has been sent to ${email.trim()}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to resend verification email.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (otpCode.trim().length < 6) {
      setError('Enter the 6-digit verification code sent to your email.');
      return;
    }
    setLoading(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const { error: otpError } = await supabase.auth.verifyOtp({
          email: email.trim(),
          token: otpCode.trim(),
          type: 'signup',
        });
        if (otpError) {
          setError(otpError.message);
          return;
        }
        onSignupVerified({ name: fullName.trim() || 'Workspace Owner', email: email.trim() });
        return;
      }

      const res = await crmApi.auth.verifyOtp({
        email: email.trim() || 'owner@novacrm.io',
        code: otpCode.trim(),
      });
      if (res.sessionToken) {
        try {
          sessionStorage.setItem('novacrm_session_token', res.sessionToken);
        } catch {
          // Ignore storage restrictions
        }
      }
      onSignupVerified({ name: fullName.trim() || 'Workspace Owner', email: email.trim() });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (!email.includes('@') || password.length < 4) {
      setError('Enter a valid email and password.');
      return;
    }
    setLoading(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const { error: loginError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (loginError) {
          setError(loginError.message);
          return;
        }
        onLoginSuccess();
        return;
      }

      const res = await crmApi.auth.login({ email: email.trim(), password });
      if (res.sessionToken) {
        try {
          if (rememberMe) {
            localStorage.setItem('novacrm_session_token', res.sessionToken);
          } else {
            sessionStorage.setItem('novacrm_session_token', res.sessionToken);
          }
        } catch {
          // Ignore storage restrictions
        }
      }
      onLoginSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.includes('@')) {
      setError('Enter the email address associated with your account.');
      return;
    }
    setLoading(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: window.location.origin,
        });
        if (resetError) {
          setError(resetError.message);
          return;
        }
        setNotice(`Password reset link sent to ${email.trim()}. Check your email inbox.`);
        return;
      }
      await simulateDelay();
      setNotice(`Password reset instructions sent to ${email}.`);
      setMode('reset');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const { error: updateError } = await supabase.auth.updateUser({
          password: newPassword,
        });
        if (updateError) {
          setError(updateError.message);
          return;
        }
        setNotice('Password updated. You can now sign in with your new credentials.');
        setPassword(newPassword);
        setMode('login');
        return;
      }
      await simulateDelay();
      setNotice('Password updated. You can now sign in with your new credentials.');
      setPassword(newPassword);
      setMode('login');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError(null);
    setLoading(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const { error: oauthError } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: { redirectTo: window.location.origin },
        });
        if (oauthError) {
          setError(oauthError.message);
        }
        return;
      }
      await simulateDelay(380);
      onLoginSuccess();
    } finally {
      setLoading(false);
    }
  };

  const activeOnboardingStep = mode === 'otp' ? 2 : 1;

  return (
    <div className="min-h-screen bg-[#090909] luxury-canvas-grid text-white flex flex-col justify-between p-4 sm:p-8 relative overflow-hidden">
      {/* Subtle Ambient Gold Illumination */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-[-120px] left-1/2 -translate-x-1/2 w-[680px] h-[340px] rounded-full bg-[#D4AF37]/[0.07] blur-[130px]"
      />

      {/* Top Navigation */}
      <div className="max-w-5xl w-full mx-auto flex items-center justify-between relative z-10">
        <button
          type="button"
          onClick={onBackToLanding}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[#292929] bg-[#111111]/80 text-xs text-[#A1A1AA] hover:text-[#F5D76E] hover:border-[#D4AF37]/40 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Landing</span>
        </button>

        <div className="flex items-center gap-2.5">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="2" y="2" width="20" height="20" rx="5" stroke="#D4AF37" strokeWidth="1.6" />
            <path d="M7.5 16.5V7.5L16.5 16.5V7.5" stroke="#F5D76E" strokeWidth="1.75" strokeLinecap="round" />
          </svg>
          <span className="font-display text-sm font-bold tracking-[0.1em] text-white">NOVACRM</span>
        </div>
      </div>

      {/* Main Architectural Card */}
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.99 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: LUXURY_EASE }}
        className="max-w-5xl w-full mx-auto my-6 sm:my-10 rounded-2xl bg-[#111111] border border-[#292929] shadow-[0_32px_90px_rgba(0,0,0,0.85)] overflow-hidden relative z-10 grid grid-cols-1 lg:grid-cols-12"
      >
        {/* Top Metallic Gold Rim Hairline */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-[#D4AF37]/70 to-transparent z-20"
        />

        {/* Left Editorial Brand Column */}
        <div className="hidden lg:flex lg:col-span-5 bg-[#0D0D0D] border-r border-[#292929] p-8 xl:p-10 flex-col justify-between relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-[#D4AF37]/[0.08] blur-[90px]"
          />

          <div className="relative z-10 space-y-7">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#D4AF37]">
                Executive Revenue Suite
              </p>
              <h2 className="mt-3 font-display text-2xl xl:text-[28px] font-bold leading-[1.18] tracking-[-0.02em] text-white">
                Manage Relationships.{' '}
                <span className="bg-gradient-to-r from-[#C9A227] via-[#F5D76E] to-[#D4AF37] bg-clip-text text-transparent">
                  Accelerate Growth.
                </span>
              </h2>
              <p className="mt-3 text-xs text-[#A1A1AA] leading-relaxed">
                Unify leads, visual pipelines, proposals, invoices, and Gemini revenue intelligence in one isolated
                workspace.
              </p>
            </div>

            {/* 3-Step Onboarding Progress */}
            <div className="space-y-3 pt-2 border-t border-[#292929]">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#A1A1AA] pt-2">
                Workspace Provisioning
              </p>
              {[
                { step: 1, title: 'Create Account', sub: 'Personalize your executive credentials' },
                { step: 2, title: 'Verify Work Email', sub: 'Confirm 6-digit security code' },
                { step: 3, title: 'Configure Workspace', sub: 'Set currency, team & pipeline stages' },
              ].map((item) => {
                const isActive = mode === 'signup' || mode === 'otp' ? item.step === activeOnboardingStep : false;
                const isDone = mode === 'otp' && item.step === 1;
                return (
                  <div key={item.step} className="flex items-start gap-3">
                    <div
                      className={`w-6 h-6 rounded-md flex items-center justify-center text-[11px] font-mono-tabular font-semibold shrink-0 border transition-colors ${
                        isDone
                          ? 'bg-[#D4AF37] border-[#D4AF37] text-[#090909]'
                          : isActive
                            ? 'bg-[#D4AF37]/15 border-[#D4AF37]/60 text-[#F5D76E]'
                            : 'bg-[#171717] border-[#292929] text-zinc-500'
                      }`}
                    >
                      {isDone ? <Check className="w-3.5 h-3.5" /> : `0${item.step}`}
                    </div>
                    <div>
                      <p className={`text-xs font-semibold ${isActive || isDone ? 'text-white' : 'text-[#A1A1AA]'}`}>
                        {item.title}
                      </p>
                      <p className="text-[11px] text-zinc-500">{item.sub}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Key Capabilities */}
            <div className="space-y-2.5 pt-3 border-t border-[#292929]">
              {[
                'Isolated workspaces with role-based permissions',
                'AI lead scoring, email studio & call summarizer',
                'Instant CSV import & visual deal pipelines',
              ].map((point) => (
                <div key={point} className="flex items-center gap-2.5 text-xs text-zinc-300">
                  <Sparkles className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                  <span>{point}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Client Signature Quote */}
          <div className="relative z-10 mt-8 p-4 rounded-xl bg-[#171717]/90 border border-[#292929]">
            <p className="text-xs text-zinc-300 leading-relaxed italic">
              “NOVACRM gave our advisory partners immediate pipeline clarity and saved 12 hours a week on manual client
              follow-ups.”
            </p>
            <div className="mt-3 flex items-center justify-between text-[11px]">
              <span className="font-semibold text-[#F5D76E]">Elena Rostova</span>
              <span className="text-zinc-500">Managing Partner, Aurelia Advisory</span>
            </div>
          </div>
        </div>

        {/* Right Form Column */}
        <div className="lg:col-span-7 bg-[#171717] p-6 sm:p-10 flex flex-col justify-center">
          {/* Mode Switch Tabs for Login / Signup */}
          {(mode === 'login' || mode === 'signup') && (
            <div className="relative grid grid-cols-2 p-1 rounded-xl bg-[#0D0D0D] border border-[#292929] mb-7">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setNotice(null);
                  setMode('login');
                }}
                className={`relative z-10 py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  mode === 'login' ? 'text-[#090909]' : 'text-[#A1A1AA] hover:text-white'
                }`}
              >
                {mode === 'login' && (
                  <motion.div
                    layoutId="auth-mode-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-lg bg-gradient-to-r from-[#C9A227] via-[#D4AF37] to-[#F5D76E]"
                  />
                )}
                <span className="relative z-10">Sign In</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setNotice(null);
                  setMode('signup');
                }}
                className={`relative z-10 py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  mode === 'signup' ? 'text-[#090909]' : 'text-[#A1A1AA] hover:text-white'
                }`}
              >
                {mode === 'signup' && (
                  <motion.div
                    layoutId="auth-mode-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-lg bg-gradient-to-r from-[#C9A227] via-[#D4AF37] to-[#F5D76E]"
                  />
                )}
                <span className="relative z-10">Create Account</span>
              </button>
            </div>
          )}

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-[#EF4444]/10 border border-[#EF4444]/35 text-xs text-rose-300">
              {error}
            </div>
          )}

          {notice && (
            <div className="mb-4 p-3 rounded-xl bg-[#22C55E]/10 border border-[#22C55E]/35 text-xs text-emerald-300 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{notice}</span>
            </div>
          )}

          <AnimatePresence mode="wait">
            {mode === 'login' && (
              <motion.form
                key="login"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.22, ease: LUXURY_EASE }}
                onSubmit={handleLogin}
                className="space-y-4"
              >
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D4AF37]">
                    Workspace Access
                  </p>
                  <h1 className="text-2xl font-bold text-white mt-1">Welcome back</h1>
                  <p className="text-xs text-[#A1A1AA] mt-1">Sign in to continue to your NOVACRM command center.</p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">Work Email</label>
                  <div className={fieldWrapperClass}>
                    <Mail className="w-4 h-4 text-zinc-500 absolute left-3.5 pointer-events-none" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="marcus@aureliaadvisory.com"
                      className={fieldInputClass}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-medium text-[#A1A1AA]">Password</label>
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setNotice(null);
                        setMode('forgot');
                      }}
                      className="text-xs text-[#D4AF37] hover:text-[#F5D76E] cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className={fieldWrapperClass}>
                    <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 pointer-events-none" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className={`${fieldInputClass} pr-10`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3 text-zinc-500 hover:text-[#F5D76E] cursor-pointer"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <label className="flex items-center gap-2.5 text-xs text-[#A1A1AA] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="accent-[#D4AF37] rounded"
                  />
                  <span>Keep me signed in on this device</span>
                </label>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-xl text-xs font-semibold bg-gradient-to-r from-[#C9A227] via-[#D4AF37] to-[#F5D76E] text-[#090909] hover:brightness-110 transition-all shadow-[0_8px_28px_rgba(212,175,55,0.22)] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
                  <span>{loading ? 'Signing in...' : 'Sign In to Workspace'}</span>
                </button>

                <div className="relative py-2">
                  <div className="border-t border-[#292929]" />
                  <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-[#171717] px-3 text-[11px] text-[#A1A1AA]">
                    or continue with
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2.5">
                  <button
                    type="button"
                    onClick={handleGoogleLogin}
                    disabled={loading}
                    className={`${secondaryBtnClass} w-full py-2.5 rounded-xl`}
                  >
                    <span>Continue with Google</span>
                  </button>
                  <button
                    type="button"
                    onClick={onLoginSuccess}
                    className="w-full py-2 rounded-xl text-xs font-medium text-[#F5D76E] hover:bg-[#D4AF37]/10 transition-colors cursor-pointer"
                  >
                    Instant Demo Access (Aurelia Executive Advisory) →
                  </button>
                </div>
              </motion.form>
            )}

            {mode === 'signup' && (
              <motion.form
                key="signup"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.22, ease: LUXURY_EASE }}
                onSubmit={handleSignup}
                className="space-y-4"
              >
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D4AF37]">
                    Step 01 · Account Registration
                  </p>
                  <h1 className="text-2xl font-bold text-white mt-1">Create your account</h1>
                  <p className="text-xs text-[#A1A1AA] mt-1">
                    Establish your credentials to launch a tailored NOVACRM workspace.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">Full Name</label>
                  <div className={fieldWrapperClass}>
                    <User className="w-4 h-4 text-zinc-500 absolute left-3.5 pointer-events-none" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Alex Mercer"
                      className={fieldInputClass}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">Work Email</label>
                    <div className={fieldWrapperClass}>
                      <Mail className="w-4 h-4 text-zinc-500 absolute left-3.5 pointer-events-none" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="alex@company.com"
                        className={fieldInputClass}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">Phone Number</label>
                    <div className={fieldWrapperClass}>
                      <Phone className="w-4 h-4 text-zinc-500 absolute left-3.5 pointer-events-none" />
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+1 (555) 234-8910"
                        className={fieldInputClass}
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">Password</label>
                    <div className={fieldWrapperClass}>
                      <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 pointer-events-none" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Min. 6 chars"
                        className={`${fieldInputClass} pr-10`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-3 text-zinc-500 hover:text-[#F5D76E] cursor-pointer"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">Confirm Password</label>
                    <div className={fieldWrapperClass}>
                      <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 pointer-events-none" />
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        required
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Repeat password"
                        className={`${fieldInputClass} pr-10`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((v) => !v)}
                        className="absolute right-3 text-zinc-500 hover:text-[#F5D76E] cursor-pointer"
                        aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                      >
                        {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Subtle Metallic Password Strength Bar */}
                {password.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="grid grid-cols-4 gap-1.5">
                      {[1, 2, 3, 4].map((level) => (
                        <div
                          key={level}
                          className={`h-1 rounded-full transition-colors duration-300 ${
                            passwordStrength >= level
                              ? passwordStrength >= 3
                                ? 'bg-gradient-to-r from-[#C9A227] to-[#F5D76E]'
                                : 'bg-[#8F7426]'
                              : 'bg-[#292929]'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-[11px] text-[#A1A1AA] flex items-center justify-between">
                      <span>
                        Security:{' '}
                        <span className="text-[#F5D76E] font-medium">
                          {passwordStrength <= 1
                            ? 'Basic'
                            : passwordStrength === 2
                              ? 'Fair'
                              : passwordStrength === 3
                                ? 'Strong'
                                : 'Executive Grade'}
                        </span>
                      </span>
                      {confirmPassword.length > 0 && (
                        <span className={password === confirmPassword ? 'text-[#22C55E]' : 'text-rose-400'}>
                          {password === confirmPassword ? 'Passwords match' : 'Passwords do not match'}
                        </span>
                      )}
                    </p>
                  </div>
                )}

                <label className="flex items-start gap-2.5 text-xs text-[#A1A1AA] cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => setAcceptedTerms(e.target.checked)}
                    className="accent-[#D4AF37] mt-0.5 rounded"
                  />
                  <span>I agree to the NOVACRM Terms of Service and Workspace Privacy Policy.</span>
                </label>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-xl text-xs font-semibold bg-gradient-to-r from-[#C9A227] via-[#D4AF37] to-[#F5D76E] text-[#090909] hover:brightness-110 transition-all shadow-[0_8px_28px_rgba(212,175,55,0.22)] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
                  <span>{loading ? 'Creating account...' : 'Continue to Email Verification'}</span>
                </button>

                <div className="relative py-1.5">
                  <div className="border-t border-[#292929]" />
                  <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-[#171717] px-3 text-[11px] text-[#A1A1AA]">
                    or
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={loading}
                  className={`${secondaryBtnClass} w-full py-2.5 rounded-xl`}
                >
                  <span>Sign up with Google Workspace</span>
                </button>
              </motion.form>
            )}

            {mode === 'otp' && (
              <motion.form
                key="otp"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.22, ease: LUXURY_EASE }}
                onSubmit={handleVerifyOtp}
                className="space-y-4"
              >
                <div className="w-11 h-11 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/35 flex items-center justify-center text-[#F5D76E]">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D4AF37]">
                    Step 02 · Email Verification
                  </p>
                  <h1 className="text-2xl font-bold text-white mt-1">Verify your email</h1>
                  <p className="text-xs text-[#A1A1AA] mt-1">
                    Enter the 6-digit verification code sent to <span className="text-white">{email}</span>.
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">6-Digit OTP Code</label>
                  <input
                    type="text"
                    maxLength={8}
                    required
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="000000"
                    className="w-full bg-[#090909] border border-[#292929] rounded-xl px-4 py-3 text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#D4AF37] font-mono-tabular tracking-[0.4em] text-center text-lg"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-xl text-xs font-semibold bg-gradient-to-r from-[#C9A227] via-[#D4AF37] to-[#F5D76E] text-[#090909] hover:brightness-110 transition-all shadow-[0_8px_28px_rgba(212,175,55,0.22)] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                  <span>{loading ? 'Verifying...' : 'Verify & Set Up Workspace'}</span>
                </button>
                <div className="flex items-center justify-between text-xs pt-1">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleResendOtp}
                    className="text-[#D4AF37] hover:text-[#F5D76E] cursor-pointer disabled:opacity-50"
                  >
                    Resend code
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('signup')}
                    className="text-[#A1A1AA] hover:text-white cursor-pointer"
                  >
                    Edit email
                  </button>
                </div>
              </motion.form>
            )}

            {mode === 'forgot' && (
              <motion.form
                key="forgot"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.22, ease: LUXURY_EASE }}
                onSubmit={handleForgot}
                className="space-y-4"
              >
                <div className="w-11 h-11 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/35 flex items-center justify-center text-[#F5D76E]">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-white">Reset your password</h1>
                  <p className="text-xs text-[#A1A1AA] mt-1">
                    Enter your account email and we will send a verification link.
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">Email Address</label>
                  <div className={fieldWrapperClass}>
                    <Mail className="w-4 h-4 text-zinc-500 absolute left-3.5 pointer-events-none" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@company.com"
                      className={fieldInputClass}
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-xl text-xs font-semibold bg-gradient-to-r from-[#C9A227] via-[#D4AF37] to-[#F5D76E] text-[#090909] hover:brightness-110 transition-all inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
                  <span>{loading ? 'Sending...' : 'Send Reset Link'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="w-full text-xs text-[#A1A1AA] hover:text-white cursor-pointer"
                >
                  Back to Sign In
                </button>
              </motion.form>
            )}

            {mode === 'reset' && (
              <motion.form
                key="reset"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.22, ease: LUXURY_EASE }}
                onSubmit={handleReset}
                className="space-y-4"
              >
                <div className="w-11 h-11 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/35 flex items-center justify-center text-[#F5D76E]">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-white">Set new password</h1>
                  <p className="text-xs text-[#A1A1AA] mt-1">Choose a strong password for your NOVACRM account.</p>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">New Password</label>
                  <div className={fieldWrapperClass}>
                    <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 pointer-events-none" />
                    <input
                      type="password"
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Min. 6 characters"
                      className={fieldInputClass}
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">Confirm New Password</label>
                  <div className={fieldWrapperClass}>
                    <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 pointer-events-none" />
                    <input
                      type="password"
                      required
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      placeholder="Repeat new password"
                      className={fieldInputClass}
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-xl text-xs font-semibold bg-gradient-to-r from-[#C9A227] via-[#D4AF37] to-[#F5D76E] text-[#090909] hover:brightness-110 transition-all inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                  <span>{loading ? 'Updating...' : 'Save New Password'}</span>
                </button>
              </motion.form>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      <p className="text-center text-[11px] text-[#A1A1AA]/70 relative z-10">
        NOVACRM · Manage Relationships. Accelerate Growth.
      </p>
    </div>
  );
}
