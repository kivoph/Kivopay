import Link from 'next/link';
import { ArrowLeftRight, BarChart3, Bell, Briefcase, FileText, House, PieChart, Settings, ShieldCheck, Target, Wallet } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { K, Promo, Toggle } from '@/components/brand';
import { DashboardView, type DashboardData } from '@/components/dashboard-view';
import { IconBubble } from '@/components/txn-icon';
import { Reveal } from '@/components/reveal';

const sample: DashboardData = {
  business: false, balance: 45800, income: 60000, expense: 14200, net: 45800, savings: 10000, limit: 22000, used: 14200,
  chart: [['Mon', 13000], ['Tue', 20000], ['Wed', 18000], ['Thu', 13500], ['Fri', 16000], ['Sat', 20500], ['Sun', 27000]].map(([label, value]) => ({ label: String(label), value: Number(value) })),
  recent: [
    { id: '1', type: 'expense', amount: 850, txn_date: '2026-12-24', title: 'Grocery', category: 'Grocery' },
    { id: '2', type: 'income', amount: 60000, txn_date: '2026-12-24', title: 'Salary', category: 'Salary' },
    { id: '3', type: 'expense', amount: 420, txn_date: '2026-12-23', title: 'Food', category: 'Food' },
  ],
  goals: [{ id: 'g', name: 'Save for Travel', saved: 10000, target: 50000 }],
};

const features = [
  [Wallet, 'Wallets & banks', 'See every balance in one place.'], [PieChart, 'Budgets', 'Set monthly limits and watch progress.'],
  [Target, 'Savings goals', 'Know how close you are.'], [Briefcase, 'Business profiles', 'Kept separate from personal money.'],
  [FileText, 'Invoices & payables', 'Track who owes you and what you owe.'], [BarChart3, 'Reports', 'Monthly and yearly, with exports on paid plans.'],
] as const;

const plans = [
  ['Free', 0, ['Personal income and expenses', 'Wallets and bank accounts', '3 budgets, 2 savings goals']],
  ['Personal Pro', 99, ['Unlimited budgets and goals', 'Debts, bills, recurring', 'Receipts and exports']],
  ['Business Pro', 199, ['Up to 3 business profiles', 'Invoices, payables, contacts', 'Profit and loss, receipts, exports']],
  ['Complete', 299, ['Personal and Business Pro', 'Up to 10 businesses', 'Combined view and AI assistant']],
] as const;

const menu = [[House, 'Dashboard'], [ArrowLeftRight, 'Transactions'], [PieChart, 'Budgets'], [BarChart3, 'Reports'], [Settings, 'Settings']] as const;

