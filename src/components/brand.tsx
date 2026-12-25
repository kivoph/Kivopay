'use client';
import { Briefcase, Layers, Lock, User } from 'lucide-react';
import { cn } from '@/lib/utils';

/** The K mark is the only logo used in the app. */
export const K = ({ className }: { className?: string }) => <img src="/k.png" alt="KIVOPAY" className={cn('h-10 w-auto', className)} />;

const OPTIONS = [['personal', 'Personal', User], ['business', 'Business', Briefcase], ['combined', 'Combined', Layers]] as const;
export type ToggleValue = (typeof OPTIONS)[number][0];
export function Toggle({ value, onPick, combined, locked = [], className }: { value: ToggleValue; onPick?: (v: ToggleValue) => void; combined?: boolean; locked?: ToggleValue[]; className?: string }) {
  return (
    <div className={cn('flex rounded-full border border-line bg-white p-1 shadow-soft', className)}>
      {OPTIONS.filter(([v]) => combined || v !== 'combined').map(([v, label, Icon]) => (
        <button key={v} type="button" onClick={() => onPick?.(v)} aria-pressed={value === v}
          className={cn('flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full px-5 py-2 text-sm font-medium transition active:scale-95', value === v ? 'bg-brand text-white shadow-soft' : 'hover:bg-brand-light')}>
          <Icon size={16} />{label}{locked.includes(v) && <Lock size={13} aria-label="Pro feature" />}
        </button>
      ))}
    </div>
  );
}

export const Promo = () => (
  <div className="relative overflow-hidden rounded-2xl bg-brand-light p-4 pb-10">
    <p className="text-sm font-bold leading-snug">Take control<br />of your finances.</p>
    <p className="mt-2 text-[11px] text-slate-600">Simple. Smart. All in one.</p>
    <span className="absolute -bottom-10 -left-6 h-16 w-[140%] rounded-[50%] bg-brand/15" />
  </div>
);
