import NextAuth from 'next-auth';
import { authConfig } from '@/auth.config';
import { NextResponse } from 'next/server';

const { auth } = NextAuth(authConfig);

export default auth((req) => {
  const { nextUrl, auth: session } = req;
  const isPortal = nextUrl.pathname.startsWith('/portal');

  if (isPortal && !session) {
    return NextResponse.redirect(new URL('/login', nextUrl));
  }

  if (isPortal && nextUrl.pathname.startsWith('/portal/asesor') && session?.user.role !== 'ADVISOR') {
    return NextResponse.redirect(new URL('/portal', nextUrl));
  }

  return NextResponse.next();
});

export const config = {
  matcher: ['/portal/:path*'],
};
