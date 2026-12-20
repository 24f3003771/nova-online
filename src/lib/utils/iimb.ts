/** Only addresses that end in exactly @iimb.ac.in (or @iimbx.iimb.ac.in, for the Outreach team) may register or log in. The database checks this too.
 * One outside address is let in on purpose: the site owner's admin mailbox (neon/changes/2026-12-20-site-admin-email.sql). */
export const SITE_ADMIN_EMAIL = 'admin@dbeos.in'
export const isIimbEmail = (email: string) => {
  const address = email.trim().toLowerCase()
  return address === SITE_ADMIN_EMAIL || /^[^@\s]+@(iimbx\.)?iimb\.ac\.in$/.test(address)
}
