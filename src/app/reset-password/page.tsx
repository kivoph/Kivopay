'use client';
import { useEffect, useState } from 'react';
import { db } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, ErrorNote } from '@/components/ui/card';
export default function Reset() {
  const [error, setError] = useState('');
  const [ready, setReady] = useState<boolean | null>(null);
  useEffect(() => {
    (async () => {
      const { data } = await db().auth.getSession();
      setReady(!!data.session);
    })();
  }, []);
  return (
    <main className="grid min-h-screen place-items-center p-4">
      <Card className="w-full max-w-sm">
        <h1 className="mb-4 text-xl font-bold">Set a new password</h1>
        {ready === false && <p className="mb-3 text-sm">This reset link is invalid or expired. <a className="underline" href="/login?error=link">Request a new one</a>.</p>}
        <form className="space-y-3" onSubmit={async e => {
          e.preventDefault();
          const password = String(new FormData(e.currentTarget).get('password'));
          if (password.length < 8) return setError('Password needs at least 8 characters');
          const { error } = await db().auth.updateUser({ password });
          if (error) setError(error.message); else { document.cookie = 'kivo_reset=; path=/; max-age=0'; location.href = '/app'; }
        }}>
          <input name="password" type="password" placeholder="New password" autoComplete="new-password" />
          {error && <ErrorNote message={error} />}
          <Button className="w-full">Save password</Button>
        </form>
      </Card>
    </main>
  );
}
