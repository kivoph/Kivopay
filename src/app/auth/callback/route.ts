import { NextResponse } from 'next/server';
import { serverDb } from '@/lib/supabase/server';
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get('code');
  const next = url.searchParams.get('next') === '/reset-password' ? '/reset-password' : '/app';
  if (code && !(await (await serverDb()).auth.exchangeCodeForSession(code)).error)
    return NextResponse.redirect(new URL(next, url.origin));
  return NextResponse.redirect(new URL('/login', url.origin));
}
