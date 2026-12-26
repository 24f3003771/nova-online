/**
 * The site's database, from the browser. Same chain as on the server, sent through /api/db and answered
 * with whatever the signed-in person is allowed to see (neon/schema.sql, "What app_user may touch").
 */
import { Query, type QueryResult, type Runner } from './query'
import { createSampleClient, sampleSignedIn } from './sampleData'

/** microsoftFailed: Microsoft login itself did not work, so an emailed code is worth offering. Not set when the person was refused. */
type Answer = { data: any; error: { message: string; microsoftFailed?: boolean } | null }

async function post(url: string, body: unknown): Promise<any> {
  try {
    const answer = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    return await answer.json()
  } catch {
    return { data: null, error: { message: 'No connection. Check your internet and try again.' }, count: null }
  }
}

const run: Runner = (spec) => post('/api/db', spec) as Promise<QueryResult>
const auth = (action: string, body: unknown = {}) => post(`/api/auth/${action}`, body) as Promise<Answer>

/** A tab left open while the site was updated can send the wrong thing. A refresh fixes it. */
const OLD_PAGE = 'The site was updated while this page was open. Refresh the page and try again'

const MESSAGES: Record<string, string> = {
  VALIDATION_ERROR: OLD_PAGE,
  INVALID_ORIGIN: 'Login does not work from this address. Open the site from its main link',
  INVALID_EMAIL_OR_PASSWORD: 'That email and password do not match',
  INVALID_OTP: 'That code is not right. Check the latest email',
  OTP_EXPIRED: 'That code has expired. Go back and ask for a new one',
  TOO_MANY_ATTEMPTS: 'Too many tries. Go back and ask for a new code',
  EMAIL_NOT_VERIFIED: 'Your registration was not finished. Please register again to get a new code',
  PASSWORD_TOO_SHORT: 'Password must be at least 8 characters',
  PASSWORD_TOO_LONG: 'That password is too long',
}

type Account = { email: string; authUrl: string }
let account: Account | null = null

let direct: Promise<boolean> | null = null
/**
 * Some mobile networks, VPNs and ad blockers do not let a phone reach Neon's address. This asks once, with a request
 * that changes nothing, so a sign-up is never sent twice.
 */
function canReach(authUrl: string): Promise<boolean> {
  direct ??= (async () => {
    const stop = new AbortController()
    const timer = setTimeout(() => stop.abort(), 5000)
    try {
      await fetch(`${authUrl}/ok`, { mode: 'no-cors', credentials: 'omit', cache: 'no-store', signal: stop.signal })
      return true
    } catch {
      direct = null
      return false
    } finally { clearTimeout(timer) }
  })()
  return direct
}

/**
 * Passwords and emailed codes go straight to Neon Auth, so each person has their own limit on tries. Only a phone that
 * cannot reach it goes through our server.
 */
async function neonAuth(path: string, body: Record<string, unknown>): Promise<Answer> {
  if (!account?.email || !account.authUrl) return { data: null, error: { message: OLD_PAGE } }
  try {
    const reachable = await canReach(account.authUrl)
    const answer = await fetch(reachable ? `${account.authUrl}/${path}` : `/api/auth/relay?to=${path}`, {
      method: 'POST',
      credentials: reachable ? 'omit' : 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: account.email, ...body }),
    })
    const data = await answer.json().catch(() => null)
    if (answer.ok) return { data, error: null }
    if (answer.status === 429) return { data: null, error: { message: 'Too many tries. Wait a minute and try again' } }
    if (!MESSAGES[data?.code]) console.error('[login]', answer.status, data?.code)
    return { data: null, error: { message: MESSAGES[data?.code] ?? 'Login is not answering right now. Please try again' } }
  } catch {
    return { data: null, error: { message: 'Could not reach the login service. Check your internet and try again' } }
  }
}

/** Looks the person up on the allowed list first, then does the next step. */
async function withAccount(lookup: Promise<Answer>, next: () => Promise<Answer>): Promise<Answer> {
  const found = await lookup
  if (found.error) return found
  account = found.data as Account
  return next()
}

async function start(step: Promise<Answer>): Promise<Answer> {
  const done = await step
  me = null
  return done.error ? done : auth('session', { token: done.data?.token })
}

