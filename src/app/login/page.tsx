'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { z } from 'zod';
import { K } from '@/components/brand';
import { db } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, ErrorNote } from '@/components/ui/card';

type Mode = 'signin' | 'signup' | 'forgot';
const email = z.string().email('Enter a valid email');
const password = z.string().min(8, 'Password needs at least 8 characters');

export default function Login() {
  const [mode, setMode] = useState<Mode>('signin');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    if (q.get('mode') === 'signup') setMode('signup');
    if (q.get('error') === 'link') { setMode('forgot'); setError('That reset link is invalid or expired. Please request a new one, and open it in the same browser.'); }
  }, []);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError(''); setInfo('');
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const check = mode === 'forgot' ? email.safeParse(f.email) : z.object({ email, password }).safeParse(f);
    if (!check.success) return setError(check.error.issues[0].message);
    setBusy(true);
    const auth = db().auth, back = `${location.origin}/auth/callback`;
    if (mode === 'signin') {
      const { error } = await auth.signInWithPassword({ email: f.email, password: f.password });
      if (error) setError(error.message); else location.href = '/app';
    } else if (mode === 'signup') {
      const { data, error } = await auth.signUp({ email: f.email, password: f.password, options: { data: { full_name: f.name }, emailRedirectTo: back } });
      if (error) setError(error.message); else if (data.session) location.href = '/app'; else setInfo('Check your email to confirm your account.');
    } else {
      document.cookie = 'kivo_reset=1; path=/; max-age=3600; SameSite=Lax' + (location.protocol === 'https:' ? '; Secure' : '');
      const { error } = await auth.resetPasswordForEmail(f.email, { redirectTo: back });
      if (error) setError(error.message); else setInfo('If that email has an account, a reset link is on its way.');
    }
    setBusy(false);
  }

  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden p-4">
      <span aria-hidden className="absolute -right-32 -top-40 h-[30rem] w-[30rem] rounded-full bg-brand-light" />
      <Card className="relative w-full max-w-sm !rounded-3xl !p-7">
        <Link href="/"><K className="mx-auto h-16" /></Link>
        <h1 className="my-4 text-center text-xl font-bold">{mode === 'signup' ? 'Create your KIVOPAY account' : mode === 'forgot' ? 'Reset password' : 'Sign in to KIVOPAY'}</h1>
        <form onSubmit={submit} className="space-y-3" noValidate>
          {mode === 'signup' && <input name="name" placeholder="Full name" autoComplete="name" maxLength={120} />}
          <input name="email" type="email" placeholder="Email" autoComplete="email" />
          {mode !== 'forgot' && <input name="password" type="password" placeholder="Password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} />}
          {error && <ErrorNote message={error} />}
          {info && <p role="status" className="text-sm text-brand">{info}</p>}
          <Button className="w-full" disabled={busy}>{busy ? 'Please wait...' : mode === 'signup' ? 'Sign up' : mode === 'forgot' ? 'Send link' : 'Sign in'}</Button>
        </form>
        <div className="mt-4 flex justify-between text-sm text-brand">
          <button onClick={() => setMode(mode === 'signin' ? 'signup' : 'signin')}>{mode === 'signin' ? 'Create account' : 'Back to sign in'}</button>
          {mode === 'signin' && <button onClick={() => setMode('forgot')}>Forgot password?</button>}
        </div>
      </Card>
    </main>
  );
}
