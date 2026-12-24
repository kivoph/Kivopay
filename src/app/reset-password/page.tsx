'use client';
import { useState } from 'react';
import { db } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, ErrorNote } from '@/components/ui/card';
export default function Reset() {
  const [error, setError] = useState('');
  return (
    <main className="grid min-h-screen place-items-center p-4">
      <Card className="w-full max-w-sm">
        <h1 className="mb-4 text-xl font-bold">Set a new password</h1>
        <form className="space-y-3" onSubmit={async e => {
          e.preventDefault();
          const password = String(new FormData(e.currentTarget).get('password'));
          if (password.length < 8) return setError('Password needs at least 8 characters');
          const { error } = await db().auth.updateUser({ password });
          if (error) setError(error.message); else location.href = '/app';
        }}>
          <input name="password" type="password" placeholder="New password" autoComplete="new-password" />
          {error && <ErrorNote message={error} />}
          <Button className="w-full">Save password</Button>
        </form>
      </Card>
    </main>
  );
}