let me: Promise<{ data: { user: any } }> | null = null

const client = {
  from: (table: string) => new Query(table, run),
  auth: {
    /** Signed-out visitors are answered without a request. */
    getUser(): Promise<{ data: { user: any } }> {
      if (!document.cookie.includes('nova_signed_in=1')) return Promise.resolve({ data: { user: null } })
      me ??= fetch('/api/auth/me', { cache: 'no-store' }).then((r) => r.json()).catch(() => { me = null; return { data: { user: null } } })
      return me!
    },
    signUp: ({ password, confirmPassword: _, ...form }: Record<string, string>) => (async (): Promise<Answer> => {
      const found = await auth('sign-up', form)
      // More to fill in first: nothing was sent yet
      if (found.error || found.data.more) return found
      account = found.data as Account
      const done = await neonAuth('sign-up/email', { password, name: form.fullName })
      return done.error ? done : { data: { sentTo: account.email }, error: null }
    })(),
    verifySignUp: (code: string) => start(neonAuth('email-otp/verify-email', { otp: code.trim() })),
    signIn: (email: string, password: string) => start(withAccount(auth('account', { email }), () => neonAuth('sign-in/email', { password }))),
    signOut: () => { me = null; return auth('sign-out') },
    /** Off to Microsoft. It comes back to /login with a one-time verifier. */
    async microsoft(): Promise<Answer> {
      const found = await auth('microsoft')
      if (found.error) return found
      const blocked = { data: null, error: { message: 'Microsoft login did not open on your network', microsoftFailed: true } }
      if (!(await canReach(found.data.authUrl))) return blocked
      try {
        const answer = await fetch(`${found.data.authUrl}/sign-in/social`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ provider: 'microsoft', callbackURL: `${location.origin}/login`, errorCallbackURL: `${location.origin}/login?error=microsoft` }),
        })
        const data = await answer.json().catch(() => null)
        if (!answer.ok || !data?.url) return { data: null, error: { message: 'Microsoft login is not answering right now', microsoftFailed: true } }
        window.location.href = data.url
        return { data: null, error: null }
      } catch {
        return blocked
      }
    },
    /** Back from Microsoft: swaps the verifier for a session. */
    async finishMicrosoft(verifier: string): Promise<Answer> {
      const found = await auth('microsoft')
      if (found.error) return found
      try {
        const answer = await fetch(`${found.data.authUrl}/get-session?neon_auth_session_verifier=${encodeURIComponent(verifier)}`, { credentials: 'include', cache: 'no-store' })
        const token = (await answer.json().catch(() => null))?.session?.token
        if (!token) return { data: null, error: { message: 'That Microsoft login did not finish. Please try again', microsoftFailed: true } }
        me = null
        return auth('session', { token })
      } catch {
        return { data: null, error: { message: 'Could not reach the login service. Check your internet and try again', microsoftFailed: true } }
      }
    },
    pendingProfile: () => auth('pending'),
    finishProfile: (form: Record<string, string>) => auth('profile', form),
    sendResetCode: (email: string) => withAccount(auth('account', { email }), () => neonAuth('email-otp/send-verification-otp', { type: 'forget-password' })),
    checkResetCode: (code: string) => neonAuth('email-otp/check-verification-otp', { otp: code.trim(), type: 'forget-password' }),
    resetPassword: (code: string, password: string) => neonAuth('email-otp/reset-password', { otp: code.trim(), password }),
  },
  storage: {
    from: (bucket: string) => ({
      async upload(path: string, file: File) {
        const form = new FormData()
        form.set('file', file)
        try {
          const answer = await fetch(`/api/files/${bucket}/${path}`, { method: 'POST', body: form })
          if (answer.status === 413) return { error: { message: 'The image is over 4 MB. Please pick a smaller one' } }
          return (await answer.json()) as { error: { message: string } | null }
        } catch {
          return { error: { message: 'No connection. Check your internet and try again.' } }
        }
      },
      url: (path: string) => `/api/files/${bucket}/${path}`,
    }),
  },
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function createClient(): any {
  return process.env.NODE_ENV === 'development' && sampleSignedIn() ? createSampleClient() : client
}
