/**
 * The site's database, from the browser. Same chain as on the server, sent through /api/db and answered
 * with whatever the signed-in person is allowed to see (neon/schema.sql, "What app_user may touch").
 */
import { Query, type QueryResult, type Runner } from './query'
import { createSampleClient, sampleSignedIn } from './sampleData'

type Answer = { data: any; error: { message: string } | null }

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

const MESSAGES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: 'That email and password do not match',
  INVALID_OTP: 'That code is not right. Check the latest email',
  OTP_EXPIRED: 'That code has expired. Go back and ask for a new one',
  TOO_MANY_ATTEMPTS: 'Too many tries. Go back and ask for a new code',
  EMAIL_NOT_VERIFIED: 'Your registration was not finished. Please register again to get a new code',
  PASSWORD_TOO_SHORT: 'Password must be at least 8 characters',
  PASSWORD_TOO_LONG: 'That password is too long',
}

type Account = { gmail: string; authUrl: string }
let account: Account | null = null

/** Passwords and emailed codes go straight to Neon Auth, so each person has their own limit on tries. */
async function neonAuth(path: string, body: Record<string, unknown>): Promise<Answer> {
  if (!account) return { data: null, error: { message: 'This page is out of date. Please start again' } }
  try {
    const answer = await fetch(`${account.authUrl}/${path}`, {
      method: 'POST',
      credentials: 'omit',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: account.gmail, ...body }),
    })
    const data = await answer.json().catch(() => null)
    if (answer.ok) return { data, error: null }
    if (answer.status === 429) return { data: null, error: { message: 'Too many tries. Wait a minute and try again' } }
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
    signUp: ({ password, confirmPassword: _, ...form }: Record<string, string>) => withAccount(auth('sign-up', form), async () => {
      const done = await neonAuth('sign-up/email', { password, name: form.fullName })
      return done.error ? done : { data: { sentTo: account!.gmail }, error: null }
    }),
    verifySignUp: (code: string) => start(neonAuth('email-otp/verify-email', { otp: code.trim() })),
    signIn: (email: string, password: string) => start(withAccount(auth('account', { email }), () => neonAuth('sign-in/email', { password }))),
    signOut: () => { me = null; return auth('sign-out') },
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
