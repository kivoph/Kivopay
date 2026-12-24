/** Presentation only: the live dashboard and the front-page preview share this. */
import Link from 'next/link';
import { ArrowDown, ArrowUpRight, BarChart3, ChevronRight, Clock, PiggyBank, Plane, Scale, Star, Target, Wallet } from 'lucide-react';
import { pct, peso } from '@/lib/money';
import { nice } from '@/lib/dates';
import { cn } from '@/lib/utils';
import { Bar, Card } from './ui/card';
import { IconBubble, TxnIcon } from './txn-icon';

export type DashboardData = {
  business: boolean; balance: number; income: number; expense: number; net: number; savings: number;
  chart: { label: string; value: number }[]; limit: number; used: number;
  recent: { id: string; type: string; amount: number; txn_date: string; title: string; category?: string }[];
  goals: { id: string; name: string; saved: number; target: number }[];
};

const Title = ({ icon: Icon, children, action }: { icon: typeof Wallet; children: React.ReactNode; action?: React.ReactNode }) => (
  <div className="mb-3 flex items-center justify-between gap-2">
    <h2 className="flex items-center gap-2 font-bold"><Icon size={20} className="text-brand" strokeWidth={2.6} />{children}</h2>{action}
  </div>
);

const short = (n: number) => (n >= 1e6 ? +(n / 1e6).toFixed(1) + 'M' : n >= 1000 ? +(n / 1000).toFixed(1) + 'k' : String(n));

export function AreaChart({ data }: { data: DashboardData['chart'] }) {
  if (!data.length) return <p className="py-14 text-center text-sm text-slate-500">No spending recorded yet.</p>;
  const peak = Math.max(...data.map(d => d.value), 1);
  const step = Math.pow(10, Math.floor(Math.log10(peak)));
  const max = Math.ceil(peak / step) * step;
  const x = (i: number) => (data.length === 1 ? 50 : 2 + (i / (data.length - 1)) * 96);
  const y = (v: number) => 100 - (v / max) * 94;
  const line = data.map((d, i) => `${x(i)},${y(d.value)}`).join(' ');
  const every = Math.ceil(data.length / 7);
  return (
    <div className="flex gap-2 text-[11px] text-slate-500">
      <div className="flex h-44 flex-col justify-between text-right"><span>{short(max)}</span><span>{short(max / 2)}</span><span>0</span></div>
      <div className="min-w-0 flex-1">
        <div className="relative h-44">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" role="img" aria-label="Expenses over time">
            {[y(max), y(max / 2), 100].map(g => <line key={g} x1="0" x2="100" y1={g} y2={g} stroke="#e3ecfb" vectorEffect="non-scaling-stroke" />)}
            {data.map((d, i) => <line key={d.label} x1={x(i)} x2={x(i)} y1="0" y2="100" stroke="#e3ecfb" vectorEffect="non-scaling-stroke" />)}
            <polygon points={`${x(0)},100 ${line} ${x(data.length - 1)},100`} fill="#0866f5" opacity="0.09" />
            <polyline points={line} fill="none" stroke="#0866f5" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          </svg>
          {data.map((d, i) => <span key={d.label} title={`${d.label}: ${peso(d.value)}`} className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand ring-2 ring-white" style={{ left: x(i) + '%', top: y(d.value) + '%' }} />)}
        </div>
        <div className="relative mt-2 h-4">
          {data.map((d, i) => i % every === 0 && <span key={d.label} className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: Math.min(94, Math.max(6, x(i))) + '%' }}>{d.label}</span>)}
        </div>
      </div>
    </div>
  );
}

function Ring({ value }: { value: number }) {
  const r = 52, c = 2 * Math.PI * r;
  return (
    <div className="relative h-32 w-32 shrink-0">
      <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90">
        <circle cx="64" cy="64" r={r} fill="none" stroke="#dbe9ff" strokeWidth="13" />
        <circle cx="64" cy="64" r={r} fill="none" stroke={value > 100 ? '#ef4444' : '#0866f5'} strokeWidth="13" strokeLinecap="round" strokeDasharray={`${(Math.min(value, 100) / 100) * c} ${c}`} />
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center"><p className="text-3xl font-bold">{value}%</p><p className="text-xs">Used</p></div>
    </div>
  );
}

