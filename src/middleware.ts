import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getUserFromRequest } from './lib/auth';

export async function middleware(request: NextRequest) {
  // MIDDLEWARE COMPLETELY DISABLED - LET ALL REQUESTS THROUGH
  // Authentication is handled client-side via AuthContext
  return NextResponse.next();

}

// Completely disable middleware matching
export const config = {
  matcher: [],
};