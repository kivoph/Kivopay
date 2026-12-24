'use client';
import { createContext, useContext, useEffect, useState } from 'react';
import { db } from '@/lib/supabase/client';
import { q, useData } from '@/lib/useData';
import { ErrorNote, Loading } from './ui/card';

export type Workspace = { id: string; type: 'personal' | 'business'; name: string };
export type Plan = { code: string; name: string; price: number; features: string[]; max_business: number; max_budgets: number | null; max_goals: number | null };
export type Profile = { id: string; email: string; full_name: string; is_admin: boolean; is_suspended: boolean };
export type Mode = 'personal' | 'business' | 'combined';

type Ctx = {
  profile: Profile; plan: Plan; workspaces: Workspace[];
  mode: Mode; setMode: (m: Mode) => void;
  businessId?: string; setBusinessId: (id: string) => void;
  /** the single workspace being edited, or undefined in combined view */
  current?: Workspace; ids: string[];
  has: (f: string) => boolean; allows: (ws: Workspace, premium?: boolean) => boolean;
  reload: () => void; version: number; bump: () => void;
};
const C = createContext<Ctx | null>(null);
export const useApp = () => useContext(C)!;

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<Mode>('personal');
  const [businessId, setBiz] = useState<string>();
  const [version, setVersion] = useState(0);
  useEffect(() => {
    try { setModeState((localStorage.getItem('kp.mode') as Mode) || 'personal'); setBiz(localStorage.getItem('kp.biz') || undefined); } catch {}
  }, []);
  const remember = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch {} };

  const { data, error, reload } = useData(async () => {
    const { data: { user } } = await db().auth.getUser();
    if (!user) { location.href = '/login'; throw new Error('Signed out'); }
    const [profile, plan, workspaces] = await Promise.all([
      q<Profile>(db().from('profiles').select('*').eq('id', user.id).single()),
      q<Plan>(db().rpc('my_plan')),
      q<Workspace[]>(db().from('workspaces').select('id,type,name').order('created_at')),
    ]);
    // catch up recurring entries and reminders; a failure here must not block the app
    await db().rpc('run_due_recurring');
    await db().rpc('refresh_notifications');
    return { profile, plan, workspaces };
  }, []);

  if (error) return <div className="p-6"><ErrorNote message={error} retry={reload} /></div>;
  if (!data) return <div className="p-6"><Loading /></div>;
  if (data.profile.is_suspended) return <div className="p-6"><ErrorNote message="This account is suspended. Please contact support." /></div>;

  const { profile, plan, workspaces } = data;
  const has = (f: string) => plan.features.includes(f);
  const personal = workspaces.find(w => w.type === 'personal')!;
  const businesses = workspaces.filter(w => w.type === 'business');
  const biz = businesses.find(w => w.id === businessId) ?? businesses[0];
  const effective: Mode = mode === 'combined' && !has('combined') ? 'personal' : mode === 'business' && !biz ? 'personal' : mode;
  const current = effective === 'combined' ? undefined : effective === 'business' ? biz : personal;

  return (
    <C.Provider value={{
      profile, plan, workspaces, mode: effective, current, businessId: biz?.id,
      ids: current ? [current.id] : workspaces.map(w => w.id),
      setMode: m => { setModeState(m); remember('kp.mode', m); },
      setBusinessId: id => { setBiz(id); remember('kp.biz', id); },
      has, allows: (ws, premium) => ws.type === 'business' ? has('business') : premium ? has('personal_premium') : true,
      reload, version, bump: () => setVersion(v => v + 1),
    }}>{children}</C.Provider>
  );
}
