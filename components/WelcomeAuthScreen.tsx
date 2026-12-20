'use client';

import React, { useEffect, useState } from 'react';
import { clsx } from 'clsx';
import { supabase, isSupabaseConfigured, setLocalUser, generateValidUUID } from '../lib/supabase-client';
import { globalStore } from '../lib/store';

interface WelcomeAuthScreenProps {
  onAuthenticated: () => void;
  initialMode?: 'login' | 'register';
}

const fieldClass =
  'w-full h-[52px] rounded-[14px] border border-line-field bg-white px-4 text-base text-ink outline-none focus:border-brand';

export const WelcomeAuthScreen: React.FC<WelcomeAuthScreenProps> = ({ onAuthenticated, initialMode = 'login' }) => {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  // Texts reveal: the welcome lines rise in once the screen has painted.
  const [revealed, setRevealed] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setRevealed(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const switchMode = (next: 'login' | 'register') => {
    setMode(next);
    setErrorMessage(null);
    setSuccessMessage(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    if (mode === 'register' && password.length < 6) {
      setErrorMessage('Your password needs at least 6 characters.');
      setLoading(false);
      return;
    }

    if (isSupabaseConfigured && supabase) {
      try {
        if (mode === 'login') {
          const { data, error } = await supabase.auth.signInWithPassword({ email, password });
          if (error) {
            setErrorMessage(error.message);
            setLoading(false);
            return;
          }
          if (data.user) {
            setLocalUser({
              id: data.user.id,
              email: data.user.email || email,
              fullName: data.user.user_metadata?.full_name || email.split('@')[0]
            });
            onAuthenticated();
            return;
          }
        } else {
          const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: { data: { full_name: fullName, week_start_day: 0 } }
          });
          if (error) {
            setErrorMessage(error.message);
            setLoading(false);
            return;
          }
          if (data.user) {
            await supabase.from('profiles').upsert({ id: data.user.id, full_name: fullName, week_start_day: 0 });
            setSuccessMessage('Your account is ready. Check your email to confirm it, then sign in.');
            setMode('login');
            setLoading(false);
            return;
          }
        }
      } catch (err: unknown) {
        setErrorMessage(err instanceof Error ? err.message : 'Something went wrong. Try again.');
        setLoading(false);
        return;
      }
    }

    // Local-first fallback when no Supabase project is configured.
    const name = mode === 'register' && fullName.trim() ? fullName.trim() : email ? email.split('@')[0] : 'Hifz Learner';
    setLocalUser({ id: generateValidUUID(), email: email || 'learner@rabt.app', fullName: name });
    if (mode === 'register' && fullName.trim()) globalStore.updateProfile({ full_name: fullName.trim() });
    onAuthenticated();
  };

  const isRegister = mode === 'register';

  return (
    <div className="min-h-screen bg-paper flex justify-center">
      <div className="w-full max-w-lg px-6 pt-20 pb-10 flex flex-col gap-7">
        <div className={clsx('t-stagger flex flex-col gap-3.5', revealed && 'is-shown')}>
          <span className="t-stagger-line !flex w-16 h-16 rounded-[20px] bg-brand text-white flex items-center justify-center">
            <span className="font-arabic text-[26px] leading-none select-none">رَبْط</span>
          </span>
          <h1 className="t-stagger-line t-stagger-line--2 text-[32px] font-bold leading-tight tracking-tight text-ink">
            Keep your hifz firm
          </h1>
          <p className="t-stagger-line t-stagger-line--3 text-[17px] text-muted leading-relaxed">
            A calm place to track what you have memorized and what needs revising today.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
          {/* Accordion expand: the name field opens when creating an account. */}
          <div className="t-acc-panel -mb-3.5" data-open={isRegister} inert={!isRegister}>
            <div className="t-acc-panel-inner pb-3.5">
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-muted-strong">Your name</span>
                <input
                  className={fieldClass}
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  autoComplete="name"
                  required={isRegister}
                />
              </label>
            </div>
          </div>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold text-muted-strong">Email</span>
            <input
              className={fieldClass}
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold text-muted-strong">Password</span>
            <input
              className={fieldClass}
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              required
            />
            {isRegister && <span className="text-[13px] text-muted">At least 6 characters</span>}
          </label>

          {errorMessage && (
            <div role="alert" className="t-shake rounded-[14px] bg-[#FBEAE8] text-danger text-sm px-4 py-3">
              {errorMessage}
            </div>
          )}
          {successMessage && (
            <div role="status" className="rounded-[14px] bg-brand-wash text-brand-ink text-sm px-4 py-3">
              {successMessage}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="t-press mt-1 h-[54px] rounded-2xl bg-brand text-white font-bold text-[17px] disabled:opacity-60"
          >
            {loading ? 'One moment…' : isRegister ? 'Create account' : 'Sign in'}
          </button>
        </form>

        <div className="text-center text-[15px] text-muted">
          {isRegister ? 'Already have an account? ' : 'New to Rabt? '}
          <button
            type="button"
            onClick={() => switchMode(isRegister ? 'login' : 'register')}
            className="text-brand font-semibold"
          >
            {isRegister ? 'Sign in' : 'Create an account'}
          </button>
        </div>
      </div>
    </div>
  );
};
