 'use client';
import { useState } from 'react';
import { Download, Paperclip, Pencil, Plus, Trash2 } from 'lucide-react';
import type { Field } from '@/lib/entities';
import { accountId } from '@/lib/banks';
import { db } from '@/lib/supabase/client';
import { q, useData } from '@/lib/useData';
import { peso } from '@/lib/money';
import { nice, today } from '@/lib/dates';
import { exportData } from '@/lib/export';
import { TxnIcon } from '@/components/txn-icon';
import { useApp } from '@/components/workspace';
import { RecordForm } from '@/components/record-form';
import { Button } from '@/components/ui/button';
import { Card, Empty, ErrorNote, Loading } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';

const PAGE = 30;
const SELECT = '*, account:accounts!transactions_account_id_workspace_id_fkey(name), to:accounts!transactions_to_account_id_workspace_id_fkey(name), category:categories(name)';
const TYPES: Record<string, string> = { income: 'Income', expense: 'Expense', transfer: 'Transfer' };

export default function Transactions() {
  const { current, ids, version, bump, allows, has } = useApp();
  const [f, setF] = useState({ search: '', type: '', from: '', to: '' });
  const [page, setPage] = useState(0);
  const [edit, setEdit] = useState<any>(null);
  const [problem, setProblem] = useState('');
  const set = (k: string, v: string) => { setF({ ...f, [k]: v }); setPage(0); };

  const query = () => {
    let x = db().from('transactions').select(SELECT, { count: 'exact' }).in('workspace_id', ids)
      .order('txn_date', { ascending: false }).order('created_at', { ascending: false }).order('id');
    if (f.search) x = x.ilike('description', `%${f.search.replace(/[\\%_]/g, '\\$&')}%`);
    if (f.type) x = x.eq('type', f.type);
    if (f.from) x = x.gte('txn_date', f.from);
    if (f.to) x = x.lte('txn_date', f.to);
    return x;
  };
  const { data, error, loading, reload } = useData(async () => {
    const r = await query().range(page * PAGE, page * PAGE + PAGE - 1);
    if (r.error) throw new Error(r.error.message);
    return { rows: r.data as any[], count: r.count ?? 0 };
  }, [ids.join(), version, page, f.search, f.type, f.from, f.to]);

  const canReceipt = !!current && allows(current, true);
  const act = async (fn: () => Promise<unknown>) => { setProblem(''); try { await fn(); } catch (x) { setProblem((x as Error).message); } };

  const download = (kind: 'csv' | 'xlsx' | 'pdf') => act(async () => {
    const all: any[] = [];
    for (let from = 0; ; from += 1000) {            // the API returns at most 1000 rows per call
      const part = await q<any[]>(query().range(from, from + 999));
      all.push(...part);
      if (part.length < 1000) break;
    }
    await exportData(kind, 'transactions', ['Date', 'Type', 'Description', 'Category', 'Account', 'To account', 'Amount (PHP)'],
      all.map(t => [t.txn_date, TYPES[t.type], t.description, t.category?.name ?? '', t.account?.name ?? '', t.to?.name ?? '', Number(t.amount)]));
  });

  const openReceipt = (path: string) => {
    const tab = window.open('', '_blank');          // open now so pop-up blockers allow it
    act(async () => {
      const r = await db().storage.from('receipts').createSignedUrl(path, 60);
      if (r.error) { tab?.close(); throw new Error(r.error.message); }
      if (tab) tab.location.href = r.data.signedUrl;
    });
  };

  const remove = (t: any) => confirm('Delete this transaction?') && act(async () => {
    await q(db().from('transactions').delete().eq('id', t.id));
    if (t.receipt_path) await db().storage.from('receipts').remove([t.receipt_path]);
    bump();
  });

  const fields = (type: string): Field[] => {
    const account: Field = { name: 'account_id', label: type === 'transfer' ? 'From account' : 'Account', type: 'select', required: true, from: { table: 'accounts' } };
    return [
      { name: 'amount', label: 'Amount (PHP)', type: 'money', required: true, min: 0.01 }, account,
      type === 'transfer'
        ? { name: 'to_account_id', label: 'To account', type: 'select', required: true, from: { table: 'accounts' } }
        : { name: 'category_id', label: 'Category', type: 'select', from: { table: 'categories', match: { kind: type } } },
      { name: 'txn_date', label: 'Date', type: 'date', required: true, initial: today() },
      { name: 'description', label: 'Description', type: 'text' },
    ];
  };

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Transactions</h1>
        <div className="flex flex-wrap gap-2">
          {has('export') && (['csv', 'xlsx', 'pdf'] as const).map(k => <Button key={k} size="sm" variant="outline" onClick={() => download(k)}><Download size={14} />{k === 'xlsx' ? 'Excel' : k.toUpperCase()}</Button>)}
          {current && allows(current) && <Button size="sm" onClick={() => setEdit({ type: 'expense', description: '' })}><Plus size={15} />Add</Button>}
        </div>
      </div>
      <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <input aria-label="Search" placeholder="Search description" value={f.search} onChange={e => set('search', e.target.value)} />
        <select aria-label="Type" value={f.type} onChange={e => set('type', e.target.value)}><option value="">All types</option>{Object.entries(TYPES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        <input aria-label="From date" type="date" value={f.from} onChange={e => set('from', e.target.value)} />
        <input aria-label="To date" type="date" value={f.to} onChange={e => set('to', e.target.value)} />
      </div>
      {problem && <div className="mb-3"><ErrorNote message={problem} /></div>}
      <Card>
        {error ? <ErrorNote message={error} retry={reload} /> : loading && !data ? <Loading /> : !data?.rows.length ? <Empty>No transactions found.</Empty> : (
          <ul className="divide-y divide-line">
            {data.rows.map(t => (
              <li key={t.id} className="flex items-center gap-2 py-3">
                <TxnIcon type={t.type} category={t.category?.name} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{t.description || t.category?.name || TYPES[t.type]}</p>
                  <p className="truncate text-xs text-slate-500">{nice(t.txn_date)} · {t.account?.name}{t.to && ' → ' + t.to.name}{t.category && ' · ' + t.category.name}</p>
                </div>
                <p className={'font-semibold ' + (t.type === 'income' ? 'text-emerald-600' : t.type === 'expense' ? 'text-navy' : 'text-slate-500')}>{t.type === 'income' ? '+' : t.type === 'expense' ? '-' : ''}{peso(t.amount)}</p>
                {t.receipt_path && <Button size="icon" variant="ghost" aria-label="View receipt" onClick={() => openReceipt(t.receipt_path)}><Paperclip size={15} /></Button>}
                {current && <>
                  {allows(current) && <Button size="icon" variant="ghost" aria-label="Edit" onClick={() => setEdit(t)}><Pencil size={15} /></Button>}
                  <Button size="icon" variant="danger" aria-label="Delete" onClick={() => remove(t)}><Trash2 size={15} /></Button>
                </>}
              </li>
            ))}
          </ul>
        )}
        {!!data && data.count > PAGE && (
          <div className="mt-3 flex items-center justify-between text-sm">
            <Button size="sm" variant="outline" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</Button>
            <span>{page + 1} / {Math.ceil(data.count / PAGE)}</span>
            <Button size="sm" variant="outline" disabled={(page + 1) * PAGE >= data.count} onClick={() => setPage(page + 1)}>Next</Button>
          </div>
        )}
      </Card>

      {edit && current && (
        <Dialog title={edit.id ? 'Edit transaction' : 'Add transaction'} onClose={() => setEdit(null)}>
          {!edit.invoice_id && !edit.debt_id && (
            <div className="mb-3 grid grid-cols-3 gap-2">{Object.entries(TYPES).map(([v, l]) => <Button key={v} type="button" size="sm" variant={edit.type === v ? 'default' : 'outline'} onClick={() => setEdit({ ...edit, type: v, category_id: null, to_account_id: null })}>{l}</Button>)}</div>
          )}
          <RecordForm banks key={edit.type} fields={fields(edit.type)} initial={edit} workspaceId={current.id} onSave={async row => {
            if (edit.type === 'transfer' && row.account_id === row.to_account_id) throw new Error('Choose two different accounts');
            const file = (document.getElementById('receipt') as HTMLInputElement | null)?.files?.[0];
            let receipt_path: string | undefined;
            if (file) {
              if (file.size > 5 * 1024 * 1024) throw new Error('Receipt must be 5 MB or smaller');
              const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'application/pdf': 'pdf' }[file.type];
              if (!ext) throw new Error('Receipt must be JPG, PNG, WEBP or PDF');
              receipt_path = `${current.id}/${crypto.randomUUID()}.${ext}`;
              const up = await db().storage.from('receipts').upload(receipt_path, file);
              if (up.error) throw new Error(up.error.message);
            }
            const body: Record<string, unknown> = { ...row, type: edit.type, description: row.description ?? '', to_account_id: edit.type === 'transfer' ? row.to_account_id : null, category_id: edit.type === 'transfer' ? null : row.category_id, ...(receipt_path && { receipt_path }) };
            try {
              body.account_id = await accountId(body.account_id, current.id);
              body.to_account_id = await accountId(body.to_account_id, current.id);
              await q(edit.id ? db().from('transactions').update(body).eq('id', edit.id) : db().from('transactions').insert({ ...body, workspace_id: current.id }));
            } catch (x) {
              if (receipt_path) await db().storage.from('receipts').remove([receipt_path]);
              throw x;
            }
            if (receipt_path && edit.receipt_path) await db().storage.from('receipts').remove([edit.receipt_path]);
            setEdit(null); bump();
          }} />
          {canReceipt
            ? <label className="mt-3 block text-sm">Receipt (optional, choose before saving)<input id="receipt" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" /></label>
            : <p className="mt-3 text-xs text-slate-500">Receipt uploads are part of paid plans.</p>}
        </Dialog>
      )}
    </>
  );
}
