'use client';
import { useState } from 'react';
import { db } from '@/lib/supabase/client';
import { q, useData } from '@/lib/useData';
import { peso } from '@/lib/money';
import { today } from '@/lib/dates';
import { useApp } from '@/components/workspace';
import { Button } from '@/components/ui/button';
import { Card, ErrorNote, Loading } from '@/components/ui/card';

// Reads text from a receipt on the phone itself; the image is not uploaded.
async function readImage(file: File): Promise<string> {
  const w = window as any;
  if (!w.Tesseract) await new Promise((ok, fail) => {
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
    s.onload = ok; s.onerror = () => { s.remove(); fail(new Error('Could not load the scanner')); };
    document.head.appendChild(s);
  });
  return (await w.Tesseract.recognize(file, 'eng')).data.text;
}

function findAmount(text: string) {
  const money = (s: string) => (s.match(/\d{1,3}(,\d{3})*\.\d{2}|\d+\.\d{2}/g) ?? []).map(n => Number(n.replace(/,/g, '')));
  const labelled = text.split('\n').filter(l => /total|amount/i.test(l) && !/sub.?total/i.test(l)).flatMap(money);
  const all = labelled.length ? labelled : money(text);
  return all.length ? String(Math.max(...all)) : '';
}

function findDate(text: string) {
  const m = text.match(/(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.? (\d{1,2}),? (20\d\d)/i);
  if (!m) return '';
  const month = 'janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(m[1].toLowerCase()) / 3 + 1;
  return `${m[3]}-${String(month).padStart(2, '0')}-${m[2].padStart(2, '0')}`;
}

export default function Smart() {
  const { mode, businessId, workspaces } = useApp();
  const ids = workspaces.filter(w => mode === 'business' ? w.id === businessId : mode === 'personal' ? w.type === 'personal' : true)
    .sort((a, b) => (a.type === 'personal' ? -1 : b.type === 'personal' ? 1 : 0)).map(w => w.id);
  const [amount, setAmount] = useState(''), [date, setDate] = useState(today()), [note, setNote] = useState('');
  const [category, setCategory] = useState(''), [account, setAccount] = useState('');
  const [status, setStatus] = useState(''), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const now = today();
  const [y, m, d] = now.split('-').map(Number);
  const lastMonth = new Date(Date.UTC(y, m - 2, 1)).toISOString().slice(0, 7);

  const { data, error: loadError, reload } = useData(async () => ({
    accounts: await q<any[]>(db().from('account_balances').select('*').in('workspace_id', ids)),
    categories: await q<any[]>(db().from('categories').select('*').in('workspace_id', ids).eq('kind', 'expense').order('name')),
    debts: await q<any[]>(db().from('debt_status').select('*').in('workspace_id', ids)),
    spent: await q<any[]>(db().from('transactions').select('amount,txn_date,category_id').in('workspace_id', ids).eq('type', 'expense').is('debt_id', null).gte('txn_date', `${lastMonth}-01`)),
  }), [mode, businessId]);
  if (loadError) return <ErrorNote message={loadError} retry={reload} />;
  if (!data) return <Loading />;

  const accounts = data.accounts.filter(a => a.workspace_id === ids[0]);
  const categories = data.categories.filter(c => c.workspace_id === ids[0]);
  const accountId = accounts.some(a => a.id === account) ? account : accounts[0]?.id;

  const sum = (rows: any[], key = 'amount') => rows.reduce((t, r) => t + Number(r[key]), 0);
  const cash = sum(data.accounts, 'balance');
  const owedToMe = sum(data.debts.filter(x => x.direction === 'owed_to_me'), 'balance');
  const iOwe = sum(data.debts.filter(x => x.direction === 'i_owe'), 'balance');

  // Compare this month so far with the same days of last month.
  const thisRows = data.spent.filter(t => t.txn_date.startsWith(now.slice(0, 7)) && t.txn_date <= now);
  const lastRows = data.spent.filter(t => t.txn_date.startsWith(lastMonth) && Number(t.txn_date.slice(8)) <= d);
  const byName = (rows: any[]) => rows.reduce((o: Record<string, number>, t) => {
    const name = data.categories.find(c => c.id === t.category_id)?.name ?? 'Uncategorized';
    o[name] = (o[name] ?? 0) + Number(t.amount); return o;
  }, {});
  const cur = byName(thisRows), prev = byName(lastRows);
  const top = Object.entries(cur).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const diff = sum(thisRows) - sum(lastRows);

  async function scan(file?: File) {
    if (!file) return;
    setError(''); setStatus('Reading the image...');
    try {
      const text = await readImage(file);
      const found = findAmount(text), when = findDate(text);
      if (found) setAmount(found);
      if (when) setDate(when);
      setStatus(found ? 'Check the amount and date before saving.' : 'No amount found. Type it in.');
    } catch (x) { setStatus(''); setError((x as Error).message); }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault(); setError(''); setStatus('');
    if (!accountId) return setError('Add a wallet or bank first.');
    if (!(Number(amount) > 0)) return setError('Enter an amount.');
    setBusy(true);
    try {
      await q(db().from('transactions').insert({ workspace_id: ids[0], type: 'expense', account_id: accountId, category_id: category || null, amount: Number(amount), txn_date: date, description: note || null }));
      setAmount(''); setNote(''); setCategory(''); setStatus('Expense saved.'); reload();
    } catch (x) { setError((x as Error).message); }
    setBusy(false);
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Quick add</h1>
      <Card>
        <form className="space-y-3 text-sm" onSubmit={save}>
          <input aria-label="Amount" inputMode="decimal" placeholder="₱0.00" className="!text-3xl font-bold" value={amount} onChange={e => setAmount(e.target.value)} />
          <div className="flex flex-wrap gap-2">
            {categories.map(c => <button type="button" key={c.id} aria-pressed={category === c.id} onClick={() => setCategory(category === c.id ? '' : c.id)} className={'rounded-full border px-3 py-2 ' + (category === c.id ? 'border-brand bg-brand text-white' : 'border-line bg-white')}>{c.name}</button>)}
          </div>
          <select aria-label="Paid from" value={accountId ?? ''} onChange={e => setAccount(e.target.value)}>{accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select>
          <input aria-label="Date" type="date" value={date} onChange={e => setDate(e.target.value)} />
          <input aria-label="Note" placeholder="Note (optional)" maxLength={300} value={note} onChange={e => setNote(e.target.value)} />
          <label className="block font-semibold">Scan a receipt or GCash screenshot<input type="file" accept="image/*" onChange={e => scan(e.target.files?.[0])} /></label>
          {status && <p role="status" className="text-brand">{status}</p>}
          {error && <ErrorNote message={error} />}
          <Button className="w-full" disabled={busy}>{busy ? 'Saving...' : 'Save expense'}</Button>
        </form>
      </Card>
      <Card className="!border-0 bg-gradient-to-br from-navy to-brand text-white">
        <h2 className="font-semibold">Net worth</h2>
        <p className="text-3xl font-bold">{peso(cash + owedToMe - iOwe)}</p>
        <p className="text-sm">Wallets and banks {peso(cash)} · Owed to you {peso(owedToMe)} · You owe {peso(iOwe)}</p>
      </Card>
      <Card>
        <h2 className="mb-1 font-semibold">This month</h2>
        <p className="text-sm">You spent {peso(sum(thisRows))}{lastRows.length ? `, ${peso(Math.abs(diff))} ${diff > 0 ? 'more' : 'less'} than the same days last month.` : '.'}</p>
        {top.map(([name, value]) => (
          <div key={name} className="flex justify-between gap-3 border-b border-line py-2 text-sm">
            <span>{name}{prev[name] ? ` (${value >= prev[name] ? '+' : ''}${Math.round((value / prev[name] - 1) * 100)}%)` : ''}</span>
            <b>{peso(value)}</b>
          </div>
        ))}
      </Card>
    </div>
  );
}
