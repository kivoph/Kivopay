'use client';
import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
/** Native <dialog>: focus trapping and Escape come from the browser. */
export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); }, []);
  return (
    <dialog ref={ref} onClose={onClose} className="w-[min(30rem,94vw)] rounded-2xl p-5 text-navy shadow-2xl backdrop:bg-navy/40">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold">{title}</h2>
        <button type="button" aria-label="Close" onClick={onClose}><X size={20} /></button>
      </div>
      {children}
    </dialog>
  );
}
