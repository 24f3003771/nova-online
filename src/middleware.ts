import { NextResponse, type NextRequest } from 'next/server'
import { findSession, SESSION_COOKIE, SIGNED_IN_COOKIE } from '@/lib/neon/session'

const PUBLIC_ROUTES = ['/', '/about', '/timeline', '/leaderboard', '/ishaan-jha', '/register', '/login']
const ADMIN_SENIOR_ROUTES = ['/admin/users', '/admin/export']

// "Demo logins" on localhost (see lib/neon/sampleData). Never applies to a production build.
const SAMPLE_LEVELS: Record<string, number> = { student: 1, volunteer: 2, oc_team: 3, admin: 4, super_admin: 5 }

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const isPublic = PUBLIC_ROUTES.includes(pathname)
  const token = request.cookies.get(SESSION_COOKIE)?.value
  const go = (path: string) => NextResponse.redirect(new URL(path, request.url))

  let level = process.env.NODE_ENV === 'development' ? SAMPLE_LEVELS[request.cookies.get('nova_mock_role')?.value ?? ''] : undefined
  // The control room checks who is asking on every page itself (loadControl), so this would only ask twice.
  if (!level && token && /^\/admin\/control(\/|$)/.test(pathname)) return NextResponse.next()
  if (!level) {
    // Public pages look the same for everyone, so only login and register need to know who is asking.
    if (isPublic && (!token || (pathname !== '/login' && pathname !== '/register'))) return NextResponse.next()
    try {
      level = (await findSession(token))?.roleLevel
    } catch (error: any) {
      console.error('[middleware]', error.message)
      if (isPublic) return NextResponse.next()
    }
  }

  if (!level) {
    const answer = isPublic ? NextResponse.next() : go('/login')
    if (token) { answer.cookies.delete(SESSION_COOKIE); answer.cookies.delete(SIGNED_IN_COOKIE) }
    return answer
  }

  if (pathname === '/login' || pathname === '/register') {
    if (request.nextUrl.searchParams.has('error')) return NextResponse.next()
    return go(level >= 4 ? '/admin' : '/dashboard')
  }
  if (level === 3 && ADMIN_SENIOR_ROUTES.some((route) => pathname.startsWith(route))) return go('/admin')
  if (level < 3 && pathname.startsWith('/admin')) return go('/dashboard')
  return NextResponse.next()
}

export const config = {
  // The API routes check who is asking themselves.
  matcher: ['/((?!api/|_next/static|_next/image|favicon.ico|google[0-9a-f]+\\.html$|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|txt|xml|ttf|otf|woff|woff2)$).*)'],
}
