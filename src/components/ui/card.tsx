import * as React from 'react';
import { cn } from '@/lib/utils';
export const Card = ({ className, ...p }: React.HTMLAttributes<HTMLDivElement>) =>
  <div className={cn('rounded-2xl border border-line bg-white p-4 shadow-soft sm:p-5', className)} {...p} />;
export const Bar = ({ value }: { value: number }) => (
  <div className="h-2.5 overflow-hidden rounded-full bg-brand-light" role="progressbar" aria-valuenow={value}>
    <div className={cn('h-full rounded-full', value > 100 ? 'bg-red-500' : 'bg-brand')} style={{ width: Math.min(value, 100) + '%' }} />
  </div>
);
export const Empty = ({ children }: { children: React.ReactNode }) => <p className="py-8 text-center text-sm text-slate-500">{children}</p>;
export const Loading = () => <div className="space-y-3" aria-label="Loading">{[0, 1, 2].map(i => <div key={i} className="h-14 animate-pulse rounded-xl bg-brand-light" />)}</div>;
export const ErrorNote = ({ message, retry }: { message: string; retry?: () => void }) => (
  <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
    {message} {retry && <button className="ml-2 font-semibold underline" onClick={retry}>Try again</button>}
  </div>
);
