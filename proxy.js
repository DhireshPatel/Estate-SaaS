import { NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { SUPABASE_URL, SUPABASE_KEY, isConfigured } from './lib/supabase/config';

export async function proxy(request) {
  const { pathname } = request.nextUrl;

  // Future-ready dealer subdomains: shree.example.com  ->  /dealer/shree
  const root = process.env.NEXT_PUBLIC_ROOT_DOMAIN;
  const host = (request.headers.get('host') || '').split(':')[0];
  if (root && pathname === '/' && host.endsWith(`.${root}`)) {
    const sub = host.slice(0, -(root.length + 1));
    if (sub !== 'www') return NextResponse.rewrite(new URL(`/dealer/${sub}`, request.url));
  }

  const isAdmin = pathname === '/admin' || pathname.startsWith('/admin/');
  if (!isConfigured || (!isAdmin && pathname !== '/login')) return NextResponse.next();

  // Refresh the session cookie and guard the admin area.
  let response = NextResponse.next({ request });
  const supabase = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  const { data: { user } } = await supabase.auth.getUser();

  const redirect = (path) => {
    const res = NextResponse.redirect(new URL(path, request.url));
    response.cookies.getAll().forEach((c) => res.cookies.set(c));
    return res;
  };
  if (isAdmin && !user) return redirect('/login');
  if (pathname === '/login' && user) return redirect('/admin/dashboard');
  return response;
}

export const config = {
  matcher: ['/', '/login', '/admin/:path*'],
};
