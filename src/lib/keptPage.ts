/**
 * The public pages are kept for a minute and shared by all visitors, which saves most of the server time on Vercel.
 * When the database does not answer while such a page is made again, this throws, so visitors keep the last good page.
 * Only while the site is being built is there no older page to keep: then it returns the fallback.
 */
export function orKeepLastPage<T>(error: { message: string }, fallback: T): T {
  if (process.env.NEXT_PHASE !== 'phase-production-build') throw new Error(error.message)
  console.error('[kept page]', error.message)
  return fallback
}
