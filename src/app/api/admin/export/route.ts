import { sql } from '@/lib/neon/sql'
import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient, getMe } from '@/lib/neon/server'
import { getLeaderboard } from '@/lib/leaderboard'
import { rankName } from '@/lib/ranks'
import { zoneName } from '@/lib/zones'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    // 1. Verify caller has admin permissions (Level 4+)
    const me = await getMe()
    if (!me || me.roleLevel < 4) {
      return NextResponse.json({ error: 'Unauthorized. Requires Admin access.' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type')

    if (!type || !['users', 'registrations', 'allowed_users', 'leaderboard'].includes(type)) {
      return NextResponse.json({ error: 'Invalid export type.' }, { status: 400 })
    }

    const admin = await createAdminClient()

    let exportData: any[] = []

    if (type === 'users') {
      const { data, error } = await admin
        .from('users')
        .select('full_name, email, phone, batch, city, state, zone, pincode, created_at')
        .order('created_at')
      if (error) throw error
      exportData = data || []
    } 
    else if (type === 'registrations') {
      // Everyone on the ZR lists, one row a person
      exportData = (await sql()`select m.full_name as user_name, m.email as user_email, m.phone, m.batch, n.zone, v.title as event_title, v.participation_type,
          case when v.participation_type = 'team' then n.name else '' end as team_name, case when m.leader then 'Yes' else '' end as leader, n.round,
          case when u.id is null then 'No' else 'Yes' end as has_account, n.created_at::text as added_at
        from public.entry_members m join public.entries n on n.id = m.entry_id join public.events v on v.id = n.event_id
        left join public.users u on lower(u.email) = m.email
        order by v.title, n.zone, n.name, m.leader desc, m.full_name`) as any[]
    } 
    else if (type === 'allowed_users') {
      const { data: allowedUsers, error } = await admin
        .from('allowed_emails')
        .select('email, created_at, users!added_by(full_name)')
        .order('created_at')
      if (error) throw error

      exportData = (allowedUsers || []).map((u: any) => ({
        email: u.email || '',
        added_by_name: (u.users as any)?.full_name || 'Admin',
        created_at: u.created_at,
      }))
    }

    else if (type === 'leaderboard') {
      const { zones } = await getLeaderboard()
      exportData = zones.flatMap((zone) => zone.wins.map((win) => ({
        zone: zoneName(zone.zone), zone_total: zone.points, event: win.eventTitle, rank: rankName(win.rank), points: win.points,
        winner: win.name, type: win.isTeam ? 'Team' : 'Individual', batch: win.batch || '',
      })))
    }

    return NextResponse.json({ data: exportData })

  } catch (err: any) {
    console.error(`Export API Error (${request.url}):`, err)
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 })
  }
}
