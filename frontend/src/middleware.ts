import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function middleware(request: NextRequest) {
  // Get the pathname
  const { pathname } = request.nextUrl

  // // Define protected routes and their required roles
  // const protectedRoutes = {
  //   '/admin': ['admin'],
  //   '/institution': ['institution'],
  //   '/student': ['student'],
  // }

  // // Check if current path is protected
  // const isProtectedRoute = Object.keys(protectedRoutes).some((route) =>
  //   pathname.startsWith(route)
  // )

  // // If it's a protected route, let client-side RouteGuard handle the redirect
  // if (isProtectedRoute) {
  //   // Since we can't access wallet state in middleware, we'll handle this client-side
  //   // This middleware mainly serves as a backup for direct URL access
  //   // In a real app, you'd check authentication headers/cookies here
  // }

  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
}
