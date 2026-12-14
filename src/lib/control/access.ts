/**
 * Who may see and change what in the control room. Every page and every action asks here.
 * BBA(DBE) Outreach has no access: the President takes decisions to them outside the site.
 * The database gives visitors no access to these tables at all.
 */
import type { SectionKey } from './document'
import type { Crew, Department, Doc, Level, Post, Task } from './types'

export type Access = {
  crewId: string | null
  name: string
  department: Department | null
  post: Post | null
  level: Level
  judging: boolean
  /** Runs the website. Counts as "manage", so that somebody can set the control room up. */
  superAdmin: boolean
  /** Events this person heads. */
  heads: string[]
}

/** The firewall: the Prize Wing never reaches anything that belongs to Judgement, whatever else the person is. */
const isWalledOff = (a: Access, department: Department) => a.department === 'prize' && department === 'judgement'

export const isFull = (a: Access) => a.department !== 'prize' && (a.level === 'manage' || a.superAdmin)
export const seesJudging = (a: Access) => a.department !== 'prize' && a.judging
/** Runs a team. */
export const isLead = (a: Access) => !!a.department && a.level !== 'view'
const runsTeam = (a: Access, department: Department) => isLead(a) && a.department === department

type Place = { department: Department; event_id: string | null }
const headsEvent = (a: Access, place: Place) => place.department === 'events' && !!place.event_id && a.heads.includes(place.event_id)
const isMine = (a: Access, row: { owner_id: string | null }) => !!a.crewId && row.owner_id === a.crewId

export const canSeeTask = (a: Access, t: Pick<Task, 'department'>) => !isWalledOff(a, t.department)
/** Create, edit, assign and delete. Event heads run the event work of their own event, whatever their level. */
export const canManageTask = (a: Access, t: Place) => canSeeTask(a, t) && (isFull(a) || runsTeam(a, t.department) || headsEvent(a, t))
/** Say how far it is. */
export const canWorkTask = (a: Access, t: Place & Pick<Task, 'owner_id'>) => canSeeTask(a, t) && (isMine(a, t) || canManageTask(a, t))

export const canSeeDoc = (a: Access, d: Pick<Doc, 'department' | 'judging_only'>) => !isWalledOff(a, d.department) && (!d.judging_only || seesJudging(a))
export const canManageDoc = (a: Access, d: Place & Pick<Doc, 'judging_only' | 'owner_id'>) =>
  canSeeDoc(a, d) && (isFull(a) || runsTeam(a, d.department) || headsEvent(a, d) || isMine(a, d))

/**
 * The judging criteria and the points of every event. Only the head of Judgement writes them,
 * and only the President, the Vice Presidents and the super admins read them. Scores never belong here.
 */
const RUBRICS: SectionKey[] = ['judging', 'points']
export const canEditRubrics = (a: Access) => a.department === 'judgement' && a.post === 'head'
export const canSeeRubrics = (a: Access) => canEditRubrics(a) || a.post === 'president' || a.post === 'vp' || a.superAdmin

/** The outside judges with their phone numbers. Whoever sees the rubrics keeps this list, but never the Prize Wing. */
export const canKeepJudges = (a: Access) => a.department !== 'prize' && canSeeRubrics(a)

/** Everyone on the team reads the other sections. The event's heads and the Events team write them. */
export const canSeeSection = (a: Access, section: SectionKey) => !RUBRICS.includes(section) || canSeeRubrics(a)
export const canEditSection = (a: Access, event_id: string, section: SectionKey) =>
  RUBRICS.includes(section) ? canEditRubrics(a) : isFull(a) || runsTeam(a, 'events') || headsEvent(a, { department: 'events', event_id })

export const canSetHeads = (a: Access) => isFull(a) || runsTeam(a, 'events')

type Person = Pick<Crew, 'department' | 'post' | 'access' | 'judging'>
/**
 * Heads look after their own assistants and members. Everyone else is up to people with "manage".
 * Someone with the judging switch can only be changed by someone who has it too: otherwise a manager could put
 * their own email on that person and walk in. The first one is set by a manager, while nobody has it (`first`).
 */
export const canManageCrew = (a: Access, who: Person, first = false) => {
  if (who.judging && !seesJudging(a) && !(first && isFull(a))) return false
  return isFull(a) || (runsTeam(a, who.department) && (a.post === 'head' || a.post === 'vp') && who.access !== 'manage' && (who.post === 'assistant' || who.post === 'member'))
}

/** The database refuses these too. */
export const badPermissions = (who: Person) =>
  who.department === 'prize' && who.judging ? 'The Prize Wing can never see judging'
    : who.department === 'prize' && who.access === 'manage' ? 'The Prize Wing cannot have "Manage", because that opens judging too'
      : null
