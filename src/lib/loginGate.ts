import { sql } from './neon/sql'

/** The lowest level that may still log in while login is closed: the Nova team, who use the Control room. */
export const TEAM_LEVEL = 2

/**
 * Whether students may log in and register. An admin switches it under Admin, Allowed emails.
 * Closed, the login and register pages show no form and no Microsoft button, and the server refuses everyone below TEAM_LEVEL.
 */
export async function loginOpen(): Promise<boolean> {
  try {
    const [row] = await sql()`select login_open from public.site_settings`
    return row?.login_open !== false
  } catch {
    // The column is not there yet, or the database cannot be reached: keep the site as it was
    return true
  }
}
