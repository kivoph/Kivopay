import { NextResponse } from 'next/server';
import type { EmailOtpType } from '@supabase/supabase-js';
import { serverDb } from '@/lib/supabase/server';

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get('code');
  const tokenHash = url.searchParams.get('token_hash');
  const type = url.searchParams.get('type') as EmailOtpType | null;
  const cookieHeader = req.headers.get('cookie') || '';
  const resetRequested = /(?:^|;\s*)kivo_reset=1/.test(cookieHeader);
  const isReset = type === 'recovery' || url.searchParams.get('next') === '/reset-password' || resetRequested;

  const db = await serverDb();
  let ok = false;
  if (code) ok = !(await db.auth.exchangeCodeForSession(code)).error;
  else if (tokenHash && type) ok = !(await db.auth.verifyOtp({ type, token_hash: tokenHash })).error;

  const res = NextResponse.redirect(new URL(ok ? (isReset ? '/reset-password' : '/app') : '/login?error=link', url.origin));
  res.cookies.set('kivo_reset', '', { path: '/', maxAge: 0 });
  return res;
}
