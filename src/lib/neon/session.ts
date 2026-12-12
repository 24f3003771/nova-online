import { sql } from './sql'

export const SESSION_COOKIE = 'nova_session'
/** Readable by the browser: lets a signed-out visitor skip asking the server who they are. */
export const SIGNED_IN_COOKIE = 'nova_signed_in'
export const SESSION_DAYS = 7

export type Me = { id: string; email: string; full_name: string; roleLevel: number; paymentStatus: string }

/** Who this session token belongs to. `email` is the Gmail they log in with. */
export async function findSession(token: string | undefined): Promise<Me | null> {
  if (!token) return null
  const rows = await sql().query(
    `select u.id, a.email, u.full_name, r.permissions_level as "roleLevel", u.payment_status as "paymentStatus"
       from neon_auth.session s
       join neon_auth."user" a on a.id = s."userId"
       join public.users u on u.id = a.id
       join public.user_roles r on r.id = u.role_id
      where s.token = $1 and s."expiresAt" > now() and a."emailVerified" and not coalesce(a.banned, false)`,
    [token],
  )
  return (rows[0] as Me | undefined) ?? null
}
