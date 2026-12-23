import { NextResponse } from 'next/server'
import { loadEventDetails } from '@/lib/eventDetails'

export const dynamic = 'force-dynamic'

/** The details of an event for anyone, without the names and emails of the heads. Vercel keeps the answer for a minute, for everyone. */
export async function GET(_: Request, { params }: { params: { id: string } }) {
  try {
    const found = await loadEventDetails(params.id)
    if (!found) return NextResponse.json({ error: 'There is no such event' }, { status: 404 })
    return NextResponse.json({ heads: [], sections: found.sections }, { headers: { 'Cache-Control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } })
  } catch (error: any) {
    console.error('[event details]', error?.message)
    return NextResponse.json({ error: 'Please try again' }, { status: 500 })
  }
}
