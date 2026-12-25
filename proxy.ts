import { NextResponse, type NextRequest } from 'next/server';
import { isAuthorized } from '@/lib/auth';

export function proxy(request: NextRequest) {
  if (isAuthorized(request.headers.get('authorization'))) return NextResponse.next();
  return new NextResponse('Password required', {
    status: 401,
    headers: { 'WWW-Authenticate': 'Basic realm="Dashboard"' },
  });
}

export const config = { matcher: ['/dashboard/:path*', '/api/dashboard/:path*'] };
