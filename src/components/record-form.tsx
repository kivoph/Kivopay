'use client';
import { useState } from 'react';
import type { Field } from '@/lib/entities';
import { BANK_GROUPS } from '@/lib/banks';
import { db } from '@/lib/supabase/client';
import { q, useData } from '@/lib/useData';
import { Button } from './ui/button';
import { ErrorNote } from './ui/card';

/** Turns a form into a typed row, or throws a readable message. */
export function parse(fields: Field[], form: FormData) {
  const row: Record<string, unknown> = {};
  for (const f of fields) {
    if (f.type === 'checkbox') { row[f.name] = form.get(f.name) === 'on'; continue; }
    const raw = String(form.get(f.name) ?? '').trim();
    if (!raw) { if (f.required) throw new Error(`${f.label} is required`); row[f.name] = null; continue; }
    if (f.type === 'money') {
      if (!/^-?\d{1,12}(\.\d{1,2})?$/.test(raw)) throw new Error(`${f.label}: enter a number with up to 2 decimals`);
      if (f.min !== undefined && Number(raw) < f.min) throw new Error(`${f.label} must be at least ${f.min}`);
      row[f.name] = Number(raw);
    } else row[f.name] = raw;
  }
  return row;
}

export function RecordForm({ fields, initial, workspaceId, onSave, banks }: {
  banks?: boolean; fields: Field[]; initial?: Record<string, any>; workspaceId: string; onSave: (row: Record<string, unknown>, form: FormData) => Promise<void>;
}) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { data: options, error: loadError } = useData(async () => {
    const out: Record<string, [string, string][]> = {};
    for (const f of fields.filter(f => f.from)) {
      let query = db().from(f.from!.table).select('id,name').eq('workspace_id', workspaceId).order('name');
      for (const [k, v] of Object.entries(f.from!.match ?? {})) query = query.eq(k, v);
      out[f.name] = (await q<{ id: string; name: string }[]>(query)).map(r => [r.id, r.name]);
    }
    return out;
  }, [workspaceId]);

  if (loadError) return <ErrorNote message={loadError} />;
  if (!options) return <p className="text-sm">Loading...</p>;
  return (
    <form className="space-y-3" noValidate onSubmit={async e => {
      e.preventDefault(); setError(''); setBusy(true);
      const form = new FormData(e.currentTarget);
      try { await onSave(parse(fields, form), form); } catch (x) { setError((x as Error).message); setBusy(false); }
    }}>
      {fields.map(f => {
        const value = initial?.[f.name] ?? f.initial ?? '';
        if (f.type === 'checkbox') return <label key={f.name} className="flex items-center gap-2 text-sm"><input className="!w-4" type="checkbox" name={f.name} defaultChecked={!!value} />{f.label}</label>;
        const opts = f.options ?? options[f.name];
        const presets = banks && f.from?.table === 'accounts';
        const taken = new Set(opts?.map(([, l]) => l.toLowerCase()));
        return (
          <label key={f.name} className="block text-sm font-medium">
            <span className="mb-1 block">{f.label}</span>
            {f.type === 'select'
              ? <select name={f.name} defaultValue={String(value)}>{(!f.options) && <option value="">{presets || opts?.length ? 'Choose...' : 'None yet, add one first'}</option>}{opts?.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  {presets && BANK_GROUPS.map(([type, group, names]) => (
                    <optgroup key={group} label={group}>
                      {names.filter(n => !taken.has(n.toLowerCase())).map(n => <option key={n} value={`new:${type}:${n}`}>{n}</option>)}
                    </optgroup>
                  ))}
                </select>
              : <input name={f.name} type={f.type === 'money' ? 'number' : f.type} step={f.type === 'money' ? '0.01' : undefined} inputMode={f.type === 'money' ? 'decimal' : undefined} defaultValue={String(value)} maxLength={300} />}
          </label>
        );
      })}
      {error && <ErrorNote message={error} />}
      <Button className="w-full" disabled={busy}>{busy ? 'Saving...' : 'Save'}</Button>
    </form>
  );
}
