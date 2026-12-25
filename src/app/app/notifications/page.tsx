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
  const [problem, setProblem] = useState('');

  /** read = true marks as read, false marks as unread. No id means all unread ones. */
  const mark = async (read: boolean, id?: string) => {
    setBusy(true); setProblem('');
    try {
      const change = db().from('notifications').update({ read_at: read ? new Date().toISOString() : null });
      const rows = await q<any[]>((id ? change.eq('id', id) : change.is('read_at', null)).select('id'));
      if (id && !rows.length) throw new Error('Nothing was updated. Please sign in again.');
      await reload();
    } catch (e) {
      setProblem((e as Error).message);
    }
    setBusy(false);
  };

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">Notifications & Reminders</h1>
        <Button size="sm" variant="outline" disabled={busy || !data?.some(n => !n.read_at)} onClick={() => mark(true)}>Mark all read</Button>
      </div>
      {problem && <p role="alert" className="mb-3 rounded-xl border border-line bg-white p-3 text-sm text-red-600">{problem}</p>}
      <Card>
        {error ? <ErrorNote message={error} retry={reload} /> : !data ? <Loading /> : !data.length ? <Empty>You’re all caught up.</Empty> : data.map(n => (
          <div key={n.id} className="flex items-start gap-3 border-b border-line py-3">
            <span aria-hidden className={'mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ' + (n.read_at ? 'bg-transparent' : 'bg-brand')} />
            <div className={'min-w-0 flex-1 ' + (n.read_at ? 'opacity-60' : '')}>
              <p className="font-medium">{n.title}</p>
              <p className="text-xs text-slate-500">{n.body} · {nice(today(new Date(n.created_at)))}</p>
            </div>
            <Button size="sm" variant="outline" className="shrink-0 !text-xs" disabled={busy} onClick={() => mark(!n.read_at, n.id)}>
              {n.read_at ? 'Mark unread' : 'Mark read'}
            </Button>
          </div>
        ))}
      </Card>
    </>
  );
}
