import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

export async function middleware(req: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return NextResponse.redirect(new URL('/?setup=1', req.url));
  let res = NextResponse.next({ request: req });
  const supabase = createServerClient(url, key, { cookies: {
    getAll: () => req.cookies.getAll(),
    setAll: (list: { name: string; value: string; options: CookieOptions }[]) => {
      list.forEach(c => req.cookies.set(c.name, c.value));
      res = NextResponse.next({ request: req });
      list.forEach(c => res.cookies.set(c.name, c.value, c.options));
    },
  } });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect(new URL('/login', req.url));
  return res;
}
export const config = { matcher: ['/app/:path*', '/admin/:path*'] };
