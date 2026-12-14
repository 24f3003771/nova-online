import crypto from 'node:crypto'
import { codeEmail, type CodeEmail } from '@/lib/mail/codeEmail'
import { sql } from '@/lib/neon/sql'
import { isIimbEmail } from '@/lib/utils/iimb'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * Neon Auth calls this whenever it has a code to deliver, and we send it in our own design through Resend.
 * Switched on in Neon under Settings, Better Auth, Webhooks, event send.otp. While it is on Neon sends nothing
 * itself, and it does not tell the student if this fails, so failures are logged here.
 */
let keys: { list: any[]; at: number } = { list: [], at: 0 }
async function publicKey(kid: string) {
  const find = () => keys.list.find((key) => key.kid === kid)
  if (!find() && Date.now() - keys.at > 10_000) {
    const answer = await fetch(`${process.env.NEON_AUTH_URL}/.well-known/jwks.json`, { cache: 'no-store' })
    keys = { list: (await answer.json()).keys ?? [], at: Date.now() }
  }
  return find()
}

/** Only Neon can sign these. Without this check anyone could send mail in our name. */
async function isFromNeon(body: string, headers: Headers) {
  const read = (name: string) => headers.get(`neon-better-auth-${name}`) ?? ''
  const [head, middle, signature] = read('signature').split('.')
  const time = read('timestamp')
  if (!head || middle !== '' || !signature || !(Math.abs(Date.now() - Number(time)) < 5 * 60_000)) return false
  const jwk = await publicKey(read('signature-kid'))
  if (!jwk || jwk.kty !== 'OKP') return false
  const b64 = (text: string) => Buffer.from(text, 'utf8').toString('base64url')
  return crypto.verify(null, Buffer.from(`${head}.${b64(`${time}.${b64(body)}`)}`), crypto.createPublicKey({ key: jwk, format: 'jwk' }), Buffer.from(signature, 'base64url'))
}

export async function POST(request: Request) {
  const raw = await request.text()
  if (!(await isFromNeon(raw, request.headers).catch(() => false))) return new Response('Not allowed', { status: 401 })

  const event = JSON.parse(raw)
  const { otp_type: kind, otp_code: code, expires_at: expires } = event.event_data ?? {}
  const to = String(event.user?.email ?? '').toLowerCase()
  // Neon's login address is public, so anyone can ask it for codes. Mail only goes to people on the allowed list, and,
  // while registration is open, to people who have just filled in the form.
  if (event.event_type !== 'send.otp' || !['email-verification', 'forget-password'].includes(kind) || !/^\d{4,8}$/.test(code) || !isIimbEmail(to)) return new Response(null, { status: 204 })
  const [allowed] = await sql()`select 1 from public.allowed_emails where email = ${to}
    union all select 1 from public.signups, public.site_settings where email = ${to} and not allowed_list_only`
  if (!allowed) return new Response(null, { status: 204 })

  const minutes = Math.max(1, Math.round((new Date(expires).getTime() - Date.now()) / 60_000)) || 5
  const mail = codeEmail({ kind: kind as CodeEmail['kind'], code, name: event.user?.name, minutes })
  const answer = await fetch(`${process.env.RESEND_BASE_URL || 'https://api.resend.com'}/emails`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
      // Neon tries again if we are slow. The same event is only ever sent once.
      'Idempotency-Key': String(event.event_id),
    },
    body: JSON.stringify({ from: process.env.MAIL_FROM || 'Nova Online <nova@dbeos.in>', to: [to], reply_to: 'nova.unplugged26@gmail.com', ...mail }),
    cache: 'no-store',
  }).catch(() => null)
  if (answer?.ok) return new Response(null, { status: 204 })
  console.error('[mail] not sent:', answer?.status ?? 'no answer', (await answer?.text().catch(() => ''))?.slice(0, 200))
  return new Response('Not sent', { status: 502 })
}
