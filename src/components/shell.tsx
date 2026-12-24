'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { ArrowLeftRight, BarChart3, Bell, Bot, Briefcase, CreditCard, FileText, HandCoins, Home, Layers, LogOut, Menu, PieChart, Receipt, Repeat, Settings, Shield, Tags, Target, Truck, User, Users, Wallet, X } from 'lucide-react';
import { db } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';
import { useApp, type Mode } from './workspace';

const common = [['/app', 'Dashboard', Home], ['/app/transactions', 'Transactions', ArrowLeftRight], ['/app/accounts', 'Wallets & Banks', Wallet], ['/app/categories', 'Categories', Tags]] as const;
const personal = [['/app/budgets', 'Budgets', PieChart], ['/app/goals', 'Savings Goals', Target], ['/app/debts', 'Debts', HandCoins], ['/app/bills', 'Bills & Subscriptions', Receipt], ['/app/recurring', 'Recurring', Repeat]] as const;
const business = [['/app/receivables', 'Receivables & Invoices', FileText], ['/app/payables', 'Payables', Receipt], ['/app/customers', 'Customers', Users], ['/app/suppliers', 'Suppliers', Truck], ['/app/budgets', 'Budgets', PieChart], ['/app/debts', 'Debts', HandCoins], ['/app/bills', 'Bills', Receipt], ['/app/recurring', 'Recurring', Repeat]] as const;
const tail = [['/app/reports', 'Reports', BarChart3], ['/app/assistant', 'AI Assistant', Bot], ['/app/billing', 'Billing', CreditCard], ['/app/settings', 'Settings', Settings]] as const;

export function Shell({ children }: { children: React.ReactNode }) {
  const { profile, mode, setMode, has, workspaces, businessId, setBusinessId } = useApp();
  const path = usePathname(), router = useRouter();
  const [open, setOpen] = useState(false);
  const businesses = workspaces.filter(w => w.type === 'business');
  const links = [...common, ...(mode === 'business' ? business : mode === 'personal' ? personal : []), ...tail, ...(profile.is_admin ? [['/admin', 'Admin', Shield] as const] : [])];

  const pick = (m: Mode) => {
    if (m === 'business' && !businesses.length) return router.push('/app/settings');
    if (m === 'combined' && !has('combined')) return router.push('/app/billing');
    setMode(m);
    // section pages differ per workspace, so go home if this one no longer applies
    if (!['/app', '/app/transactions', '/app/reports', '/app/billing', '/app/settings', '/app/assistant'].includes(path)) router.push('/app');
  };
  const signOut = async () => { await db().auth.signOut(); location.href = '/login'; };

  const nav = (
    <nav className="space-y-1">
      {links.map(([href, label, Icon]) => (
        <Link key={href} href={href} onClick={() => setOpen(false)} className={cn('flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm', path === href ? 'bg-brand font-semibold text-white' : 'text-slate-600 hover:bg-brand-light')}>
          <Icon size={18} /> {label}
        </Link>
      ))}
      <button onClick={signOut} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-600 hover:bg-brand-light"><LogOut size={18} /> Sign out</button>
    </nav>
  );
  const logo = <div className="mb-5 flex items-center gap-2"><img src="/icon.png" alt="" className="h-9 w-9 rounded-xl" /><span className="text-lg font-bold">KIVO<span className="text-brand">PAY</span></span></div>;

  return (
    <div className="min-h-screen lg:pl-64">
      <aside className="fixed inset-y-0 hidden w-64 overflow-y-auto border-r border-line bg-white p-4 lg:block">{logo}{nav}</aside>
      {open && (
        <div className="fixed inset-0 z-40 bg-navy/40 lg:hidden" onClick={() => setOpen(false)}>
          <aside className="h-full w-72 overflow-y-auto bg-white p-4" onClick={e => e.stopPropagation()}>
            <button className="float-right" aria-label="Close menu" onClick={() => setOpen(false)}><X /></button>{logo}{nav}
          </aside>
        </div>
      )}
      <header className="flex flex-wrap items-center gap-2 px-4 pt-4 sm:px-6">
        <button className="lg:hidden" aria-label="Open menu" onClick={() => setOpen(true)}><Menu /></button>
        <div className="order-last flex w-full rounded-full border border-line bg-white p-1 sm:order-none sm:ml-auto sm:w-auto">
          {([['personal', 'Personal', User], ['business', 'Business', Briefcase], ['combined', 'Combined', Layers]] as const).map(([m, label, Icon]) => (
            <button key={m} onClick={() => pick(m)} aria-pressed={mode === m} className={cn('flex flex-1 items-center justify-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium', mode === m && 'bg-brand text-white')}>
              <Icon size={15} />{label}
            </button>
          ))}
        </div>
        {mode === 'business' && businesses.length > 1 && (
          <select aria-label="Business" className="!w-auto" value={businessId} onChange={e => setBusinessId(e.target.value)}>
            {businesses.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        )}
        <Link href="/app/notifications" aria-label="Notifications" className="ml-auto rounded-full p-2 hover:bg-brand-light sm:ml-0"><Bell size={20} /></Link>
      </header>
      <main className="mx-auto max-w-6xl px-4 pb-28 pt-4 sm:px-6 lg:pb-10">{children}</main>
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
        {([['/app', 'Home', Home], ['/app/transactions', 'Transactions', ArrowLeftRight], ['/app/reports', 'Reports', BarChart3], ['/app/settings', 'Settings', Settings]] as const).map(([href, label, Icon]) => (
          <Link key={href} href={href} className={cn('flex flex-col items-center gap-1 py-2 text-[11px]', path === href ? 'text-brand' : 'text-slate-500')}><Icon size={20} />{label}</Link>
        ))}
      </nav>
    </div>
  );
}
