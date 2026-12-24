'use client';
import { useState } from 'react';
import { db } from '@/lib/supabase/client';
import { q } from '@/lib/useData';
import { useApp } from '@/components/workspace';
import { Button } from '@/components/ui/button';
import { Card, ErrorNote } from '@/components/ui/card';

export default function Settings() {
  const { profile, plan, workspaces, reload, has, setBusinessId, setMode } = useApp();
  const [msg, setMsg] = useState(''), [error, setError] = useState('');
  const run = async (fn: () => Promise<unknown>, ok: string) => {
    setMsg(''); setError('');
    try { await fn(); setMsg(ok); reload(); } catch (x) { setError((x as Error).message); }
  };
  const businesses = workspaces.filter(w => w.type === 'business');
  const value = (e: React.FormEvent<HTMLFormElement>) => { e.preventDefault(); return String(new FormData(e.currentTarget).get('name')).trim(); };

  return (
    <div className="max-w-xl space-y-4">
      <h1 className="text-2xl font-bold">Settings</h1>
      {error && <ErrorNote message={error} />}{msg && <p role="status" className="text-sm text-brand">{msg}</p>}
      <Card>
        <h2 className="mb-3 font-semibold">Profile</h2>
        <form className="flex gap-2" onSubmit={e => { const name = value(e); run(() => q(db().from('profiles').update({ full_name: name }).eq('id', profile.id)), 'Profile saved'); }}>
          <input name="name" defaultValue={profile.full_name} placeholder="Full name" maxLength={120} /><Button>Save</Button>
        </form>
        <p className="mt-2 text-sm text-slate-500">{profile.email} · {plan.name} plan · PHP · Asia/Manila</p>
      </Card>
      <Card>
        <h2 className="mb-3 font-semibold">Business profiles ({businesses.length}/{plan.max_business})</h2>
        {businesses.map(b => (
          <form key={b.id} className="mb-2 flex gap-2" onSubmit={e => { const name = value(e); if (name) run(() => q(db().from('workspaces').update({ name }).eq('id', b.id)), 'Business renamed'); }}>
            <input name="name" defaultValue={b.name} maxLength={80} />
            <Button variant="outline">Rename</Button>
            <Button type="button" variant="danger" onClick={() => prompt(`This permanently deletes ${b.name} and all its records. Type the business name to confirm.`) === b.name && run(() => q(db().from('workspaces').delete().eq('id', b.id)), 'Business deleted')}>Delete</Button>
          </form>
        ))}
        {has('business') ? (
          <form className="mt-3 flex gap-2" onSubmit={e => {
            const name = value(e), form = e.currentTarget;
            if (name) run(async () => {
              const w = await q<{ id: string }>(db().from('workspaces').insert({ owner_id: profile.id, type: 'business', name }).select('id').single());
              setBusinessId(w.id); setMode('business'); form.reset();
            }, 'Business created');
          }}><input name="name" placeholder="New business name" maxLength={80} /><Button>Add</Button></form>
        ) : <p className="text-sm text-slate-500">Upgrade to Business Pro or Complete on the Billing page to add a business.</p>}
      </Card>
    </div>
  );
}
