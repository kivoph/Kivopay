'use client';
import Link from 'next/link';
import { useState } from 'react';
import { ArrowDown, ArrowUp, PiggyBank, Scale, Target, Wallet } from 'lucide-react';
import { db } from '@/lib/supabase/client';
import { q, useData } from '@/lib/useData';
import { all } from '@/lib/paging';
import { pct, peso, sum } from '@/lib/money';
import { greeting, monthEnd, monthStart, nice, today } from '@/lib/dates';
import { series, summarize, type Row } from '@/lib/summary';
import { useApp } from '@/components/workspace';
import { SpendingChart } from '@/components/charts';
import { Bar, Card, Empty, ErrorNote, Loading } from '@/components/ui/card';

export default function Dashboard() {
  const { ids, mode, current, version } = useApp();
  const [range, setRange] = useState<'month' | 'year'>('month');
  const { data, error, reload } = useData(async () => {
    const from = monthStart(), to = monthEnd();
    const [accounts, month, year, budgets, spend, goals, recent] = await Promise.all([
      q<any[]>(db().from('account_balances').select('type,balance').in('workspace_id', ids)),
      all<Row>(() => db().rpc('report_totals', { ws: ids, from_date: from, to_date: to })),
      all<Row>(() => db().rpc('report_totals', { ws: ids, from_date: today().slice(0, 4) + '-01-01', to_date: to })),
      q<any[]>(db().from('budgets').select('category_id,amount').in('workspace_id', ids)),
      q<any[]>(db().rpc('category_spend', { ws: ids, from_date: from, to_date: to })),
      q<any[]>(db().from('goals').select('*').in('workspace_id', ids).limit(50)),
      q<any[]>(db().from('transactions').select('id,type,amount,txn_date,description,category:categories(name)').in('workspace_id', ids).order('txn_date', { ascending: false }).order('created_at', { ascending: false }).limit(5)),
    ]);
    const limit = sum(budgets.map(b => b.amount));
    const used = sum(spend.filter(s => budgets.some(b => b.category_id === s.category_id)).map(s => s.total));
    // savings = money in savings accounts + amounts recorded on goals
    const savings = sum([...accounts.filter(a => a.type === 'savings').map(a => a.balance), ...goals.map(g => g.saved)]);
    return { balance: sum(accounts.map(a => a.balance)), totals: summarize(month), month, year, limit, used, goals, recent, savings };
  }, [ids.join(), version]);

  if (error) return <ErrorNote message={error} retry={reload} />;
  if (!data) return <Loading />;
  const business = mode === 'business';
  const chart = range === 'month' ? series(data.month, 'day') : series(data.year, 'month');
  const stats = [
    ['Total Balance', data.balance, Wallet, 'text-brand bg-brand-light'],
    [business ? 'Revenue' : 'Income', data.totals.income, ArrowUp, 'text-emerald-600 bg-emerald-50'],
    ['Expenses', data.totals.expense, ArrowDown, 'text-red-500 bg-red-50'],
    ['Net Profit', data.totals.net, Scale, 'text-sky-600 bg-sky-50'],
    ['Savings', data.savings, PiggyBank, 'text-violet-600 bg-violet-50'],
  ] as const;
  const used = pct(data.used, data.limit);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-3xl font-bold">{greeting()}</h1>
        <p className="text-slate-500">{current ? (business ? current.name + ' at a glance.' : 'Your finances, all in one place.') : 'Personal and business combined.'} Totals are for this month.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {stats.map(([label, value, Icon, tone]) => (
          <Card key={label} className="flex items-center gap-3 !p-4">
            <span className={'grid h-11 w-11 shrink-0 place-items-center rounded-full ' + tone}><Icon size={20} /></span>
            <div className="min-w-0"><p className="text-xs text-slate-600">{label}</p><p className="truncate text-xl font-bold">{peso(value)}</p></div>
          </Card>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-semibold">Spending Overview</h2>
            <select aria-label="Period" className="!w-auto" value={range} onChange={e => setRange(e.target.value as 'month' | 'year')}><option value="month">This month</option><option value="year">This year</option></select>
          </div>
          {chart.length ? <SpendingChart data={chart} /> : <Empty>No spending recorded yet.</Empty>}
        </Card>
        <Card>
          <h2 className="mb-3 font-semibold">Budget Progress</h2>
          {!data.limit ? <Empty>No budgets yet. <Link href="/app/budgets" className="text-brand underline">Set one</Link></Empty> : (
            <div className="text-center">
              <div className="mx-auto grid h-36 w-36 place-items-center rounded-full" style={{ background: `conic-gradient(${used > 100 ? '#ef4444' : '#0866f5'} ${Math.min(used, 100)}%, #eaf3ff 0)` }}>
                <div className="grid h-28 w-28 place-items-center rounded-full bg-white"><div><p className="text-3xl font-bold">{used}%</p><p className="text-xs">Used</p></div></div>
              </div>
              <p className="mt-3 font-semibold">{peso(data.used)} <span className="font-normal text-slate-500">/ {peso(data.limit)}</span></p>
              <p className="text-sm text-brand">{used <= 100 ? "You're on track!" : 'Over budget'}</p>
            </div>
          )}
        </Card>
        <Card className="lg:col-span-2">
          <div className="mb-1 flex justify-between"><h2 className="font-semibold">Recent Transactions</h2><Link href="/app/transactions" className="text-sm text-brand">View all →</Link></div>
          {!data.recent.length ? <Empty>No transactions yet. <Link href="/app/transactions" className="text-brand underline">Add your first</Link></Empty> : (
            <ul className="divide-y divide-line">{data.recent.map(t => (
              <li key={t.id} className="flex items-center gap-3 py-2.5 text-sm">
                <span className="flex-1 truncate font-medium">{t.description || t.category?.name || t.type}</span>
                <span className="text-slate-500">{nice(t.txn_date)}</span>
                <span className="w-24 text-right font-semibold text-brand">{t.type === 'income' ? '+' : t.type === 'expense' ? '-' : ''}{peso(t.amount)}</span>
              </li>
            ))}</ul>
          )}
        </Card>
        <Card>
          <h2 className="mb-3 flex items-center gap-2 font-semibold"><Target size={18} className="text-brand" />Your Goals</h2>
          {!data.goals.length ? <Empty>No goals yet.</Empty> : data.goals.slice(0, 3).map(g => (
            <div key={g.id} className="mb-3 text-sm">
              <p>{g.name}</p><p className="mb-1 text-xs text-slate-500">{peso(g.saved)} / {peso(g.target)}</p>
              <Bar value={pct(Number(g.saved), Number(g.target))} />
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}
