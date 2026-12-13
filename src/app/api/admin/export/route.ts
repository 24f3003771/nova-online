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
      const { data: regs, error } = await admin
        .from('registrations')
        .select('created_at, user_id, event_id, team_id')
        .order('created_at')
      if (error) throw error
      
      const userIds = new Set<string>()
      const eventIds = new Set<string>()
      const teamIds = new Set<string>()
      
      regs?.forEach((r: any) => {
        if (r.user_id) userIds.add(r.user_id)
        if (r.event_id) eventIds.add(r.event_id)
        if (r.team_id) teamIds.add(r.team_id)
      })

      const userMap: Record<string, any> = {}
      const eventMap: Record<string, any> = {}
      const teamMap: Record<string, any> = {}

      if (userIds.size > 0) {
        const { data } = await admin.from('users').select('id, full_name, email, phone, batch, city, state, zone, pincode').in('id', Array.from(userIds))
        data?.forEach((u: any) => userMap[u.id] = u)
      }
      if (eventIds.size > 0) {
        const { data } = await admin.from('events').select('id, title, participation_type').in('id', Array.from(eventIds))
        data?.forEach((e: any) => eventMap[e.id] = e)
      }
      if (teamIds.size > 0) {
        const { data } = await admin.from('teams').select('id, name, join_code').in('id', Array.from(teamIds))
        data?.forEach((t: any) => teamMap[t.id] = t)
      }

      exportData = (regs || []).map((r: any) => ({
        user_name: userMap[r.user_id]?.full_name || '',
        user_email: userMap[r.user_id]?.email || '',
        phone: userMap[r.user_id]?.phone || '',
        batch: userMap[r.user_id]?.batch || '',
        city: userMap[r.user_id]?.city || '',
        state: userMap[r.user_id]?.state || '',
        zone: userMap[r.user_id]?.zone || '',
        pincode: userMap[r.user_id]?.pincode || '',
        event_title: eventMap[r.event_id]?.title || '',
        participation_type: eventMap[r.event_id]?.participation_type || '',
        team_name: teamMap[r.team_id]?.name || '',
        team_code: teamMap[r.team_id]?.join_code || '',
        registered_at: r.created_at,
      }))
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
