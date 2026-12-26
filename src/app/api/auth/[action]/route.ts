import { randomBytes, scrypt } from 'crypto'
import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { sql } from '@/lib/neon/sql'
import { getMe } from '@/lib/neon/server'
import { isIimbEmail } from '@/lib/utils/iimb'
import { BATCHES, isZone } from '@/lib/zones'
import { loginOpen, TEAM_LEVEL } from '@/lib/loginGate'
import { findSession, SESSION_COOKIE, SESSION_DAYS, SIGNED_IN_COOKIE } from '@/lib/neon/session'

export const dynamic = 'force-dynamic'

/**
 * Who may log in or register, and our own session cookie. Registering is open to anyone with an IIMB email, or only to
 * the allowed list: an admin switches that under Admin, Allowed emails. Logging in always needs the list, which everyone
 * who registers joins by itself (finish_signup in neon/schema.sql).
 *
 * Microsoft login (Neon Auth, IIMB's own Microsoft account only) passes the same checks, then the rest of the details and a password.
 *
 * Passwords and emailed codes go straight from the browser to Neon Auth (lib/neon/client.ts), because Neon allows a few
 * tries per network address. Only a phone whose network blocks Neon sends them through relay() below.
 */
class Refused extends Error {}
const TICKET_COOKIE = 'nova_ticket'
/** A Microsoft login waiting for the details form. */
const PENDING_COOKIE = 'nova_pending'
const clean = (value: unknown) => (typeof value === 'string' ? value.trim() : '')
const base = { path: '/', sameSite: 'lax' as const, secure: process.env.NODE_ENV === 'production' }
const uuid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/
const CLOSED = 'Login is closed right now. Your Zonal Representative will tell you when it opens.'
/** While an admin has closed login, nobody can register or start a Microsoft login. */
const mustBeOpen = async () => { if (!(await loginOpen())) throw new Refused(CLOSED) }

/** Who a Neon Auth session belongs to, once their email is confirmed. Microsoft confirms it only for a member of the school's own account. */
async function whoIs(token: string) {
  if (!token) return null
  const [person] = await sql()`select a.id, lower(a.email) as email, a.name,
      exists (select 1 from neon_auth.account x where x."userId" = a.id and x."providerId" = 'microsoft') as microsoft
    from neon_auth.session s join neon_auth."user" a on a.id = s."userId"
    where s.token = ${token} and s."expiresAt" > now() and a."emailVerified"`
  return (person as { id: string; email: string; name: string; microsoft: boolean } | undefined) ?? null
}

/** The password, stored the way Neon Auth (Better Auth) checks it: scrypt, hex salt and key. */
function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex')
  return new Promise<string>((done, fail) => scrypt(password.normalize('NFKC'), salt, 64, { N: 16384, r: 16, p: 1, maxmem: 128 * 16384 * 16 * 2 },
    (error, key) => (error ? fail(error) : done(`${salt}:${key.toString('hex')}`))))
}

/** What the registrations already say about someone, so they need not type it again. Null for people who are in no event. */
async function onList(email: string) {
  const rows = await sql()`select e.zone, m.phone, m.batch from public.entry_members m join public.entries e on e.id = m.entry_id where m.email = ${email} order by e.created_at`
  if (!rows.length) return null
  const phones = rows.map((r) => String(r.phone).replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, ''))
  return {
    // Two zones for one person is a mistake in the lists: then they choose it themselves
    zone: new Set(rows.map((r) => r.zone)).size === 1 ? (rows[0].zone as string) : '',
    batch: (rows.map((r) => r.batch).find((b) => (BATCHES as readonly string[]).includes(b)) ?? '') as string,
    phone: phones.find((p) => /^[6-9]\d{9}$/.test(p)) ?? '',
  }
}

/** Removes a login that never became an account. */
const forget = (id: string) => sql()`delete from neon_auth."user" a where a.id = ${id} and not exists (select 1 from public.users u where u.id = a.id)`

/** A first Microsoft login: the same checks as the register form, then the details form. */
async function startProfile(person: { id: string; email: string; name: string }, token: string) {
  const refuse = async (message: string) => { await forget(person.id); throw new Refused(message) }
  if (!isIimbEmail(person.email)) await refuse('Use your IIMB Microsoft account, the one that ends with @iimb.ac.in')
  const db = sql()
  const [found] = await db`select allowed_list_only, exists (select 1 from public.allowed_emails where email = ${person.email}) as listed from public.site_settings`
  if (found.allowed_list_only && !found.listed) await refuse('This email is not on our list yet. Contact the team and we will add you.')
  const ticket = crypto.randomUUID()
  await db`insert into public.signups (email, ticket, profile) values (${person.email}, ${ticket}, ${JSON.stringify({ fullName: person.name, userType: 'iimb_student' })})
    on conflict (email) do update set ticket = excluded.ticket, profile = excluded.profile, created_at = now()`
  cookies().set(TICKET_COOKIE, ticket, { ...base, httpOnly: true, maxAge: 3600 })
  cookies().set(PENDING_COOKIE, token, { ...base, httpOnly: true, maxAge: 3600 })
  return { profile: true }
}

/** Our own session cookie. */
function signIn(token: string, user: unknown) {
  cookies().delete(TICKET_COOKIE)
  cookies().delete(PENDING_COOKIE)
  cookies().set(SESSION_COOKIE, token, { ...base, httpOnly: true, maxAge: SESSION_DAYS * 86400 })
  cookies().set(SIGNED_IN_COOKIE, '1', { ...base, maxAge: SESSION_DAYS * 86400 })
  return { user }
}

