'use client';
import { useState } from 'react';
import qr from '@/gcash-qr.png';
import { db } from '@/lib/supabase/client';
import { q, useData } from '@/lib/useData';
import { peso } from '@/lib/money';
import { nice, today } from '@/lib/dates';
import { useApp, type Plan } from '@/components/workspace';
import { Button } from '@/components/ui/button';
import { Card, Empty, ErrorNote, Loading } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';

const PAY = { gcash: process.env.NEXT_PUBLIC_PAY_GCASH || 'Scan the QR code below', maya: process.env.NEXT_PUBLIC_PAY_MAYA, bank: process.env.NEXT_PUBLIC_PAY_BANK };

export default function Billing() {
  const { profile, plan } = useApp();
  const [choose, setChoose] = useState<Plan | null>(null);
  const [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const { data, error: loadError, reload } = useData(async () => ({
    plans: await q<Plan[]>(db().from('plans').select('*').eq('is_active', true).order('sort')),
    sub: await q<any>(db().from('subscriptions').select('*').eq('user_id', profile.id).single()),
    payments: await q<any[]>(db().from('payments').select('*').eq('user_id', profile.id).order('created_at', { ascending: false })),
  }), []);
  if (loadError) return <ErrorNote message={loadError} retry={reload} />;
  if (!data) return <Loading />;
  const methods = Object.entries(PAY).filter(([, v]) => v);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError(''); setBusy(true);
    const f = new FormData(e.currentTarget), file = f.get('proof') as File;
    try {
      const reference_no = String(f.get('reference_no')).trim();
      if (reference_no.length < 4) throw new Error('Enter the payment reference number');
      let proof_path: string | null = null;
      if (file?.size) {
        if (file.size > 5 * 1024 * 1024) throw new Error('File must be 5 MB or smaller');
        proof_path = `${profile.id}/${crypto.randomUUID()}.${file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '')}`;
        const up = await db().storage.from('proofs').upload(proof_path, file);
        if (up.error) throw new Error(up.error.message);
      }
      await q(db().from('payments').insert({ user_id: profile.id, plan_code: choose!.code, method: f.get('method'), reference_no, proof_path }));
      setChoose(null); reload();
    } catch (x) { setError((x as Error).message); }
    setBusy(false);
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Billing</h1>
      <Card className="!border-0 bg-gradient-to-br from-navy to-brand text-white">
        <p className="text-lg font-bold">Current plan: {plan.name}</p>
        {plan.code !== 'free' && <p className="text-sm">Active until {nice(today(new Date(data.sub.current_period_end)))}</p>}
      </Card>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {data.plans.map(p => (
          <Card key={p.code} className={p.code === 'complete' ? '!border-brand ring-2 ring-brand' : ''}>
            <h2 className="font-semibold">{p.name}</h2><p className="my-2 text-3xl font-bold text-brand">{peso(p.price)}<span className="text-sm font-normal">/mo</span></p>
            {Number(p.price) > 0 && <Button className="w-full" variant={p.code === plan.code ? 'outline' : 'default'} onClick={() => { setError(''); setChoose(p); }}>{p.code === plan.code ? 'Renew' : 'Choose'}</Button>}
          </Card>
        ))}
      </div>
      <p className="text-sm text-slate-500">Plans are prepaid monthly and do not auto-charge. When one ends, you return to Free and keep your records.</p>
      <p className="flex flex-wrap gap-4 text-sm font-semibold text-brand"><a href="mailto:ersonceriaa9@gmail.com?subject=KivoPay%20payment%20help">Contact support</a><a href="/privacy">Privacy Policy</a><a href="/terms">Terms</a></p>
      <Card>
        <h2 className="mb-2 font-semibold">Billing history</h2>
        {!data.payments.length ? <Empty>No payments yet.</Empty> : data.payments.map(p => (
          <div key={p.id} className="flex flex-wrap justify-between gap-2 border-b border-line py-2 text-sm">
            <span>{nice(today(new Date(p.created_at)))} · {data.plans.find(x => x.code === p.plan_code)?.name ?? p.plan_code} · Ref {p.reference_no}</span>
            <span className="font-semibold">{peso(p.amount)} · <span className="capitalize text-brand">{p.status}</span></span>
          </div>
        ))}
      </Card>
      {choose && (
        <Dialog title={`${choose.name} · ${peso(choose.price)}`} onClose={() => setChoose(null)}>
          {!methods.length ? <ErrorNote message="Payment details are not set up yet. Please contact support." /> : (
            <form className="space-y-3 text-sm" onSubmit={submit}>
              {choose.code !== plan.code && plan.code !== 'free' && <p className="rounded-lg bg-amber-50 p-2">Once approved, this replaces {plan.name} right away. Unused days are not carried over.</p>}
              <p>Send the exact amount, then submit the reference number for review.</p>
              <ul>{methods.map(([k, v]) => <li key={k}><b className="capitalize">{k}:</b> {v}</li>)}</ul>
              <figure className="text-center">
                <img src={qr.src} alt="GCash QR code" width={544} height={630} className="mx-auto w-52 rounded-xl border border-line" />
                <a href={qr.src} download="gcash-qr.png" className="font-semibold text-brand">Save QR to your phone</a>
              </figure>
              <label className="block">Paid with<select name="method">{methods.map(([k]) => <option key={k} value={k}>{k.toUpperCase()}</option>)}</select></label>
              <label className="block">Reference number<input name="reference_no" maxLength={60} /></label>
              <label className="block">Screenshot (optional)<input name="proof" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" /></label>
              {error && <ErrorNote message={error} />}
              <Button className="w-full" disabled={busy}>{busy ? 'Sending...' : 'Submit for review'}</Button>
            </form>
          )}
        </Dialog>
      )}
    </div>
  );
}
