import Link from 'next/link';

export const metadata = { title: 'Terms of Service | KivoPay' };

export default function Page() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-10 leading-relaxed">
      <Link href="/" className="text-brand">Back to KivoPay</Link>
      <h1 className="mt-4 text-3xl font-bold">Terms of Service</h1>
      <p className="text-sm text-slate-500">Last updated December 2026</p>
      <h2 className="mt-6 font-bold">The service</h2>
      <p className="mt-1 text-slate-700">KivoPay is a tool for recording personal and business finances. It is not a bank or e-wallet, does not hold your money, and does not give financial, tax or legal advice.</p>
      <h2 className="mt-6 font-bold">Your account</h2>
      <p className="mt-1 text-slate-700">Keep your password private and enter information you have the right to record. Accounts used for fraud or abuse may be suspended.</p>
      <h2 className="mt-6 font-bold">Paid plans</h2>
      <p className="mt-1 text-slate-700">Plans are prepaid monthly and do not auto-charge. A plan starts after we verify your payment. When it ends, you return to Free and keep your records.</p>
      <h2 className="mt-6 font-bold">Refunds</h2>
      <p className="mt-1 text-slate-700">If you paid twice, paid the wrong amount, or we cannot activate your plan, contact us and we will refund the affected payment.</p>
      <h2 className="mt-6 font-bold">Availability</h2>
      <p className="mt-1 text-slate-700">We work to keep the service running and accurate, but it may have interruptions or errors. Keep your own copies of important records.</p>
      <h2 className="mt-6 font-bold">Changes</h2>
      <p className="mt-1 text-slate-700">We may update these terms. The date above shows the latest version.</p>
      <h2 className="mt-6 font-bold">Contact</h2>
      <p className="mt-1"><a className="text-brand" href="mailto:ersonceriaa9@gmail.com">ersonceriaa9@gmail.com</a></p>
    </main>
  );
}