export default async function Landing({ searchParams }: { searchParams: Promise<{ setup?: string }> }) {
  const { setup } = await searchParams;
  return (
    <div className="relative overflow-hidden bg-gradient-to-b from-white to-[#f2f7ff]">
      <Reveal />
      <span aria-hidden className="blob absolute -right-40 -top-48 h-[34rem] w-[34rem] rounded-full bg-brand-light" />
      <span aria-hidden className="blob blob-2 absolute -left-32 top-64 h-80 w-80 rounded-full bg-brand/10 blur-2xl" />
      <div className="relative mx-auto max-w-6xl px-4 py-5 sm:px-6">
        {setup && <Card className="mb-4 border-amber-300 !bg-amber-50 text-sm">Sign-in is not available yet: the database still needs to be connected.</Card>}
        <header className="flex items-center gap-4">
          <K className="h-11" />
          <nav className="ml-auto hidden gap-6 text-sm font-medium sm:flex"><a href="#features">Features</a><a href="#pricing">Pricing</a></nav>
          <Button asChild variant="outline" className="ml-auto rounded-full sm:ml-2"><Link href="/login">Sign in</Link></Button>
        </header>

        <section className="hero mb-8 mt-5 rounded-[2rem] bg-gradient-to-br from-navy via-[#0a3fa8] to-brand px-5 py-14 text-center text-white shadow-[0_30px_60px_-30px_rgba(8,102,245,.7)] sm:py-20">
          <h1 className="mx-auto max-w-3xl text-4xl font-extrabold leading-tight tracking-tight sm:text-6xl">Your Money. Your Business. <span className="text-sky-300">One Platform.</span></h1>
          <p className="mx-auto mt-4 max-w-xl text-lg text-blue-100">Track personal and business finances side by side, with records that stay separate.</p>
          <div className="mt-7 flex justify-center gap-3">
            <Button asChild className="rounded-full !bg-white px-7 font-bold !text-brand hover:!bg-blue-50"><Link href="/login?mode=signup">Start free</Link></Button>
            <Button asChild variant="outline" className="rounded-full !border-white/50 !bg-transparent px-7 !text-white hover:!bg-white/10"><a href="#pricing">See plans</a></Button>
          </div>
        </section>

        {/* preview with sample figures; not interactive */}
        <section aria-label="App preview with sample data" className="preview select-none">
          <div className="hidden overflow-hidden rounded-3xl border border-line bg-white shadow-[0_30px_80px_-30px_rgba(8,102,245,.35)] lg:flex" inert>
            <aside className="w-48 shrink-0 border-r border-line p-4">
              <K className="mx-auto mb-6" />
              {menu.map(([Icon, label], i) => <p key={label} className={'mb-1 flex items-center gap-3 rounded-xl px-3 py-3 text-sm ' + (i === 0 ? 'bg-brand font-semibold text-white' : '')}><Icon size={19} />{label}</p>)}
              <div className="mt-10"><Promo /></div>
            </aside>
            <div className="min-w-0 flex-1 bg-[#fbfdff] p-5">
              <div className="mb-4 flex items-end justify-between">
                <div><p className="text-3xl font-bold">Good morning!</p><p className="text-slate-500">Your finances, all in one place.</p></div>
                <Toggle value="personal" />
              </div>
              <DashboardView d={sample} />
            </div>
          </div>
          <div className="mx-auto max-w-[22rem] rounded-[2.6rem] border-[9px] border-[#14161c] bg-[#f7faff] p-3 shadow-2xl lg:hidden" inert>
            <div className="mx-auto mb-3 h-6 w-28 rounded-full bg-[#14161c]" />
            <div className="mb-3 flex items-center justify-between"><K className="h-8" /><Bell size={20} /></div>
            <Toggle value="personal" className="mb-3" />
            <DashboardView d={{ ...sample, recent: sample.recent.slice(0, 2) }} mobile />
          </div>
          <p className="mt-3 text-center text-xs text-slate-500">Preview with sample figures.</p>
        </section>

        <section id="features" data-reveal className="grid gap-4 py-14 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(([Icon, title, text]) => (
            <Card key={title} className="lift flex gap-3"><IconBubble icon={Icon} className="h-12 w-12" size={22} /><div><h2 className="font-bold">{title}</h2><p className="text-sm text-slate-600">{text}</p></div></Card>
          ))}
        </section>

        <section id="pricing" data-reveal>
          <h2 className="mb-5 text-center text-3xl font-bold">Simple monthly plans</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {plans.map(([name, price, list]) => (
              <Card key={name} className={'lift flex flex-col ' + (name === 'Complete' ? '!border-brand ring-1 ring-brand' : '')}>
                <h3 className="font-bold">{name}</h3>
                <p className="my-2 text-3xl font-bold text-brand">₱{price}<span className="text-sm font-normal text-slate-500">/month</span></p>
                <ul className="mb-4 flex-1 space-y-1.5 text-sm text-slate-600">{list.map(f => <li key={f}>✓ {f}</li>)}</ul>
                <Button asChild variant={name === 'Complete' ? 'default' : 'outline'} className="rounded-full"><Link href="/login?mode=signup">Get started</Link></Button>
              </Card>
            ))}
          </div>
        </section>
        <footer className="mt-14 flex flex-col items-center gap-2 border-t border-line py-6 text-sm text-slate-500"><K className="h-7" /><p className="flex items-center gap-1"><ShieldCheck size={15} /> Your records are visible only to your account.</p></footer>
      </div>
    </div>
  );
}
