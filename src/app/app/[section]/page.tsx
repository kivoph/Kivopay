'use client';
import Link from 'next/link';
import { notFound, useParams } from 'next/navigation';
import { useState } from 'react';
import { FileText, HandCoins, PieChart, Pencil, Plus, Receipt, Repeat, Tags, Target, Trash2, Users, Wallet } from 'lucide-react';
import { IconBubble } from '@/components/txn-icon';
import { entities, type Entity, type Field } from '@/lib/entities';
import { db } from '@/lib/supabase/client';
import { q, useData } from '@/lib/useData';
import { sum } from '@/lib/money';
import { monthEnd, monthStart, today } from '@/lib/dates';
import { useApp } from '@/components/workspace';
import { RecordForm } from '@/components/record-form';
import { Button } from '@/components/ui/button';
import { Bar, Card, Empty, ErrorNote, Loading } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';

export default function Section() {
  const { section } = useParams<{ section: string }>();
  if (!Object.hasOwn(entities, section)) notFound();
  return <Crud key={section} e={entities[section]} />;
}

const ICONS: Record<string, typeof Wallet> = { accounts: Wallet, categories: Tags, budgets: PieChart, goals: Target, debts: HandCoins, bills: Receipt, recurring: Repeat, contacts: Users, invoices: FileText };

async function load(e: Entity, ids: string[]) {
  let query = db().from(e.view ?? e.table).select(e.select ?? '*').in('workspace_id', ids).order(e.order);
  for (const [k, v] of Object.entries(e.filter ?? {})) query = query.eq(k, v);
  const rows = await q<any[]>(query.limit(500));
  if (e.table === 'budgets') {
    // aggregate in the database so large histories stay accurate
    const spent = await q<{ category_id: string; total: number }[]>(db().rpc('category_spend', { ws: ids, from_date: monthStart(), to_date: monthEnd() }));
    for (const r of rows) r.spent = sum(spent.filter(s => s.category_id === r.category_id).map(s => s.total));
  }
  return rows;
}

function Crud({ e }: { e: Entity }) {
  const app = useApp();
  const { current, ids, version, bump } = app;
  const [edit, setEdit] = useState<any>(null);
  const [pay, setPay] = useState<any>(null);
  const [problem, setProblem] = useState('');
  const { data, error, loading, reload } = useData(() => load(e, ids), [ids.join(), version]);

  if (e.scope === 'business' && current?.type !== 'business')
    return <Card><Empty>{e.title} belongs to a business workspace. Switch to Business above.</Empty></Card>;
  const writable = !!current && app.allows(current, e.premium);

  const remove = async (id: string) => {
    if (!confirm('Delete this record? This cannot be undone.')) return;
    setProblem('');
    try { await q(db().from(e.table).delete().eq('id', id)); bump(); } catch (x) { setProblem((x as Error).message); }
  };

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{e.title}</h1>
        {writable && <Button onClick={() => setEdit({})}><Plus size={16} />Add</Button>}
      </div>
      {!current && <p className="mb-3 text-sm text-slate-500">Combined view is read-only. Switch to Personal or Business to add or change records.</p>}
      {current && !writable && <Card className="mb-3 bg-brand-light text-sm">Your plan does not include changes here. <Link href="/app/billing" className="font-semibold text-brand underline">Upgrade</Link></Card>}
      {problem && <div className="mb-3"><ErrorNote message={problem} /></div>}
      <Card>
        {error ? <ErrorNote message={error} retry={reload} /> : loading && !data ? <Loading /> : !data?.length ? <Empty>Nothing here yet.</Empty> : (
          <ul className="divide-y divide-line">
            {data.map(r => (
              <li key={r.id} className="py-3">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <IconBubble icon={ICONS[e.table] ?? Wallet} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{e.title_of(r)}</p>
                    {e.sub && <p className="text-xs capitalize text-slate-500">{e.sub(r)}</p>}
                  </div>
                  {e.right && <p className="font-semibold text-brand">{e.right(r)}</p>}
                  {writable && canPay(e, r) && <Button size="sm" variant="outline" onClick={() => setPay(r)}>Record payment</Button>}
                  {current && <>
                    {writable && <Button size="icon" variant="ghost" aria-label="Edit" onClick={() => setEdit(r)}><Pencil size={15} /></Button>}
                    <Button size="icon" variant="danger" aria-label="Delete" onClick={() => remove(r.id)}><Trash2 size={15} /></Button>
                  </>}
                </div>
                {e.progress && <div className="mt-2"><Bar value={e.progress(r)} /></div>}
              </li>
            ))}
          </ul>
        )}
      </Card>
      {edit && current && (
        <Dialog title={(edit.id ? 'Edit ' : 'Add ') + e.title} onClose={() => setEdit(null)}>
          <RecordForm fields={e.fields} initial={edit} workspaceId={current.id} onSave={async row => {
            await q(edit.id
              ? db().from(e.table).update(row).eq('id', edit.id)
              : db().from(e.table).insert({ ...row, ...e.fixed, workspace_id: current.id }));
            setEdit(null); bump();
          }} />
        </Dialog>
      )}
      {pay && current && <PayDialog e={e} record={pay} workspaceId={current.id} close={() => setPay(null)} done={() => { setPay(null); bump(); }} />}
    </>
  );
}

const canPay = (e: Entity, r: any) =>
  e.action === 'pay-bill' ? !r.is_paid : e.action === 'pay-invoice' ? !r.is_void && Number(r.balance) > 0 : e.action === 'pay-debt' && Number(r.balance) > 0;

function PayDialog({ e, record, workspaceId, close, done }: { e: Entity; record: any; workspaceId: string; close: () => void; done: () => void }) {
  const fields: Field[] = [{ name: 'account_id', label: 'Account', type: 'select', required: true, from: { table: 'accounts' } }];
  if (e.action !== 'pay-bill') fields.push(
    { name: 'amount', label: 'Amount', type: 'money', required: true, min: 0.01, initial: Number(record.balance) },
    { name: 'txn_date', label: 'Date', type: 'date', required: true, initial: today() });
  return (
    <Dialog title="Record payment" onClose={close}>
      <RecordForm fields={fields} workspaceId={workspaceId} onSave={async row => {
        if (e.action === 'pay-bill') await q(db().rpc('pay_bill', { bill: record.id, account: row.account_id }));
        else {
          const invoice = e.action === 'pay-invoice';
          const incoming = invoice ? record.direction === 'receivable' : record.direction === 'owed_to_me';
          await q(db().from('transactions').insert({
            ...row, workspace_id: workspaceId, type: incoming ? 'income' : 'expense',
            ...(invoice ? { invoice_id: record.id, contact_id: record.contact_id, description: 'Invoice ' + record.number } : { debt_id: record.id, description: 'Payment: ' + record.name }),
          }));
        }
        done();
      }} />
    </Dialog>
  );
}
