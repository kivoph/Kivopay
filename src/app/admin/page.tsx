'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { db } from '@/lib/supabase/client';
import { q, useData } from '@/lib/useData';
import { peso } from '@/lib/money';
import { nice, today } from '@/lib/dates';
import { IncomeExpenseChart } from '@/components/charts';
import { Button } from '@/components/ui/button';
import { Card, Empty, ErrorNote, Loading } from '@/components/ui/card';
import { UserStatus } from '@/components/presence';

const TABS = ['Overview', 'Payments', 'Users', 'Plans', 'Activity'] as const;

export default function Admin() {
  const [tab, setTab] = useState<(typeof TABS)[number]>('Overview');
  const [problem, setProblem] = useState('');
  const { data, error, reload } = useData(async () => {
    const { data: { user } } = await db().auth.getUser();
    const me = await q<any>(db().from('profiles').select('is_admin').eq('id', user!.id).single());
    // the database enforces this too; this only hides the screen
    if (!me.is_admin) throw new Error('Admins only');
    const [stats, users, payments, plans, activity] = await Promise.all([
      q<any>(db().rpc('admin_stats')),
      q<any[]>(db().from('profiles').select('*, subscriptions(plan_code,current_period_end)').order('created_at', { ascending: false }).limit(200)),
      q<any[]>(db().from('payments').select('*, profiles!payments_user_id_fkey(email)').order('status', { ascending: false }).order('created_at', { ascending: false }).limit(200)),
      q<any[]>(db().from('plans').select('*').order('sort')),
      q<any[]>(db().from('activity_log').select('*, profiles(email)').order('id', { ascending: false }).limit(100)),
    ]);
    return { stats, users, payments, plans, activity };
  }, []);

  // refresh so the online status stays current
  useEffect(() => { const t = setInterval(reload, 30000); return () => clearInterval(t); }, [reload]);

  const act = async (fn: () => PromiseLike<any>) => { setProblem(''); try { await q(fn()); reload(); } catch (x) { setProblem((x as Error).message); } };
  const proof = async (path: string) => {
    const tab = window.open('', '_blank');
    const r = await db().storage.from('proofs').createSignedUrl(path, 60);
    if (r.data && tab) tab.location.href = r.data.signedUrl; else tab?.close();
  };

  if (error) return <div className="p-6"><ErrorNote message={error} retry={reload} /></div>;
  if (!data) return <div className="p-6"><Loading /></div>;
  const s = data.stats;

  return (
    <main className="mx-auto max-w-5xl space-y-4 p-4">
      <div className="flex justify-between"><h1 className="text-2xl font-bold">KIVOPAY Admin</h1><Link href="/app" className="text-brand">← Back to app</Link></div>
      <div className="flex flex-wrap gap-2">{TABS.map(t => <Button key={t} size="sm" variant={t === tab ? 'default' : 'outline'} onClick={() => setTab(t)}>{t}</Button>)}</div>
      {problem && <ErrorNote message={problem} />}

      {tab === 'Overview' && <>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[['Users', s.users], ['Active paid subscriptions', s.paid], ['Total revenue', peso(s.revenue)], ['Pending payments', s.pending]].map(([l, v]) => <Card key={l}><p className="text-sm text-slate-500">{l}</p><p className="text-2xl font-bold">{v}</p></Card>)}
        </div>
        <Card><h2 className="mb-2 font-semibold">Approved revenue by month</h2>
          {s.monthly.length ? <IncomeExpenseChart data={s.monthly.map((m: any) => ({ label: m.month, income: Number(m.total), expense: 0 }))} /> : <Empty>No revenue yet.</Empty>}
        </Card>
      </>}

      {tab === 'Payments' && <Card>{!data.payments.length ? <Empty>No payments.</Empty> : data.payments.map(p => (
        <div key={p.id} className="flex flex-wrap items-center gap-2 border-b border-line py-3 text-sm">
          <div className="mr-auto"><p className="font-medium">{p.profiles?.email}</p><p className="text-xs text-slate-500">{p.plan_code} · {peso(p.amount)} · {p.method} {p.reference_no} · {nice(today(new Date(p.created_at)))}</p></div>
          {p.proof_path && <Button size="sm" variant="ghost" onClick={() => proof(p.proof_path)}>Proof</Button>}
          {p.status === 'pending' ? <>
            <Button size="sm" onClick={() => confirm('Confirm you received this money. Approve?') && act(() => db().rpc('review_payment', { payment: p.id, approve: true }))}>Approve</Button>
            <Button size="sm" variant="danger" onClick={() => confirm('Reject this payment?') && act(() => db().rpc('review_payment', { payment: p.id, approve: false }))}>Reject</Button>
          </> : <span className="capitalize">{p.status}</span>}
        </div>
      ))}</Card>}

      {tab === 'Users' && <Card>{data.users.map(u => {
        const sub = Array.isArray(u.subscriptions) ? u.subscriptions[0] : u.subscriptions;
        return (
          <div key={u.id} className="flex flex-wrap items-center gap-2 border-b border-line py-3 text-sm">
            <div className="mr-auto"><p className="font-medium">{u.email}{u.is_admin && ' (admin)'}{u.is_suspended && ' · suspended'}</p><p className="text-xs text-slate-500">Joined {nice(today(new Date(u.created_at)))}{sub?.current_period_end && ' · paid until ' + nice(today(new Date(sub.current_period_end)))}</p><UserStatus u={u} /></div>
            <select aria-label="Plan" className="!w-auto" value={sub?.plan_code ?? 'free'} onChange={e => confirm(`Set ${u.email} to ${e.target.value}? Paid plans run 30 days from now.`) && act(() => db().rpc('admin_set_subscription', { target: u.id, plan: e.target.value, ends: new Date(Date.now() + 30 * 86400000).toISOString() }))}>
              {data.plans.map(p => <option key={p.code} value={p.code}>{p.name}</option>)}
            </select>
            <Button size="sm" variant="danger" onClick={() => confirm(`${u.is_suspended ? 'Restore' : 'Suspend'} ${u.email}?`) && act(() => db().rpc('admin_set_suspended', { target: u.id, suspended: !u.is_suspended }))}>{u.is_suspended ? 'Restore' : 'Suspend'}</Button>
          </div>
        );
      })}</Card>}

      {tab === 'Plans' && <div className="grid gap-3 sm:grid-cols-2">{data.plans.map(p => (
        <Card key={p.code}><form className="space-y-2 text-sm" onSubmit={e => {
          e.preventDefault(); const f = new FormData(e.currentTarget);
          act(() => db().from('plans').update({ name: String(f.get('name')), price: Number(f.get('price')), is_active: f.get('active') === 'on' }).eq('code', p.code));
        }}>
          <label className="block">Name<input name="name" defaultValue={p.name} required /></label>
          <label className="block">Monthly price (PHP)<input name="price" type="number" min="0" step="0.01" defaultValue={p.price} disabled={p.code === 'free'} /></label>
          <label className="flex gap-2"><input className="!w-4" name="active" type="checkbox" defaultChecked={p.is_active} disabled={p.code === 'free'} />Available for purchase</label>
          {p.code !== 'free' && <Button size="sm">Save</Button>}
        </form></Card>
      ))}</div>}

      {tab === 'Activity' && <Card>{!data.activity.length ? <Empty>No activity.</Empty> : data.activity.map(a => (
        <p key={a.id} className="border-b border-line py-2 text-sm">{new Date(a.created_at).toLocaleString('en-PH', { timeZone: 'Asia/Manila' })} · {a.profiles?.email} · {a.action} {a.entity}</p>
      ))}</Card>}
    </main>
  );
}
