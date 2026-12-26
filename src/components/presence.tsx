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

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

export function UserStatus({ u }: { u: any }) {
  if (!u.last_seen) return <p className="text-xs text-slate-500">○ No activity yet</p>;
  const seen = new Date(u.last_seen);
  const mins = Math.max(0, Math.floor((Date.now() - seen.getTime()) / 60000));
  if (mins < 2) return <p className="text-xs font-semibold text-green-600">● Active now</p>;
  const ago = mins < 60 ? plural(mins, 'minute') : mins < 1440 ? plural(Math.floor(mins / 60), 'hour') : plural(Math.floor(mins / 1440), 'day');
  const time = seen.toLocaleString('en-PH', { timeZone: 'Asia/Manila', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  return <p className="text-xs text-slate-500">○ Active {ago} ago · {time}</p>;
}
