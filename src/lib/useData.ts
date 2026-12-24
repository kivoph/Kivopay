'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
/** Loads data, ignores stale responses, and exposes reload(). */
export function useData<T>(load: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const seq = useRef(0);
  const reload = useCallback(async () => {
    const id = ++seq.current;
    setLoading(true); setError('');
    try { const d = await load(); if (id === seq.current) setData(d); }
    catch (e) { if (id === seq.current) setError((e as Error).message || 'Something went wrong'); }
    finally { if (id === seq.current) setLoading(false); }
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setData(undefined); reload(); }, [reload]);
  return { data, error, loading, reload };
}
/** Throws Supabase errors so useData and forms can show them. */
export async function q<T = any>(query: PromiseLike<{ data: unknown; error: { message: string; code?: string } | null }>): Promise<T> {
  const { data, error } = await query;
  if (error) {
    const friendly: Record<string, string> = {
      '23503': 'This record is still used elsewhere, so it cannot be deleted.',
      '23505': 'That entry already exists.',
      '42501': 'Your current plan does not allow this. See Billing to upgrade.',
    };
    throw new Error(friendly[error.code ?? ''] ?? error.message);
  }
  return data as T;
}
