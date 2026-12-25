import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { ZrAdmin, type ZrRow } from '@/components/zr/ZrAdmin'
import { canEnterRoster, canReadSignups } from '@/lib/control/access'
import { loadControl } from '@/lib/control/data'
import { sql } from '@/lib/neon/sql'
import { loadSignups, type FormRow } from '@/lib/outsideSignups'
import { listEvents, savedLists } from '@/lib/zr'
import { zrInsights } from '@/lib/zrInsights'
import { checkEvents, checkTeams, cleanTeams } from '@/lib/zrShared'
import { SITE_URL } from '@/lib/site'
import { ZONES } from '@/lib/zones'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'ZR lists | Admin' }

/** What each ZR has filled in. New codes and Populate Data are only for a Super Admin. The codes show to nobody else but the readers in control/access: a code opens the whole zone. */
export default async function ZrListsPage() {
  const loaded = await loadControl()
  if ('reason' in loaded) redirect('/admin')
  const { access, demo } = loaded.control
  const manage = canEnterRoster(access, demo)
  if (!manage && !canReadSignups(access)) redirect('/admin')
  const [events, lists, codes, interest] = await Promise.all([listEvents(), savedLists(), sql()`select zone, code from public.zr_codes`,
    sql()`select event_id, full_name, email, phone, zone, batch from public.interests order by created_at`.then((form) => loadSignups(form as FormRow[]))])
  const rows: ZrRow[] = lists.flatMap((l) => {
    const event = events.find((e) => e.id === l.event_id)
    if (!event) return []
    const teams = cleanTeams(l.teams, event)
    const others = lists.filter((o) => o.zone === l.zone && o.event_id !== l.event_id).map((o) => ({ title: events.find((e) => e.id === o.event_id)?.title ?? '', teams: o.teams })).filter((o) => o.title)
    return [{ event_id: l.event_id, zone: l.zone, teams, saved_at: l.saved_at, added: l.populated_version === l.version, before: l.populated_version !== null, problems: [...checkTeams(teams, event), ...checkEvents(teams, others)] }]
  })
  return <ZrAdmin insights={zrInsights(rows, events, interest.lines)} manage={manage} events={events} rows={rows} codes={ZONES.map((zone) => ({ zone, code: (codes.find((c) => c.zone === zone)?.code as string) ?? null }))} link={new URL('/zr', SITE_URL).toString()} />
}
