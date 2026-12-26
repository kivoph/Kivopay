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
const date = (d: string) => nice(today(new Date(d)));

export default function Admin() {
  const [tab, setTab] = useState<(typeof TABS)[number]>('Overview');
  const [problem, setProblem] = useState('');
  const [search, setSearch] = useState('');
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
    const win = window.open('', '_blank');
    const r = await db().storage.from('proofs').createSignedUrl(path, 60);
    if (r.data && win) win.location.href = r.data.signedUrl; else win?.close();
  };

  if (error) return <div className="p-6"><ErrorNote message={error} retry={reload} /></div>;
  if (!data) return <div className="p-6"><Loading /></div>;
  const s = data.stats;
  const online = data.users.filter(u => u.last_seen && Date.now() - new Date(u.last_seen).getTime() < 120000).length;
  const shown = data.users.filter(u => (u.email ?? '').toLowerCase().includes(search.trim().toLowerCase()));

  return (
    <main className="mx-auto max-w-3xl space-y-4 p-4 pb-10">
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-bold">KIVOPAY Admin</h1>
        <Link href="/app" className="text-sm font-medium text-brand">← Back to app</Link>
      </header>

      <nav className="flex gap-1 overflow-x-auto rounded-full border border-line bg-white p-1">
        {TABS.map(t => (
          <button key={t} type="button" onClick={() => setTab(t)}
            className={'flex-1 whitespace-nowrap rounded-full px-3 py-2 text-sm font-semibold ' + (t === tab ? 'bg-brand text-white' : 'text-slate-500')}>
            {t}{t === 'Payments' && s.pending > 0 ? ` (${s.pending})` : ''}
          </button>
        ))}
      </nav>
      {problem && <ErrorNote message={problem} />}

      {tab === 'Overview' && <>
        <div className="grid grid-cols-2 gap-3">
          {[['Users', s.users], ['Active now', online], ['Paid subscribers', s.paid], ['Total revenue', peso(s.revenue)]].map(([label, value]) => (
            <Card key={label}><p className="text-xs text-slate-500">{label}</p><p className="mt-1 text-2xl font-bold">{value}</p></Card>
          ))}
        </div>
        {s.pending > 0 && <Button className="w-full" onClick={() => setTab('Payments')}>Review {s.pending} pending payment(s)</Button>}
        <Card><h2 className="mb-2 font-semibold">Revenue by month</h2>
          {s.monthly.length ? <IncomeExpenseChart data={s.monthly.map((m: any) => ({ label: m.month, income: Number(m.total), expense: 0 }))} /> : <Empty>No revenue yet.</Empty>}
        </Card>
      </>}

      {tab === 'Payments' && (!data.payments.length ? <Card><Empty>No payments.</Empty></Card> : data.payments.map(p => (
        <Card key={p.id}>
          <div className="flex justify-between gap-3">
            <p className="min-w-0 truncate font-semibold">{p.profiles?.email}</p>
            <p className="font-bold">{peso(p.amount)}</p>
          </div>
          <p className="text-xs text-slate-500">{p.plan_code} · {p.method} {p.reference_no} · {date(p.created_at)}</p>
          <div className="mt-3 flex items-center gap-2">
            {p.proof_path && <Button size="sm" variant="outline" onClick={() => proof(p.proof_path)}>Proof</Button>}
            {p.status === 'pending' ? <>
              <Button size="sm" className="ml-auto" onClick={() => confirm('Confirm you received this money. Approve?') && act(() => db().rpc('review_payment', { payment: p.id, approve: true }))}>Approve</Button>
              <Button size="sm" variant="danger" onClick={() => confirm('Reject this payment?') && act(() => db().rpc('review_payment', { payment: p.id, approve: false }))}>Reject</Button>
            </> : <span className="ml-auto text-sm font-semibold capitalize">{p.status}</span>}
          </div>
        </Card>
      )))}

      {tab === 'Users' && <>
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search email" aria-label="Search users" />
        <p className="text-xs text-slate-500">{shown.length} user(s) · {online} active now</p>
        {shown.map(u => {
          const sub = Array.isArray(u.subscriptions) ? u.subscriptions[0] : u.subscriptions;
          return (
            <Card key={u.id}>
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-light font-bold uppercase text-brand">{u.email?.[0]}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{u.email}</p>
                  <UserStatus u={u} />
                </div>
              </div>
              <p className="mt-2 text-xs text-slate-500">
                Joined {date(u.created_at)}{sub?.current_period_end && ` · paid until ${date(sub.current_period_end)}`}
                {u.is_admin && ' · Admin'}{u.is_suspended && ' · Suspended'}
              </p>
              <div className="mt-3 flex items-center gap-2">
                <select aria-label="Plan" className="!w-auto flex-1" value={sub?.plan_code ?? 'free'} onChange={e => confirm(`Set ${u.email} to ${e.target.value}? Paid plans run 30 days from now.`) && act(() => db().rpc('admin_set_subscription', { target: u.id, plan: e.target.value, ends: new Date(Date.now() + 30 * 86400000).toISOString() }))}>
                  {data.plans.map(p => <option key={p.code} value={p.code}>{p.name}</option>)}
                </select>
                <Button size="sm" variant={u.is_suspended ? 'outline' : 'danger'} onClick={() => confirm(`${u.is_suspended ? 'Restore' : 'Suspend'} ${u.email}?`) && act(() => db().rpc('admin_set_suspended', { target: u.id, suspended: !u.is_suspended }))}>{u.is_suspended ? 'Restore' : 'Suspend'}</Button>
              </div>
            </Card>
          );
        })}
      </>}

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
        <div key={a.id} className="border-b border-line py-2 last:border-0">
          <p className="text-sm font-medium">{a.action} {a.entity}</p>
          <p className="truncate text-xs text-slate-500">{a.profiles?.email} · {new Date(a.created_at).toLocaleString('en-PH', { timeZone: 'Asia/Manila', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</p>
        </div>
      ))}</Card>}
    </main>
  );
}
