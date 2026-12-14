import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { sql } from '@/lib/neon/sql'
import { getMe } from '@/lib/neon/server'
import { isIimbEmail } from '@/lib/utils/iimb'
import { isZone } from '@/lib/zones'
import { findSession, SESSION_COOKIE, SESSION_DAYS, SIGNED_IN_COOKIE } from '@/lib/neon/session'

export const dynamic = 'force-dynamic'

/**
 * Who may log in or register, and our own session cookie. Registering is open to anyone with an IIMB email, or only to
 * the allowed list: an admin switches that under Admin, Allowed emails. Logging in always needs the list, which everyone
 * who registers joins by itself (finish_signup in neon/schema.sql).
 *
 * Passwords and emailed codes go straight from the browser to Neon Auth (lib/neon/client.ts), because Neon allows a few
 * tries per network address. Only a phone whose network blocks Neon sends them through relay() below.
 */
class Refused extends Error {}
const TICKET_COOKIE = 'nova_ticket'
const clean = (value: unknown) => (typeof value === 'string' ? value.trim() : '')
const base = { path: '/', sameSite: 'lax' as const, secure: process.env.NODE_ENV === 'production' }
const uuid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/

const actions: Record<string, (body: any) => Promise<unknown>> = {
  /** Checks the form and keeps it until the emailed code is confirmed. */
  async 'sign-up'(body) {
    const form = Object.fromEntries(['fullName', 'email', 'phone', 'pincode', 'state', 'city', 'batch', 'zone', 'userType'].map((key) => [key, clean(body[key]).slice(0, 200)]))
    const { email: typed, ...profile } = form
    const email = typed.toLowerCase()
    if (!form.fullName) throw new Refused('Full name is required')
    if (!isIimbEmail(email)) throw new Refused('Email must end with @iimb.ac.in')
    if (form.zone && !isZone(form.zone)) throw new Refused('Choose your zone from the list')
    if (!['iimb_student', 'iimb_faculty'].includes(form.userType)) throw new Refused('Choose student or faculty')

    const db = sql()
    const [found] = await db`select allowed_list_only, exists (select 1 from public.allowed_emails where email = ${email}) as listed,
      exists (select 1 from public.users where email = ${email}) as registered from public.site_settings`
    if (found.registered) throw new Refused('You are already registered. Please log in instead.')
    if (found.allowed_list_only && !found.listed) throw new Refused('This email is not on our list yet. Check the spelling, or contact the team and we will add you.')

    // Start clean if an earlier try was never finished, so the newest password is the one that counts.
    await db`delete from neon_auth."user" a where a.email = ${email} and not exists (select 1 from public.users u where u.id = a.id)`
    const ticket = crypto.randomUUID()
    await db`insert into public.signups (email, ticket, profile) values (${email}, ${ticket}, ${JSON.stringify(profile)})
      on conflict (email) do update set ticket = excluded.ticket, profile = excluded.profile, created_at = now()`
    cookies().set(TICKET_COOKIE, ticket, { ...base, httpOnly: true, maxAge: 3600 })
    return { email, authUrl: process.env.NEON_AUTH_URL }
  },

  /** Whether someone may log in, and where the browser sends their password or code. */
  async account(body) {
    const email = clean(body.email).toLowerCase()
    if (!isIimbEmail(email)) throw new Refused('Use your IIMB email, the one that ends with @iimb.ac.in')
    const [found] = await sql()`select allowed_list_only, exists (select 1 from public.allowed_emails where email = ${email}) as listed,
      exists (select 1 from public.users where email = ${email}) as registered from public.site_settings`
    if (!found.listed) throw new Refused(found.registered || found.allowed_list_only
      ? 'This email is not on the list. Check the spelling, or contact the team.'
      : 'There is no account with this email yet. Check the spelling, or register first.')
    return { email, authUrl: process.env.NEON_AUTH_URL }
  },

  /** Swaps a Neon Auth session for our cookie, and opens the account if this is the first time in. */
  async session(body) {
    const token = clean(body.token)
    let me = await findSession(token)
    if (!me) {
      const db = sql()
      const [person] = await db`select a.id, a.email from neon_auth.session s join neon_auth."user" a on a.id = s."userId"
        where s.token = ${token} and s."expiresAt" > now() and a."emailVerified"`
      if (!person) throw new Refused('That login did not work. Please try again')
      // Only the browser that filled in the form may finish it. Otherwise someone else's password could end up on the account.
      const ticket = cookies().get(TICKET_COOKIE)?.value ?? ''
      const [form] = uuid.test(ticket) ? await db`select 1 from public.signups where email = ${person.email} and ticket = ${ticket}` : []
      if (!form) {
        await db`delete from neon_auth."user" a where a.id = ${person.id} and not exists (select 1 from public.users u where u.id = a.id)`
        throw new Refused('Your registration was not finished. Please fill in the form again')
      }
      await db`select public.finish_signup(${person.id}, ${person.email})`
      me = await findSession(token)
      if (!me) throw new Refused('This email is not on the list any more. Please contact the team.')
    }
    cookies().delete(TICKET_COOKIE)
    cookies().set(SESSION_COOKIE, token, { ...base, httpOnly: true, maxAge: SESSION_DAYS * 86400 })
    cookies().set(SIGNED_IN_COOKIE, '1', { ...base, maxAge: SESSION_DAYS * 86400 })
    return { user: me }
  },

  async 'sign-out'() {
    const token = cookies().get(SESSION_COOKIE)?.value
    cookies().delete(SESSION_COOKIE)
    cookies().delete(SIGNED_IN_COOKIE)
    if (token) await sql()`delete from neon_auth.session where token = ${token}`
    return null
  },
}

