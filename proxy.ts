import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { decrypt } from '@/app/utils/auth';

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  
  // Public paths
  const isPublicPath = path === '/login' || path.startsWith('/api/auth');
  
  // Exclude static files and images
  if (
    path.startsWith('/_next') || 
    path.startsWith('/favicon') ||
    path.match(/\.(png|jpg|jpeg|gif|svg|ico)$/)
  ) {
    return NextResponse.next();
  }

  const sessionValue = request.cookies.get('session')?.value;
  let isVerified = false;
  
  if (sessionValue) {
    const payload = await decrypt(sessionValue);
    if (payload) {
      isVerified = true;
    }
  }
  
  if (!isPublicPath && !isVerified) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  if (isPublicPath && isVerified && path === '/login') {
    return NextResponse.redirect(new URL('/', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
