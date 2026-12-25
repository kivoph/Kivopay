'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { ArrowLeftRight, BarChart3, Bell, Bot, ChevronDown, CreditCard, FileText, HandCoins, House, LogOut, Menu, PieChart, Receipt, Repeat, Settings, Shield, Sparkles, Tags, Target, Truck, User, Users, Wallet, X } from 'lucide-react';
import { db } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';
import { K, Promo, Toggle, type ToggleValue } from './brand';
import { useApp } from './workspace';

const main = [['/app', 'Dashboard', House], ['/app/transactions', 'Transactions', ArrowLeftRight], ['/app/budgets', 'Budgets', PieChart], ['/app/reports', 'Reports', BarChart3], ['/app/settings', 'Settings', Settings]] as const;
const shared = [['/app/accounts', 'Wallets & Banks', Wallet], ['/app/categories', 'Categories', Tags]] as const;
const money = [['/app/debts', 'Debts', HandCoins], ['/app/bills', 'Bills', Receipt], ['/app/recurring', 'Recurring', Repeat]] as const;
const personal = [['/app/goals', 'Savings Goals', Target], ...money] as const;
const business = [['/app/receivables', 'Invoices', FileText], ['/app/payables', 'Payables', Receipt], ['/app/customers', 'Customers', Users], ['/app/suppliers', 'Suppliers', Truck], ...money] as const;
const tail = [['/app/assistant', 'AI Assistant', Bot], ['/app/billing', 'Billing', CreditCard]] as const;

export function Shell({ children }: { children: React.ReactNode }) {
  const { profile, plan, mode, setMode, has, workspaces, businessId, setBusinessId } = useApp();
  const path = usePathname(), router = useRouter();
  const [open, setOpen] = useState(false);
  const businesses = workspaces.filter(w => w.type === 'business');
  const more = [...shared, ...(mode === 'business' ? business : mode === 'personal' ? personal : []), ...tail, ...(profile.is_admin ? [['/admin', 'Admin', Shield] as const] : [])];

  const pick = (m: ToggleValue) => {
    if (m === 'business' && !businesses.length) return router.push('/app/settings');
    setMode(m);
    // section pages differ per workspace, so go home if this one no longer applies
    if (!['/app', '/app/transactions', '/app/budgets', '/app/reports', '/app/billing', '/app/settings', '/app/assistant'].includes(path)) router.push('/app');
  };
  const signOut = async () => { await db().auth.signOut(); location.href = '/login'; };

  const link = ([href, label, Icon]: readonly [string, string, typeof House], small?: boolean) => (
    <Link key={href} href={href} onClick={() => setOpen(false)} className={cn('flex items-center gap-3 rounded-xl px-3 text-sm', small ? 'py-2' : 'py-3', path === href ? 'bg-brand font-semibold text-white shadow-soft' : 'text-navy/80 hover:bg-brand-light')}>
      <Icon size={small ? 17 : 20} strokeWidth={2.3} /> {label}
    </Link>
  );
  const nav = (
    <>
      <K className="mx-auto mb-6 h-12" />
      <nav className="space-y-1">{main.map(l => link(l))}</nav>
      <p className="mb-1 mt-5 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">More</p>
      <nav className="space-y-0.5">{more.map(l => link(l, true))}</nav>
      <div className="mt-5"><Promo /></div>
    </>
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#e8f1ff] via-[#f7faff] to-[#f7faff] lg:pl-56">
      <aside className="fixed inset-y-0 left-0 hidden w-56 overflow-y-auto border-r border-line bg-white p-4 lg:block">{nav}</aside>
      {open && (
        <div className="fixed inset-0 z-40 bg-navy/40 lg:hidden" onClick={() => setOpen(false)}>
          <aside className="ml-auto h-full w-72 overflow-y-auto bg-white p-4" onClick={e => e.stopPropagation()}>
            <button className="float-right" aria-label="Close menu" onClick={() => setOpen(false)}><X /></button>{nav}
            <button onClick={signOut} className="mt-3 flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm"><LogOut size={17} /> Sign out</button>
          </aside>
        </div>
      )}
      <header className="mx-auto flex max-w-6xl items-center gap-2 px-4 pt-4 sm:px-6">
        <Link href="/app" className="lg:hidden"><K className="h-10" /></Link>
        <div className="ml-auto flex items-center gap-2">
          {plan.code !== 'complete' && (
            <Link href="/app/billing" className="flex items-center gap-1.5 rounded-full bg-gradient-to-r from-brand to-[#6a3df5] px-4 py-2 text-sm font-bold text-white shadow-lg shadow-brand/30 hover:brightness-110"><Sparkles size={16} /> Upgrade</Link>
          )}
          <Link href="/app/notifications" aria-label="Notifications" className="rounded-full p-2 hover:bg-brand-light"><Bell size={22} strokeWidth={2.3} /></Link>
        </div>
        <details className="relative hidden lg:block">
          <summary className="flex cursor-pointer list-none items-center gap-2"><span className="grid h-9 w-9 place-items-center rounded-full bg-brand text-white"><User size={18} /></span><ChevronDown size={16} /></summary>
          <div className="absolute right-0 z-30 mt-2 w-56 rounded-xl border border-line bg-white p-2 text-sm shadow-xl">
            <p className="truncate px-3 py-1 text-slate-500">{profile.full_name || profile.email}</p>
            <Link href="/app/settings" className="block rounded-lg px-3 py-2 hover:bg-brand-light">Settings</Link>
            <Link href="/app/billing" className="block rounded-lg px-3 py-2 hover:bg-brand-light">Billing</Link>
            <button onClick={signOut} className="block w-full rounded-lg px-3 py-2 text-left hover:bg-brand-light">Sign out</button>
          </div>
        </details>
        <button className="p-2 lg:hidden" aria-label="Open menu" onClick={() => setOpen(true)}><Menu size={24} /></button>
      </header>
      <main className="mx-auto max-w-6xl px-4 pb-28 pt-3 sm:px-6 lg:pb-10">
        <div className="mb-3 flex flex-col items-stretch gap-2 sm:items-end lg:float-right lg:ml-4">
          <Toggle value={mode} onPick={pick} combined={has('combined')} />
          {mode === 'business' && businesses.length > 1 && (
            <select aria-label="Business" className="sm:!w-auto" value={businessId} onChange={e => setBusinessId(e.target.value)}>
              {businesses.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          )}
        </div>
        {children}
      </main>
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
        {([main[0], main[1], main[2], main[4]] as const).map(([href, label, Icon]) => (
          <Link key={href} href={href} className={cn('flex flex-col items-center gap-1 py-2 text-[11px]', path === href ? 'font-semibold text-brand' : 'text-slate-500')}><Icon size={22} strokeWidth={2.3} />{href === '/app' ? 'Home' : label}</Link>
        ))}
      </nav>
    </div>
  );
}
