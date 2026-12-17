import React, { useState } from 'react';
import { Eye, EyeOff, Loader2, Lock, LogIn, Mail, Phone, User, UserPlus } from 'lucide-react';
import type { ClientUserProfile } from '../types';
import {
  formatAuthErrorMessage,
  registerClientWithPassword,
  sendClientPasswordReset,
  signInClientWithGoogle,
  signInClientWithPassword,
} from '../services/clientAuthService';

interface ClientAuthGateProps {
  title?: string;
  subtitle?: string;
  initialMode?: 'signin' | 'register';
  defaultEmail?: string;
  defaultName?: string;
  compact?: boolean;
  onAuthSuccess?: (profile: ClientUserProfile) => void;
}

export const ClientAuthGate: React.FC<ClientAuthGateProps> = ({
  title = 'Sign In to Message Georgina & Track Your Requests',
  subtitle = 'Communication is secured through your client login and delivered via email and website push notifications — no phone verification required.',
  initialMode = 'signin',
  defaultEmail = '',
  defaultName = '',
  compact = false,
  onAuthSuccess,
}) => {
  const [mode, setMode] = useState<'signin' | 'register'>(initialMode);
  const [name, setName] = useState(defaultName);
  const [email, setEmail] = useState(defaultEmail);
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resetMsg, setResetMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResetMsg(null);
    setBusy(true);
    try {
      if (mode === 'register') {
        if (!name.trim()) {
          setError('Please enter your full name.');
          setBusy(false);
          return;
        }
        if (password.length < 6) {
          setError('Password must be at least 6 characters.');
          setBusy(false);
          return;
        }
        if (password !== confirmPassword) {
          setError('Passwords do not match.');
          setBusy(false);
          return;
        }
        const { profile } = await registerClientWithPassword({
          name: name.trim(),
          email: email.trim(),
          password,
          phone: phone.trim() || undefined,
        });
        onAuthSuccess?.(profile);
      } else {
        const { profile } = await signInClientWithPassword({
          email: email.trim(),
          password,
        });
        onAuthSuccess?.(profile);
      }
    } catch (err) {
      setError(formatAuthErrorMessage(err).message);
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async () => {
    setError(null);
    setResetMsg(null);
    if (!email.trim()) {
      setError('Enter your email address first to reset your password.');
      return;
    }
    try {
      await sendClientPasswordReset(email);
      setResetMsg(`Password reset email sent to ${email.trim()}.`);
    } catch (err) {
      setError(formatAuthErrorMessage(err).message);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setBusy(true);
    try {
      const { profile } = await signInClientWithGoogle();
      onAuthSuccess?.(profile);
    } catch (err) {
      setError(formatAuthErrorMessage(err).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className={`${
        compact ? 'p-5' : 'p-6 sm:p-8'
      } card-chrome-enamel-featured rounded-2xl max-w-xl mx-auto space-y-4`}
    >
      <div className="space-y-1.5 text-center">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary text-primary-light border border-primary/45 text-[11px] font-bold uppercase tracking-wider">
          <Lock className="w-3.5 h-3.5" /> Client Communication Login
        </span>
        <h3 className="font-slab text-lg sm:text-xl font-bold text-secondary">{title}</h3>
        <p className="text-xs text-text-secondary leading-relaxed">{subtitle}</p>
      </div>

      <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-surface-muted border border-border">
        <button
          type="button"
          onClick={() => {
            setMode('signin');
            setError(null);
          }}
          className={`py-2 px-3 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
            mode === 'signin'
              ? 'bg-secondary text-primary-light shadow-sm'
              : 'text-text-secondary hover:text-secondary'
          }`}
        >
          <LogIn className="w-3.5 h-3.5" />
          <span>Client Sign In</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('register');
            setError(null);
          }}
          className={`py-2 px-3 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
            mode === 'register'
              ? 'bg-secondary text-primary-light shadow-sm'
              : 'text-text-secondary hover:text-secondary'
          }`}
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>Create Account</span>
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        {mode === 'register' && (
          <>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-secondary mb-1">
                Full Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-primary absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Jane Doe"
                  className="input-vellum w-full pl-9 pr-3 py-2.5 text-sm min-h-[42px]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-secondary mb-1">
                Phone Number <span className="font-normal text-text-secondary">(Used for referral code &amp; urgent dispatch)</span>
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-primary absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="(407) 555-0199"
                  className="input-vellum w-full pl-9 pr-3 py-2.5 text-sm font-mono min-h-[42px]"
                />
              </div>
            </div>
          </>
        )}

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-secondary mb-1">
            Email Address
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-primary absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="input-vellum w-full pl-9 pr-3 py-2.5 text-sm min-h-[42px]"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-[11px] font-bold uppercase tracking-wider text-secondary">
              Password
            </label>
            {mode === 'signin' && (
              <button
                type="button"
                onClick={handleReset}
                className="text-[11px] font-bold text-primary hover:underline cursor-pointer"
              >
                Forgot password?
              </button>
            )}
          </div>
          <div className="relative">
            <Lock className="w-4 h-4 text-primary absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type={showPassword ? 'text' : 'password'}
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="input-vellum w-full pl-9 pr-9 py-2.5 text-sm min-h-[42px]"
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary cursor-pointer"
              aria-label="Toggle password visibility"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {mode === 'register' && (
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-secondary mb-1">
              Confirm Password
            </label>
            <input
              type={showPassword ? 'text' : 'password'}
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              className="input-vellum w-full px-3 py-2.5 text-sm min-h-[42px]"
            />
          </div>
        )}

        {error && (
          <div className="p-2.5 rounded-lg bg-error-surface border border-error-border text-xs text-error font-semibold">
            {error}
          </div>
        )}
        {resetMsg && (
          <div className="p-2.5 rounded-lg bg-success-surface border border-success-border text-xs text-success font-semibold">
            {resetMsg}
          </div>
        )}

        <button
          type="submit"
          disabled={busy}
          className="btn-enamel-red w-full py-3 rounded-xl text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
        >
          {busy ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Please wait...</span>
            </>
          ) : mode === 'signin' ? (
            <>
              <LogIn className="w-4 h-4" />
              <span>Sign In to Client Portal</span>
            </>
          ) : (
            <>
              <UserPlus className="w-4 h-4" />
              <span>Create Account &amp; Sign In</span>
            </>
          )}
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={handleGoogle}
          className="w-full py-2.5 rounded-xl bg-white border border-border-strong text-secondary text-xs font-bold hover:bg-surface-muted transition-colors cursor-pointer"
        >
          Continue with Google
        </button>
      </form>
    </div>
  );
};
