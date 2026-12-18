import { NextRequest, NextResponse } from 'next/server'
import { getMe, isDemo } from '@/lib/neon/server'
import { sql } from '@/lib/neon/sql'
import { makeTemplate } from '@/lib/rosterExcel'

export const dynamic = 'force-dynamic'

/** The Excel format of one event's list, to send to the Zonal Representatives. */
export async function GET(request: NextRequest) {
  const me = await getMe()
  if (!isDemo() && (!me || me.roleLevel < 4)) return NextResponse.json({ error: 'Only the admins can download this' }, { status: 403 })
  const id = request.nextUrl.searchParams.get('event') ?? ''
  if (!/^[0-9a-f-]{36}$/.test(id)) return NextResponse.json({ error: 'Which event?' }, { status: 400 })
  const [event] = await sql()`select title, participation_type, team_size_min, team_size_max, teams_per_zone, list_columns from public.events where id = ${id} and not open_entry`
  if (!event) return NextResponse.json({ error: 'That event takes no list' }, { status: 404 })
  const file = await makeTemplate(event as any)
  const name = `${event.title} - ZR list.xlsx`
  return new NextResponse(new Uint8Array(file), {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${name.replace(/[^\w .-]/g, '')}"; filename*=UTF-8''${encodeURIComponent(name)}`,
      'Cache-Control': 'no-store',
    },
  })
}
