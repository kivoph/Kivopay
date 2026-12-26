'use client';
import { useEffect } from 'react';
import { db } from '@/lib/supabase/client';

/** Tells the database every minute that this user is using the app. */
export function Presence() {
  useEffect(() => {
    const ping = () => { if (document.visibilityState === 'visible') db().rpc('ping').then(() => {}); };
    ping();
    const timer = setInterval(ping, 60000);
    document.addEventListener('visibilitychange', ping);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', ping); };
  }, []);
  return null;
}

export function UserStatus({ u }: { u: any }) {
  if (!u.last_seen) return <p className="text-xs text-slate-500">○ Not seen yet</p>;
  const mins = (from: string) => Math.max(0, Math.floor((Date.now() - new Date(from).getTime()) / 60000));
  const ago = mins(u.last_seen);
  const total = Math.floor(u.online_seconds / 60);
  return ago < 2
    ? <p className="text-xs font-semibold text-green-600">● Online · {mins(u.online_since)} min · total {total} min</p>
    : <p className="text-xs text-slate-500">○ Offline · last seen {ago < 60 ? `${ago} min` : ago < 1440 ? `${Math.floor(ago / 60)} hr` : `${Math.floor(ago / 1440)} d`} ago · total {total} min</p>;
}
