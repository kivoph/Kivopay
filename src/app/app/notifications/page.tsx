'use client';
import { useState } from 'react';
import { db } from '@/lib/supabase/client';
import { q, useData } from '@/lib/useData';
import { nice, today } from '@/lib/dates';
import { Button } from '@/components/ui/button';
import { Card, Empty, ErrorNote, Loading } from '@/components/ui/card';
export default function Notifications() {
  const { data, error, reload } = useData(() => q<any[]>(db().from('notifications').select('*').order('created_at', { ascending: false }).limit(100)), []);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const markAll = async () => {
    setBusy(true); setDone(false);
    await db().from('notifications').update({ read_at: new Date().toISOString() }).is('read_at', null);
    reload();
    setBusy(false); setDone(true);
    setTimeout(() => setDone(false), 2500);
  };
  const markOne = async (id: string) => {
    await db().from('notifications').update({ read_at: new Date().toISOString() }).eq('id', id);
    reload();
  };
  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">Notifications & Reminders</h1>
        <Button size="sm" variant="outline" disabled={busy} onClick={markAll}>{busy ? 'Marking...' : done ? '✓ All marked read' : 'Mark all read'}</Button>
      </div>
      <Card>
        {error ? <ErrorNote message={error} retry={reload} /> : !data ? <Loading /> : !data.length ? <Empty>You're all caught up.</Empty> : data.map(n => (
          <button key={n.id} type="button" onClick={() => !n.read_at && markOne(n.id)}
            className={'flex w-full cursor-pointer items-start gap-3 border-b border-line py-3 text-left transition hover:bg-brand-light active:bg-brand-light ' + (n.read_at ? 'opacity-60' : '')}>
            <span aria-hidden className={'mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ' + (n.read_at ? 'bg-transparent' : 'bg-brand')} />
            <span className="block">
              <span className="block font-medium">{n.title}</span>
              <span className="block text-xs text-slate-500">{n.body} · {nice(today(new Date(n.created_at)))}{n.read_at ? '' : ' · Tap to mark as read'}</span>
            </span>
          </button>
        ))}
      </Card>
    </>
  );
}
