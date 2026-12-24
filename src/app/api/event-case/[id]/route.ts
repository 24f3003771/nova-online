import { loadCase } from '@/lib/eventCase'
import { formatIST } from '@/lib/utils/dateUtils'

export const dynamic = 'force-dynamic'

const say = (text: string, status: number, headers: Record<string, string> = {}) => new Response(text, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', ...headers } })

/** The case of an event as a PDF, for anyone, from its time on. Vercel keeps it for five minutes, so many readers at once ask the database only once. */
export async function GET(_: Request, { params }: { params: { id: string } }) {
  try {
    const found = await loadCase(params.id)
    if (!found) return say('There is no case here.', 404)
    // A phone whose clock is ahead gets here early. The page asks again by itself when it is time.
    if (!found.pdf) return say(`The case opens on ${formatIST(found.opensAt, "d MMMM 'at' h:mm a")} IST. Keep this page open: the case comes up here by itself.`, 403, { Refresh: String(Math.min(Math.max(found.wait, 1), 3600)) })
    return new Response(new Uint8Array(found.pdf), { headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${found.fileName}"`,
      'Cache-Control': 'public, max-age=0, s-maxage=300, stale-while-revalidate=600',
    } })
  } catch (error: any) {
    console.error('[event case]', error?.message)
    return say('The case could not be opened. Please try again.', 500)
  }
}
