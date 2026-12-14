import { TeamList, type CrewView } from '@/components/control/TeamList'
import { canManageCrew, isFull, neededLevel, seesJudging } from '@/lib/control/access'
import { loadControl } from '@/lib/control/data'
import { DEPARTMENTS, LEVELS, POSTS, type Crew, type Department, type Level, type Post } from '@/lib/control/types'
import { createAdminClient } from '@/lib/neon/server'

const ROLES: Record<number, string> = { 2: 'volunteer', 3: 'oc_team', 4: 'admin' }

/** Why someone on the list could not open the control room today, by email. */
async function loginProblems(emails: string[]) {
  const level = new Map<string, number>()
  if (emails.length) {
    const { data } = await (await createAdminClient()).from('users').select('email, user_roles(permissions_level)').in('email', emails)
    for (const user of data ?? []) level.set(user.email, user.user_roles?.permissions_level ?? 1)
  }
  return ({ email }: Crew, needed: number) => {
    if (!email) return 'No email yet, so they cannot get in'
    if (!level.has(email)) return 'Has not registered on the website yet'
    const has = level.get(email)!
    return has < needed ? `Has Level ${has}, needs Level ${needed} (${ROLES[needed]}). A super admin sets it under Users` : null
  }
}

export default async function ControlTeamPage() {
  const loaded = await loadControl()
  if ('reason' in loaded) return null
  const { access, demo, crew, heads, tasks, events } = loaded.control

  const managed = crew.filter((c) => canManageCrew(access, c))
  const problem = demo ? () => null : await loginProblems(managed.flatMap((c) => c.email ?? []))
  const title = new Map(events.map((e) => [e.id, e.title]))
  const view: CrewView[] = crew.map((c) => {
    const canManage = managed.includes(c)
    return {
      ...c,
      canManage,
      email: canManage ? c.email : null,
      login: canManage ? problem(c, neededLevel(c, heads.some((h) => h.crew_id === c.id))) : null,
      open: tasks.filter((t) => t.owner_id === c.id && t.status !== 'done').length,
      heads: heads.filter((h) => h.crew_id === c.id).map((h) => title.get(h.event_id) ?? '').filter(Boolean),
    }
  })
  const posts = (Object.keys(POSTS) as Post[]).filter((post) => (Object.keys(DEPARTMENTS) as Department[]).some((department) => canManageCrew(access, { department, post, access: 'view', judging: false })))
  const departments = (Object.keys(DEPARTMENTS) as Department[]).filter((department) => canManageCrew(access, { department, post: 'member', access: 'view', judging: false }))
  const levels = (Object.keys(LEVELS) as Level[]).filter((level) => level !== 'manage' || isFull(access))
  const mayGiveJudging = seesJudging(access) || (isFull(access) && (access.superAdmin || !crew.some((c) => c.judging)))
  return <TeamList crew={view} departments={departments} posts={posts} levels={levels} mayGiveJudging={mayGiveJudging} />
}
