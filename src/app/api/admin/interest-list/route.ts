import { NextRequest, NextResponse } from 'next/server'
import { makeInterestBook, type InterestPerson } from '@/lib/interestExcel'
import { getMe, isDemo } from '@/lib/neon/server'
import { sql } from '@/lib/neon/sql'
import { BATCHES, isZone, ZONES, zoneName } from '@/lib/zones'

export const dynamic = 'force-dynamic'

/** The interest list as Excel, a sheet for each event. Can be cut down to one event, zone or batch. */
export async function GET(request: NextRequest) {
  const me = await getMe()
  if (!isDemo() && (!me || me.roleLevel < 4)) return NextResponse.json({ error: 'Only the admins can download this' }, { status: 403 })
  const ask = (key: string) => request.nextUrl.searchParams.get(key) ?? ''
  const event = ask('event'), zone = ask('zone'), batch = ask('batch')
  if ((event && !/^[0-9a-f-]{36}$/.test(event)) || (zone && !isZone(zone)) || (batch && !(BATCHES as readonly string[]).includes(batch))) {
    return NextResponse.json({ error: 'There is no such list' }, { status: 400 })
  }
  const db = sql()
  const [events, people] = await Promise.all([
    db`select id, title from public.events where not open_entry and (${event} = '' or id::text = ${event}) order by event_date nulls last, start_time nulls last, title`,
    db`select i.event_id, i.full_name, i.email, i.phone, i.zone, i.batch, i.created_at from public.interests i join public.events e on e.id = i.event_id
      where not e.open_entry and (${event} = '' or i.event_id::text = ${event}) and (${zone} = '' or i.zone = ${zone}) and (${batch} = '' or i.batch = ${batch})
      order by array_position(${[...ZONES]}::text[], i.zone), i.batch, e.event_date nulls last, e.start_time nulls last, e.title, i.created_at`,
  ])
  if (!events.length) return NextResponse.json({ error: 'That event takes no list' }, { status: 404 })

  const file = await makeInterestBook(events as { id: string; title: string }[], people as InterestPerson[])
  const name = `Interest - ${[zone ? zoneName(zone) : 'All zones', batch, event ? events[0].title : 'All events'].filter(Boolean).join(' - ')}.xlsx`
  return new NextResponse(new Uint8Array(file), {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${name.replace(/[^\w .-]/g, '')}"; filename*=UTF-8''${encodeURIComponent(name)}`,
      'Cache-Control': 'no-store',
    },
  })
}
