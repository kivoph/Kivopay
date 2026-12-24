import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

const plans = [
  ['Free', 0, ['Personal income and expenses', 'Wallets and bank accounts', '3 budgets, 2 savings goals']],
  ['Personal Pro', 99, ['Unlimited budgets and goals', 'Debts, bills, recurring', 'Receipts and exports']],
  ['Business Pro', 199, ['Up to 3 business profiles', 'Invoices, payables, contacts', 'Profit and loss, receipts, exports']],
  ['Complete', 299, ['Personal and Business Pro', 'Up to 10 businesses', 'Combined view and AI assistant']],
] as const;

export default async function Landing({ searchParams }: { searchParams: Promise<{ setup?: string }> }) {
  const { setup } = await searchParams;
  return (
    <main className="mx-auto max-w-6xl px-5 py-8">
      {setup && <Card className="mb-6 border-amber-300 bg-amber-50 text-sm">Setup needed: add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY, then redeploy.</Card>}
      <header className="flex items-center justify-between">
        <img src="/logo.png" alt="KIVO" className="h-12 rounded-xl" />
        <Button asChild variant="outline"><Link href="/login">Sign in</Link></Button>
      </header>
      <section className="py-16 text-center">
        <p className="font-semibold text-brand">KIVOPAY</p>
        <h1 className="mx-auto mt-2 max-w-2xl text-4xl font-bold sm:text-5xl">Your Money. Your Business. One Platform.</h1>
        <p className="mx-auto mt-4 max-w-xl text-slate-600">Track personal and business finances side by side, with records that stay separate.</p>
        <Button asChild className="mt-8"><Link href="/login?mode=signup">Start free</Link></Button>
      </section>
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {plans.map(([name, price, list]) => (
          <Card key={name}>
            <h2 className="font-semibold">{name}</h2>
            <p className="my-2 text-3xl font-bold">₱{price}<span className="text-sm font-normal text-slate-500">/month</span></p>
            <ul className="space-y-1 text-sm text-slate-600">{list.map(f => <li key={f}>✓ {f}</li>)}</ul>
          </Card>
        ))}
      </section>
    </main>
  );
}
