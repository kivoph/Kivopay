'use client';
import { db } from '@/lib/supabase/client';
import { q, useData } from '@/lib/useData';
import { nice, today } from '@/lib/dates';
import { Button } from '@/components/ui/button';
import { Card, Empty, ErrorNote, Loading } from '@/components/ui/card';
export default function Notifications() {
  const { data, error, reload } = useData(() => q<any[]>(db().from('notifications').select('*').order('created_at', { ascending: false }).limit(100)), []);
  return (
    <>
      <div className="mb-4 flex justify-between">
        <h1 className="text-2xl font-bold">Notifications & Reminders</h1>
        <Button size="sm" variant="outline" onClick={async () => { await db().from('notifications').update({ read_at: new Date().toISOString() }).is('read_at', null); reload(); }}>Mark all read</Button>
      </div>
      <Card>
        {error ? <ErrorNote message={error} retry={reload} /> : !data ? <Loading /> : !data.length ? <Empty>You're all caught up.</Empty> : data.map(n => (
          <div key={n.id} className={'border-b border-line py-3 ' + (n.read_at ? 'opacity-60' : '')}>
            <p className="font-medium">{n.title}</p><p className="text-xs text-slate-500">{n.body} · {nice(today(new Date(n.created_at)))}</p>
          </div>
        ))}
      </Card>
    </>
  );
}
