'use client';
import { useEffect, useState } from 'react';
import { db } from '@/lib/supabase/client';
import { q, useData } from '@/lib/useData';
import { all } from '@/lib/paging';
import { sum } from '@/lib/money';
import { greeting, monthEnd, monthStart, nice, today } from '@/lib/dates';
import { series, summarize, type Row } from '@/lib/summary';
import { Mascot } from '@/components/mascot';
import { useApp } from '@/components/workspace';
import { DashboardView } from '@/components/dashboard-view';
import { ErrorNote, Loading } from '@/components/ui/card';

const monthName = (ym: string) => new Date(ym + '-01T00:00:00Z').toLocaleDateString('en-PH', { month: 'short', timeZone: 'UTC' });

export default function Dashboard() {
  const { ids, mode, current, version } = useApp();
  const [range, setRange] = useState<'month' | 'year'>('month');
  const [name, setName] = useState('');
  useEffect(() => {
    db().auth.getUser().then(({ data }: any) => {
      const meta = data.user?.user_metadata;
      setName(meta?.full_name || meta?.name || meta?.fullName || '');
    });
  }, []);
  const { data, error, reload } = useData(async () => {
    const from = monthStart(), to = monthEnd();
    const totals = (start: string) => all<Row>(() => db().rpc('report_totals', { ws: ids, from_date: start, to_date: to }));
    const [accounts, month, year, budgets, spend, goals, recent] = await Promise.all([
      q<any[]>(db().from('account_balances').select('type,balance').in('workspace_id', ids)),
      totals(from),
      totals(today().slice(0, 4) + '-01-01'),
      q<any[]>(db().from('budgets').select('category_id,amount').in('workspace_id', ids)),
      q<any[]>(db().rpc('category_spend', { ws: ids, from_date: from, to_date: to })),
      q<any[]>(db().from('goals').select('*').in('workspace_id', ids).limit(50)),
      q<any[]>(db().from('transactions').select('id,type,amount,txn_date,description,category:categories(name)').in('workspace_id', ids).order('txn_date', { ascending: false }).order('created_at', { ascending: false }).limit(4)),
    ]);
    return {
      month, year,
      balance: sum(accounts.map(a => a.balance)),
      limit: sum(budgets.map(b => b.amount)),
      used: sum(spend.filter(s => budgets.some(b => b.category_id === s.category_id)).map(s => s.total)),
      // savings = money in savings accounts + amounts recorded on goals
      savings: sum([...accounts.filter(a => a.type === 'savings').map(a => a.balance), ...goals.map(g => g.saved)]),
      goals: goals.map(g => ({ id: g.id, name: g.name, saved: Number(g.saved), target: Number(g.target) })),
      recent: recent.map(t => ({ id: t.id, type: t.type, amount: Number(t.amount), txn_date: t.txn_date, category: t.category?.name, title: t.description || t.category?.name || t.type })),
    };
  }, [ids.join(), version]);

  if (error) return <ErrorNote message={error} retry={reload} />;
  if (!data) return <Loading />;
  const business = mode === 'business';
  const chart = range === 'month'
    ? series(data.month, 'day').map(s => ({ label: nice(s.label).split(',')[0], value: s.expense }))
    : series(data.year, 'month').map(s => ({ label: monthName(s.label), value: s.expense }));

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold sm:text-4xl">{greeting(undefined, name)}</h1>
          <p className="mt-1 text-slate-500">{current ? (business ? current.name + ' at a glance.' : 'Your finances, all in one place.') : 'Personal and business combined.'}</p>
        </div>
        <Mascot className="h-20 w-20 shrink-0" />
      </div>
      <DashboardView d={{ ...data, ...summarize(data.month), business: mode !== 'personal', chart }}
        range={<select aria-label="Period" className="!w-auto !py-1.5" value={range} onChange={e => setRange(e.target.value as 'month' | 'year')}><option value="month">This Month</option><option value="year">This Year</option></select>} />
    </>
  );
}