export function DashboardView({ d, mobile, range }: { d: DashboardData; mobile?: boolean; range?: React.ReactNode }) {
  const stats = [
    ['Available Balance', d.balance, Wallet, '/app/accounts'],
    [d.business ? 'Monthly Revenue' : 'Monthly Income', d.income, ArrowUpRight, '/app/transactions'],
    ['Expenses', d.expense, ArrowDown, '/app/transactions'],
    d.business ? ['Net Profit', d.net, Scale, '/app/reports'] as const : ['Savings', d.savings, PiggyBank, '/app/goals'] as const,
  ] as const;
  const used = pct(d.used, d.limit);
  return (
    <div className="space-y-3 sm:space-y-4">
      <div className={cn('grid gap-2.5', !mobile && 'sm:grid-cols-2 sm:gap-4 xl:grid-cols-4')}>
        {stats.map(([label, value, Icon, href], i) => (
          <Link key={label} href={href}>
            <Card className="flex items-center gap-3 !p-3.5 transition hover:border-brand/40">
              <IconBubble icon={Icon} size={22} className="h-12 w-12" />
              <div className="min-w-0 flex-1"><p className="truncate text-xs">{label}</p><p className={cn('truncate text-xl font-bold', i === 0 && !mobile && 'sm:text-brand')}>{peso(value)}</p></div>
              <ChevronRight size={18} className={cn('text-brand', !mobile && 'sm:hidden')} />
            </Card>
          </Link>
        ))}
      </div>
      <div className={cn('grid gap-3 sm:gap-4', !mobile && 'lg:grid-cols-5')}>
        <Card className={cn(!mobile && 'lg:col-span-3')}>
          <Title icon={BarChart3} action={range ?? <span className="text-xs font-medium">This Month</span>}>Spending Overview</Title>
          <AreaChart data={d.chart} />
        </Card>
        {!mobile && (
          <Card className="lg:col-span-2">
            <Title icon={Target}>Budget Progress</Title>
            {!d.limit ? <p className="py-10 text-center text-sm text-slate-500">No budgets yet. <Link href="/app/budgets" className="text-brand underline">Set one</Link></p> : (
              <div className="flex flex-wrap items-center justify-center gap-5 py-3">
                <Ring value={used} />
                <div className="min-w-[9rem] flex-1">
                  <p className="font-bold">{peso(d.used)} <span className="text-sm font-normal text-slate-600">/ {peso(d.limit)}</span></p>
                  <div className="my-3"><Bar value={used} /></div>
                  <p className={cn('text-sm', used > 100 ? 'text-red-600' : 'text-brand')}>{used > 100 ? 'Over budget' : "You're on track!"}</p>
                </div>
              </div>
            )}
          </Card>
        )}
        <Card className={cn(!mobile && 'lg:col-span-3')}>
          <Title icon={Clock} action={<Link href="/app/transactions" className="text-sm text-brand">View All →</Link>}>Recent Transactions</Title>
          {!d.recent.length ? <p className="py-8 text-center text-sm text-slate-500">No transactions yet. <Link href="/app/transactions" className="text-brand underline">Add your first</Link></p> : (
            <ul className="divide-y divide-line">{d.recent.map(t => (
              <li key={t.id} className="flex items-center gap-3 py-2 text-sm">
                <TxnIcon type={t.type} category={t.category} />
                <div className={cn('flex min-w-0 flex-1 flex-col', !mobile && 'sm:flex-row sm:items-center')}>
                  <span className="truncate font-medium sm:flex-1">{t.title}</span>
                  <span className={cn('text-xs text-slate-500', !mobile && 'sm:flex-1 sm:text-sm')}>{nice(t.txn_date)}</span>
                </div>
                <span className="font-bold text-brand">{t.type === 'income' ? '+' : t.type === 'expense' ? '-' : ''}{peso(t.amount)}</span>
              </li>
            ))}</ul>
          )}
        </Card>
        {!mobile && (
          <Card className="lg:col-span-2">
            <Title icon={Star}>Your Goals</Title>
            {!d.goals.length ? <p className="py-8 text-center text-sm text-slate-500">No goals yet. <Link href="/app/goals" className="text-brand underline">Add one</Link></p> : d.goals.slice(0, 3).map(g => (
              <div key={g.id} className="mb-3 flex items-center gap-3 text-sm">
                <IconBubble icon={/travel|trip|vacation/i.test(g.name) ? Plane : PiggyBank} size={24} className="h-14 w-14" />
                <div className="min-w-0 flex-1">
                  <p className="truncate">{g.name}</p><p className="mb-1.5 text-xs text-slate-600">{peso(g.saved)} / {peso(g.target)}</p>
                  <div className="flex items-center gap-2"><div className="flex-1"><Bar value={pct(g.saved, g.target)} /></div><span>{pct(g.saved, g.target)}%</span></div>
                </div>
              </div>
            ))}
          </Card>
        )}
      </div>
    </div>
  );
}
