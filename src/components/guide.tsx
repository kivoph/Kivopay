'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { db } from '@/lib/supabase/client';
import { Button } from './ui/button';
import { Mascot } from './mascot';
import { GuideDemo } from './guide-demo';
import { useApp, type Plan } from './workspace';

const TIMES = 3; // shown on this many sign-ins

type Step = [title: string, text: string];

/** Steps depend on what the plan unlocks. */
function stepsFor(plan: Plan): Step[] {
  const has = (f: string) => plan.features.includes(f);
  const limit = (n: number | null, word: string) => (n === null ? `unlimited ${word}` : `up to ${n} ${word}`);
  const list: [string, string][] = [
    ['Wallets & Banks', 'Add your cash, e-wallets, and bank accounts with their current balances.'],
    ['Transactions', 'Record income and expenses. Your dashboard updates from these.'],
    ['Categories', 'Organize your entries so your reports make sense.'],
    ['Budgets', `Set monthly spending limits. Your plan allows ${limit(plan.max_budgets, 'budgets')}.`],
    ['Savings Goals', `Choose a target and track your progress. Your plan allows ${limit(plan.max_goals, 'goals')}.`],
  ];
  if (has('personal_premium')) list.push(['Debts, Bills & Recurring', 'Track what you owe, due dates, and entries that repeat. You can also attach receipts.']);
  if (has('business')) list.push(
    ['Business profile', `Create one in “Settings”, then switch to Business. You can have up to ${plan.max_business}.`],
    ['Invoices & Payables', 'Track who owes your business and what your business owes.'],
    ['Customers & Suppliers', 'Keep your business contacts in one place.'],
  );
  if (has('business') && !has('personal_premium')) list.push(['Business debts & bills', 'Switch to Business to use Debts, Bills, and Recurring.']);
  list.push(['Reports', has('export') ? 'View monthly and yearly reports, and export them.' : 'View your monthly and yearly reports.']);
  if (has('combined')) list.push(['Combined view', 'Choose “Combined” to see personal and business money together.']);
  if (has('ai')) list.push(['AI Assistant', 'Ask questions about your finances.']);
  list.push(['Notifications', 'Tap the bell to see your reminders.']);
  if (plan.code === 'free') list.push(
    ['🔒 Personal Pro · ₱99/month', 'Unlimited budgets and goals, debts, bills, recurring, receipts, and exports.'],
    ['🔒 Business Pro · ₱199/month', 'Up to 3 business profiles, invoices, payables, contacts, and exports.'],
    ['🔒 Complete · ₱299/month', 'Personal and Business together, up to 10 businesses, Combined view, and AI Assistant.'],
  );
  else if (plan.code !== 'complete') list.push(['Want more?', 'Open “Billing” any time to see what other plans unlock.']);

  return [
    ['Hi, I’m KIVI!', `Welcome to KIVOPAY. You’re on the ${plan.name} plan. Here’s what you can do.`],
    ...list.map(([t, d], i): Step => [`${i + 1}. ${t}`, d]),
    ['You’re ready!', 'Start by adding your first wallet.'],
  ];
}

export function Guide() {
  const { profile, plan } = useApp();
  const STEPS = stepsFor(plan);
  const router = useRouter();
  const [step, setStep] = useState<number | null>(null);
  // counted per plan, so upgrading shows the new features
  const key = `kp.guide2.${profile.id}.${plan.code}`;

  useEffect(() => {
    let active = true;
    db().auth.getUser().then(({ data }: any) => {
      if (!active) return;
      try {
        const at = data.user?.last_sign_in_at ?? '';
        const seen = JSON.parse(localStorage.getItem(key) || '{"n":0}');
        if (seen.off || seen.n >= TIMES || seen.at === at) return;
        localStorage.setItem(key, JSON.stringify({ n: seen.n + 1, at }));
        setStep(0);
      } catch {}
    });
    return () => { active = false; };
  }, [key]);

  if (step === null) return null;
  const close = () => setStep(null);
  const never = () => { try { localStorage.setItem(key, JSON.stringify({ off: true })); } catch {} close(); };
  const last = step === STEPS.length - 1;
  const [title, text] = STEPS[step];

  return (
    <div role="dialog" aria-modal="true" aria-label="Getting started guide" className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 p-4 sm:items-center">
      <div className="max-h-[90vh] w-full max-w-sm overflow-y-auto rounded-3xl bg-white p-6 text-center shadow-2xl">
        <Mascot className="mx-auto h-24 w-24" />
        <h2 className="mt-2 text-xl font-bold">{title}</h2>
        <p className="mt-2 min-h-[4.5rem] text-sm text-slate-600">{text}</p>
        <GuideDemo title={title} />
        <div className="my-4 flex flex-wrap justify-center gap-1.5" aria-label={`Step ${step + 1} of ${STEPS.length}`}>
          {STEPS.map(([t], i) => <span key={t} className={'h-2 rounded-full transition-all ' + (i === step ? 'w-6 bg-brand' : 'w-2 bg-brand/25')} />)}
        </div>
        {title.includes('🔒') && (
          <Button className="mb-2 w-full rounded-full" onClick={() => { close(); router.push('/app/billing'); }}>Upgrade now</Button>
        )}
        <div className="flex gap-2">
          <Button variant="outline" className="flex-1 rounded-full" onClick={step ? () => setStep(step - 1) : close}>{step ? 'Back' : 'Skip'}</Button>
          <Button variant={title.includes('🔒') ? 'outline' : 'default'} className="flex-1 rounded-full" onClick={() => { if (!last) return setStep(step + 1); close(); router.push('/app/accounts'); }}>{last ? 'Add my wallet' : 'Next'}</Button>
        </div>
        <button type="button" onClick={never} className="mt-3 text-xs text-slate-500 underline">Don’t show again</button>
      </div>
    </div>
  );
}
