'use client';
import { useState } from 'react';
import { db } from '@/lib/supabase/client';
import { useData } from '@/lib/useData';
import { all } from '@/lib/paging';
import { peso, sum } from '@/lib/money';
import { monthEnd, today } from '@/lib/dates';
import { byCategory, series, summarize, type Row } from '@/lib/summary';
import { exportData } from '@/lib/export';
import { useApp } from '@/components/workspace';
import { IncomeExpenseChart } from '@/components/charts';
import { Button } from '@/components/ui/button';
import { Card, Empty, ErrorNote, Loading } from '@/components/ui/card';

export default function Reports() {
  const { ids, mode, has, version } = useApp();
  const [period, setPeriod] = useState<'month' | 'year'>('month');
  const [value, setValue] = useState(today().slice(0, 7));
  const [year, setYear] = useState(today().slice(0, 4));
  const from = period === 'month' ? `${value || today().slice(0, 7)}-01` : `${year}-01-01`;
  const to = period === 'month' ? monthEnd(from) : `${year}-12-31`;

  const { data, error, reload } = useData(async () => {
    const [rows, open, balances] = await Promise.all([
      all<Row>(() => db().rpc('report_totals', { ws: ids, from_date: from, to_date: to })),
      all(() => db().from('invoice_status').select('direction,balance,is_void').in('workspace_id', ids).order('id')),
      all(() => db().from('transactions').select('type,amount').in('workspace_id', ids).not('debt_id', 'is', null).gte('txn_date', from).lte('txn_date', to).order('id')),
    ]);
    const due = (d: string) => sum(open.filter(i => i.direction === d && !i.is_void).map(i => i.balance));
    const debtCash = sum(balances.map(t => (t.type === 'income' ? 1 : -1) * Number(t.amount)));
    return { rows, receivable: due('receivable'), payable: due('payable'), debtCash };
  }, [ids.join(), from, to, version]);

  const business = mode === 'business';
  const t = summarize(data?.rows ?? []);
  const title = business ? 'Profit and Loss' : 'Financial Report';
  const table = (): (string | number)[][] => [
    ...byCategory(data!.rows, 'income').map(c => ['Income', c.name, c.total]),
    ['Income', 'TOTAL INCOME', t.income],
    ...byCategory(data!.rows, 'expense').map(c => ['Expense', c.name, c.total]),
    ['Expense', 'TOTAL EXPENSES', t.expense],
    ['Result', 'NET PROFIT', t.net],
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="mr-auto text-2xl font-bold">{title}</h1>
        <select aria-label="Period type" className="!w-auto" value={period} onChange={e => setPeriod(e.target.value as 'month' | 'year')}><option value="month">Monthly</option><option value="year">Yearly</option></select>
        {period === 'month'
          ? <input aria-label="Month" type="month" className="!w-auto" value={value} onChange={e => setValue(e.target.value)} />
          : <select aria-label="Year" className="!w-auto" value={year} onChange={e => setYear(e.target.value)}>{Array.from({ length: 6 }, (_, i) => String(Number(today().slice(0, 4)) - i)).map(y => <option key={y}>{y}</option>)}</select>}
        {has('export') && data && (['csv', 'xlsx', 'pdf'] as const).map(k => <Button key={k} size="sm" variant="outline" onClick={() => exportData(k, `${title} ${period === 'month' ? value : year}`, ['Section', 'Category', 'Amount (PHP)'], table())}>{k === 'xlsx' ? 'Excel' : k.toUpperCase()}</Button>)}
      </div>
      {error ? <ErrorNote message={error} retry={reload} /> : !data ? <Loading /> : <>
        <div className="grid gap-3 sm:grid-cols-3">
          {[[business ? 'Revenue' : 'Income', t.income], ['Expenses', t.expense], ['Net profit', t.net]].map(([l, v]) => <Card key={l as string}><p className="text-sm text-slate-500">{l}</p><p className="text-2xl font-bold">{peso(v as number)}</p></Card>)}
        </div>
        {mode !== 'personal' && (
          <div className="grid gap-3 sm:grid-cols-3">
            <Card><p className="text-sm text-slate-500">Accounts receivable (today)</p><p className="text-xl font-bold">{peso(data.receivable)}</p></Card>
            <Card><p className="text-sm text-slate-500">Accounts payable (today)</p><p className="text-xl font-bold">{peso(data.payable)}</p></Card>
            <Card><p className="text-sm text-slate-500">Net cash flow (period)</p><p className="text-xl font-bold">{peso(sum([t.net, data.debtCash]))}</p></Card>
          </div>
        )}
        {!data.rows.length ? <Card><Empty>No data for this period.</Empty></Card> : <>
          <Card><h2 className="mb-2 font-semibold">{business ? 'Cash flow' : 'Income and expenses'}</h2><IncomeExpenseChart data={series(data.rows, period === 'month' ? 'day' : 'month').map(s => ({ ...s, label: s.label.slice(5) }))} /></Card>
          <div className="grid gap-4 md:grid-cols-2">
            {(['income', 'expense'] as const).map(type => (
              <Card key={type}>
                <h2 className="mb-2 font-semibold capitalize">{type} by category</h2>
                {byCategory(data.rows, type).map(c => <div key={c.name} className="flex justify-between border-b border-line py-2 text-sm"><span>{c.name}</span><span className="font-semibold">{peso(c.total)}</span></div>)}
              </Card>
            ))}
          </div>
        </>}
      </>}
    </div>
  );
}
