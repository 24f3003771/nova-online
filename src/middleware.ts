import { NextResponse, type NextRequest } from 'next/server'
import { findSession, SESSION_COOKIE, SIGNED_IN_COOKIE } from '@/lib/neon/session'

const PUBLIC_ROUTES = ['/', '/about', '/timeline', '/leaderboard', '/events', '/login', '/zr']
/** Levels 2 and 3 get this part of /admin and nothing else. The pages and actions check it themselves as well. */
const CONTROL_ROOM = '/admin/control'
/** The parts of /admin below level 4: the control room, the IPL Auction, Ad War and Reverse Feud desks for the people who run them, and the interest and ZR lists for the people who read them (the page checks who). */
const BELOW_ADMIN = /^\/admin\/(control|auction|ad-war|reverse-feud|interest|zr-lists)(\/|$)/

// "Demo logins" on localhost (see lib/neon/sampleData). Never applies to a production build.
const SAMPLE_LEVELS: Record<string, number> = { student: 1, volunteer: 2, oc_team: 3, admin: 4, super_admin: 5 }

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const isPublic = PUBLIC_ROUTES.includes(pathname)
  const token = request.cookies.get(SESSION_COOKIE)?.value
  const go = (path: string) => NextResponse.redirect(new URL(path, request.url))

  // Judges mark on paper now, so their pages are closed.
  if (pathname.startsWith('/judge/')) return go('/')
  // Students are signed up in advance and only log in. The register page is kept only for the details form after a first Microsoft login,
  // which comes with the ticket of that login (see api/auth) and no session yet, and for a first login with an emailed code (?code=1).
  if (pathname === '/register' && !token && !request.cookies.has('nova_ticket') && !request.nextUrl.searchParams.has('code')) return go('/login')
  if (pathname === '/register' && !token) return NextResponse.next()

  let level = process.env.NODE_ENV === 'development' ? SAMPLE_LEVELS[request.cookies.get('nova_mock_role')?.value ?? ''] : undefined
  // The control room checks who is asking on every page itself (loadControl), so this would only ask twice.
  if (!level && token && BELOW_ADMIN.test(pathname)) return NextResponse.next()
  if (!level) {
    // Public pages look the same for everyone, so only login and register need to know who is asking, and events, which has a page of its own for students.
    if (isPublic && (!token || !['/login', '/register', '/events'].includes(pathname))) return NextResponse.next()
    try {
      level = (await findSession(token))?.roleLevel
    } catch (error: any) {
      console.error('[middleware]', error.message)
      if (isPublic) return NextResponse.next()
    }
  }

  if (!level) {
    // Links to the events shared before: anyone may see them, so nobody is sent to log in for that.
    const door = pathname === '/dashboard/events' ? `/events${request.nextUrl.search}` : '/login'
    // The admin pages send anyone without access back to the home page.
    const answer = isPublic ? NextResponse.next() : go(/^\/admin(\/|$)/.test(pathname) ? '/' : door)
    if (token) { answer.cookies.delete(SESSION_COOKIE); answer.cookies.delete(SIGNED_IN_COOKIE) }
    return answer
  }

  if (pathname === '/events') return go(`/dashboard/events${request.nextUrl.search}`)
  if (pathname === '/login' || pathname === '/register') {
    if (request.nextUrl.searchParams.has('error')) return NextResponse.next()
    return go(level >= 4 ? '/admin' : level >= 2 ? CONTROL_ROOM : '/dashboard')
  }
  if (/^\/admin(\/|$)/.test(pathname)) {
    if (level < 2 || (level < 4 && !BELOW_ADMIN.test(pathname))) return go('/')
  }
  return NextResponse.next()
}

export const config = {
  // The API routes check who is asking themselves.
  matcher: ['/((?!api/|_next/static|_next/image|favicon.ico|google[0-9a-f]+\\.html$|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|txt|xml|ttf|otf|woff|woff2)$).*)'],
}
