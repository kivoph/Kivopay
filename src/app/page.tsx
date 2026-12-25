import Link from 'next/link';
import { Plus_Jakarta_Sans } from 'next/font/google';
import { ArrowLeftRight, BarChart3, Bell, Briefcase, Check, FileText, House, PieChart, Settings, ShieldCheck, Target, User, Wallet } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { K, Promo, Toggle } from '@/components/brand';
import { DashboardView, type DashboardData } from '@/components/dashboard-view';
import { Reveal } from '@/components/reveal';

const font = Plus_Jakarta_Sans({ subsets: ['latin'] });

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

const sides = [
  { title: 'For your personal money', Icon: User, items: [
    [Wallet, 'Wallets & banks', 'See every balance in one place.'],
    [PieChart, 'Budgets', 'Set monthly limits and watch progress.'],
    [Target, 'Savings goals', 'Know how close you are.'],
  ] },
  { title: 'For your business', Icon: Briefcase, items: [
    [Briefcase, 'Business profiles', 'Kept separate from personal money.'],
    [FileText, 'Invoices & payables', 'Track who owes you and what you owe.'],
    [BarChart3, 'Reports', 'Monthly and yearly, with exports on paid plans.'],
  ] },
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
    <div className={font.className + ' overflow-hidden bg-white'}>
      <Reveal />
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {setup && <Card className="mt-4 border-amber-300 !bg-amber-50 text-sm">Sign-in is not available yet: the database still needs to be connected.</Card>}
        <header className="flex items-center gap-4 py-4">
          <K className="h-10" />
          <nav className="ml-auto hidden gap-8 text-sm font-semibold sm:flex"><a href="#features">Features</a><a href="#pricing">Pricing</a></nav>
          <Button asChild variant="outline" className="ml-auto rounded-full sm:ml-4"><Link href="/login">Sign in</Link></Button>
        </header>

        <section className="rounded-[2rem] bg-[#07153a] bg-[radial-gradient(ellipse_at_top_right,#0866f5,transparent_65%)] px-6 pb-40 pt-12 text-white sm:px-12 lg:pt-16">
          <div className="grid items-center gap-10 lg:grid-cols-[1.4fr_1fr]">
            <div className="hero">
              <h1 className="text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-6xl">Your Money.<br />Your Business.<br />One Platform.</h1>
              <p className="mt-5 max-w-md text-lg text-blue-100">Track personal and business finances side by side, with records that stay separate.</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button asChild className="rounded-full !bg-white px-8 !text-[#07153a]"><Link href="/login?mode=signup">Start free</Link></Button>
                <Button asChild variant="outline" className="rounded-full !border-white/40 !bg-transparent px-8 !text-white"><a href="#pricing">See plans</a></Button>
              </div>
            </div>
            <div aria-label="Sample balances" className="space-y-3">
              {([[User, 'Personal', '₱45,800', 'lg:mr-10'], [Briefcase, 'Business', '₱128,350', 'lg:ml-10']] as const).map(([Icon, label, amount, shift]) => (
                <div key={label} className={'rounded-2xl border border-white/20 bg-white/10 p-5 backdrop-blur ' + shift}>
                  <p className="flex items-center gap-2 text-sm text-blue-100"><Icon size={16} />{label} balance</p>
                  <p className="mt-1 text-3xl font-bold tabular-nums">{amount}</p>
                </div>
              ))}
              <p className="text-center text-xs text-blue-200">Sample figures</p>
            </div>
          </div>
        </section>

        <section aria-label="App preview with sample data" className="relative -mt-28 select-none text-navy">
          <div className="mx-auto hidden max-w-5xl overflow-hidden rounded-3xl border border-line bg-white shadow-[0_40px_90px_-35px_rgba(7,21,58,.55)] lg:flex" inert>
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
            <div className="mb-3 flex items-center justify-between"><K className="h-8" /><Bell size={20} /></div>
            <Toggle value="personal" className="mb-3" />
            <DashboardView d={{ ...sample, recent: sample.recent.slice(0, 2) }} mobile />
          </div>
          <p className="mt-3 text-center text-xs text-slate-500">Preview with sample figures.</p>
        </section>

        <section id="features" data-reveal className="py-20">
          <h2 className="max-w-lg text-3xl font-extrabold tracking-tight sm:text-4xl">Two sides of your money, never mixed up</h2>
          <div className="mt-10 grid gap-6 lg:grid-cols-2">
            {sides.map(({ title, Icon, items }, i) => (
              <div key={title} className={'rounded-3xl p-7 ' + (i === 0 ? 'bg-[#eef5ff]' : 'bg-[#07153a] text-white')}>
                <h3 className="flex items-center gap-3 text-xl font-bold"><Icon size={22} />{title}</h3>
                {items.map(([ItemIcon, name, text]) => (
                  <div key={name} className="mt-6 flex gap-4">
                    <ItemIcon size={22} className="mt-0.5 shrink-0" />
                    <div><h4 className="font-bold">{name}</h4><p className="text-sm opacity-75">{text}</p></div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </section>

        <section id="pricing" data-reveal>
          <h2 className="mb-8 text-center text-3xl font-extrabold tracking-tight sm:text-4xl">Simple monthly plans</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {plans.map(([name, price, list]) => {
              const top = name === 'Complete';
              return (
                <div key={name} className={'lift flex flex-col rounded-3xl border p-6 ' + (top ? 'border-brand bg-brand text-white' : 'border-line bg-white')}>
                  <h3 className="font-bold">{name}</h3>
                  <p className="my-4 text-4xl font-extrabold">₱{price}<span className="text-sm font-normal opacity-70">/month</span></p>
                  <ul className="mb-6 flex-1 space-y-2.5 text-sm">{list.map(f => <li key={f} className="flex gap-2"><Check size={16} className="mt-0.5 shrink-0" />{f}</li>)}</ul>
                  <Button asChild variant="outline" className={'rounded-full ' + (top ? '!border-white !bg-white !text-brand' : '')}><Link href="/login?mode=signup">Get started</Link></Button>
                </div>
              );
            })}
          </div>
        </section>

        <section data-reveal className="mt-20 rounded-3xl bg-[#eef5ff] px-6 py-14 text-center">
          <h2 className="text-3xl font-extrabold tracking-tight">Start with the Free plan</h2>
          <p className="mt-2 text-slate-600">Add your first wallet and record your first expense.</p>
          <Button asChild className="mt-6 rounded-full px-8"><Link href="/login?mode=signup">Start free</Link></Button>
        </section>

        <footer className="mt-14 flex flex-col items-center gap-2 border-t border-line py-6 text-sm text-slate-500"><K className="h-7" /><p className="flex items-center gap-1"><ShieldCheck size={15} /> Your records are visible only to your account.</p></footer>
      </div>
    </div>
  );
}