const RELAYED = ['sign-up/email', 'sign-in/email', 'email-otp/verify-email', 'email-otp/send-verification-otp', 'email-otp/check-verification-otp', 'email-otp/reset-password']
/** Hands one request to Neon Auth and its answer back, as they are. Nothing of it is kept or logged. */
async function relay(request: Request) {
  const to = new URL(request.url).searchParams.get('to') ?? ''
  if (!RELAYED.includes(to)) return new NextResponse('Not found', { status: 404 })
  const body = await request.text()
  if (body.length > 5000) return new NextResponse('Too long', { status: 413 })
  try {
    for (let tries = 1; ; tries++) {
      const answer = await fetch(`${process.env.NEON_AUTH_URL}/${to}`, { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json', Origin: request.headers.get('origin') ?? '' }, body })
      // Everyone who comes this way shares our address, so a full limit is worth a short wait.
      if (answer.status === 429 && tries < 3) { await new Promise((done) => setTimeout(done, 2000 + Math.random() * 1000)); continue }
      return new NextResponse(await answer.text(), { status: answer.status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } })
    }
  } catch (error: any) {
    console.error('[auth] relay', to, error?.message)
    return NextResponse.json({ code: 'UNREACHABLE' }, { status: 502 })
  }
}

export async function GET(_: Request, { params }: { params: { action: string } }) {
  if (params.action !== 'me') return new NextResponse('Not found', { status: 404 })
  return NextResponse.json({ data: { user: await getMe().catch(() => null) } })
}

export async function POST(request: Request, { params }: { params: { action: string } }) {
  const action = Object.prototype.hasOwnProperty.call(actions, params.action) ? actions[params.action] : null
  // Other sites cannot send this content type without being asked first, so they cannot log anyone in or out.
  const json = request.headers.get('content-type')?.startsWith('application/json')
  if (json && params.action === 'relay') return relay(request)
  if (!action || !json) return new NextResponse('Not found', { status: 404 })
  try {
    const body = await request.json().catch(() => ({}))
    return NextResponse.json({ data: await action(body ?? {}), error: null })
  } catch (error: any) {
    if (!(error instanceof Refused)) console.error('[auth]', params.action, error?.message)
    const message = error instanceof Refused ? error.message : 'Something went wrong on our side. Please try again'
    return NextResponse.json({ data: null, error: { message } }, { status: error instanceof Refused ? 400 : 500 })
  }
}