const actions: Record<string, (body: any) => Promise<unknown>> = {
  /**
   * Checks the form and keeps it until the emailed code is confirmed. People in the registrations need not type what those
   * already say. For anything still missing it answers { more }, the fields to ask for, and keeps nothing.
   */
  async 'sign-up'(body) {
    await mustBeOpen()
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

    // The zone and batch in the registrations count, whatever the browser sends
    const listed = await onList(email)
    if (listed) Object.assign(profile, { userType: 'iimb_student', zone: listed.zone || profile.zone, batch: listed.batch || profile.batch, phone: listed.phone || profile.phone })
    if (profile.userType === 'iimb_student') {
      const more = ['phone', 'pincode', 'batch', 'zone'].filter((key) => !profile[key] && !(key === 'pincode' && listed))
      if (more.length) return { more, listed: !!listed }
    }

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
    // Closed: only the Nova team gets as far as the password, so no one else's request reaches Neon Auth
    if (!(await loginOpen())) {
      const [team] = await sql()`select 1 from public.users u join public.user_roles r on r.id = u.role_id where lower(u.email) = ${email} and r.permissions_level >= ${TEAM_LEVEL}`
      if (!team) throw new Refused(CLOSED)
    }
    return { email, authUrl: process.env.NEON_AUTH_URL }
  },

  /** Where the browser starts a Microsoft login. */
  async microsoft() {
    await mustBeOpen()
    return { authUrl: process.env.NEON_AUTH_URL }
  },

  /** Swaps a Neon Auth session for our cookie, and opens the account if this is the first time in. */
  async session(body) {
    const token = clean(body.token)
    const db = sql()
    let me = await findSession(token)
    if (!me) {
      const person = await whoIs(token)
      if (!person) throw new Refused('That login did not work. Please try again')
      // Only the browser that filled in the form may finish it. Otherwise someone else's password could end up on the account.
      const ticket = cookies().get(TICKET_COOKIE)?.value ?? ''
      const [form] = uuid.test(ticket) ? await db`select 1 from public.signups where email = ${person.email} and ticket = ${ticket}` : []
      if (!form) {
        // New with Microsoft: no form yet, so the details form comes next.
        if (person.microsoft) return startProfile(person, token)
        await forget(person.id)
        throw new Refused('Your registration was not finished. Please fill in the form again')
      }
      await db`select public.finish_signup(${person.id}, ${person.email})`
      me = await findSession(token)
      if (!me) throw new Refused('This email is not on the list any more. Please contact the team.')
    }
    const [listed] = await db`select 1 from public.allowed_emails where email = lower(${me.email})`
    if (me.roleLevel < TEAM_LEVEL && !(await loginOpen())) {
      await db`delete from neon_auth.session where token = ${token}`
      throw new Refused(CLOSED)
    }
    if (!listed) {
      await db`delete from neon_auth.session where token = ${token}`
      throw new Refused('This email is not on the list any more. Please contact the team.')
    }
    return signIn(token, me)
  },

  /** The name and email of someone who came in with Microsoft and still has the details form to fill in. */
  async pending() {
    const person = await whoIs(cookies().get(PENDING_COOKIE)?.value ?? '')
    return person?.microsoft ? { name: person.name, email: person.email, listed: await onList(person.email) } : null
  },

  /** The rest of the details and a password, after a first Microsoft login. Opens the account. */
  async profile(body) {
    await mustBeOpen()
    const token = cookies().get(PENDING_COOKIE)?.value ?? ''
    const person = await whoIs(token)
    if (!person?.microsoft) throw new Refused('Please sign in with Microsoft again')
    const profile = Object.fromEntries(['fullName', 'phone', 'pincode', 'state', 'city', 'batch', 'zone', 'userType'].map((key) => [key, clean(body[key]).slice(0, 200)]))
    // The zone and batch in the registrations count, whatever the browser sends
    const listed = await onList(person.email)
    if (listed) Object.assign(profile, { userType: 'iimb_student', zone: listed.zone || profile.zone, batch: listed.batch || profile.batch, phone: profile.phone || listed.phone })
    if (!profile.fullName) throw new Refused('Full name is required')
    if (profile.zone && !isZone(profile.zone)) throw new Refused('Choose your zone from the list')
    if (!['iimb_student', 'iimb_faculty'].includes(profile.userType)) throw new Refused('Choose student or faculty')
    const password = typeof body.password === 'string' ? body.password : ''
    if (password.length < 8) throw new Refused('Password must be at least 8 characters')
    if (password.length > 128) throw new Refused('That password is too long')

    const db = sql()
    const ticket = cookies().get(TICKET_COOKIE)?.value ?? ''
    const [form] = uuid.test(ticket) ? await db`update public.signups set profile = ${JSON.stringify(profile)}
      where email = ${person.email} and ticket = ${ticket} returning 1` : []
    if (!form) throw new Refused('Please sign in with Microsoft again')
    await db`select public.finish_signup(${person.id}, ${person.email})`
    // So the email and password login works too.
    const hash = await hashPassword(password)
    await db`insert into neon_auth.account (id, "accountId", "providerId", "userId", password, "createdAt", "updatedAt")
      select gen_random_uuid(), ${person.id}, 'credential', ${person.id}, ${hash}, now(), now()
      where not exists (select 1 from neon_auth.account where "userId" = ${person.id} and "providerId" = 'credential')`
    const me = await findSession(token)
    if (!me) throw new Refused('This email is not on the list any more. Please contact the team.')
    return signIn(token, me)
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
