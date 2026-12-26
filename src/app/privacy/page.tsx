import Link from 'next/link';

export const metadata = { title: 'Privacy Policy | KivoPay' };

export default function Page() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-10 leading-relaxed">
      <Link href="/" className="text-brand">Back to KivoPay</Link>
      <h1 className="mt-4 text-3xl font-bold">Privacy Policy</h1>
      <p className="text-sm text-slate-500">Last updated December 2026</p>
      <h2 className="mt-6 font-bold">What we collect</h2>
      <p className="mt-1 text-slate-700">Your name, email, the financial records you enter, receipts you upload, and for paid plans your payment method, reference number and proof of payment.</p>
      <h2 className="mt-6 font-bold">Why we use it</h2>
      <p className="mt-1 text-slate-700">To run your account, show your reports, verify payments, send reminders and answer support requests. We do not sell your data.</p>
      <h2 className="mt-6 font-bold">Who processes it</h2>
      <p className="mt-1 text-slate-700">Our database and file storage run on Supabase, and the website runs on Vercel. The AI Assistant may send your question and related figures to an outside AI service to answer it.</p>
      <h2 className="mt-6 font-bold">Who can see it</h2>
      <p className="mt-1 text-slate-700">Your records are visible to your account. Administrators see payment submissions and account details needed to run the service.</p>
      <h2 className="mt-6 font-bold">How long we keep it</h2>
      <p className="mt-1 text-slate-700">While your account is open. After a deletion request we remove your data, except records we are legally required to keep.</p>
      <h2 className="mt-6 font-bold">Your rights</h2>
      <p className="mt-1 text-slate-700">Under the Data Privacy Act of 2012 (RA 10173), you may ask to access, correct, export or delete your data, or object to its use. You may also complain to the National Privacy Commission.</p>
      <h2 className="mt-6 font-bold">Contact</h2>
      <p className="mt-1"><a className="text-brand" href="mailto:ersonceriaa9@gmail.com">ersonceriaa9@gmail.com</a></p>
    </main>
  );
}
