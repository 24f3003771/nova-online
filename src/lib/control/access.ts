/**
 * Who may see and change what in the control room. Every page and every action asks here.
 * BBA(DBE) Outreach has no access: the President takes decisions to them outside the site.
 * The database gives visitors no access to these tables at all.
 */
import type { SectionKey } from './document'
import type { Crew, Department, Doc, Level, Post, Task } from './types'

/**
 * The role on the website (Users page) comes first, the team list second:
 * 5 runs the website. 4 is the President, the Vice Presidents and the head of Judgement, with the rest of the admin pages.
 * 3 heads an event. 2 is everyone else on the team: they read, do their own work and, with "Edit", their team's.
 * 2 and 3 get nothing in /admin outside the control room.
 */
export const neededLevel = (who: Pick<Crew, 'department' | 'post'>, headsAnEvent: boolean) =>
  who.post === 'president' || who.post === 'vp' || (who.department === 'judgement' && who.post === 'head') ? 4 : headsAnEvent ? 3 : 2

export type Access = {
  /** The role on the website, 2 to 5. */
  site: number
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

/** What the team list says, cut down to what the role on the website allows. */
export const within = (a: Access): Access => ({
  ...a, level: a.level === 'manage' && a.site < 4 ? 'edit' : a.level, judging: a.judging && a.site >= 4, heads: a.site >= 3 ? a.heads : [],
})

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
 * and only the President, the Vice Presidents, the super admins and level 4 people given "judging"
 * on the team page (such as the IIMB Outreach team) read them. Scores never belong here.
 */
const RUBRICS: SectionKey[] = ['judging', 'points']
export const canEditRubrics = (a: Access) => a.site >= 4 && a.department === 'judgement' && a.post === 'head'
export const canSeeRubrics = (a: Access) => a.site >= 4 && (canEditRubrics(a) || a.post === 'president' || a.post === 'vp' || a.superAdmin || seesJudging(a))

/** The outside judges with their phone numbers, and their marks. Whoever sees the rubrics keeps this list, but never the Prize Wing. */
export const canKeepJudges = (a: Access) => a.department !== 'prize' && canSeeRubrics(a)
/** Judgement locks a result, and one of these approves it. So no result goes out on the word of one person. */
export const canApproveResult = (a: Access) => a.site >= 4 && a.department !== 'prize' && (a.post === 'president' || a.post === 'vp')

/** Picks the winners of any event under Admin > Events, also of the judged ones. The other admins only pick those without judges. */
export const canPickAnyWinner = (a: Access) => a.superAdmin || canEditRubrics(a)

/** Everyone on the team reads the other sections. The event's heads and the Events team write them. */
export const canSeeSection = (a: Access, section: SectionKey) => !RUBRICS.includes(section) || canSeeRubrics(a)
export const canEditSection = (a: Access, event_id: string, section: SectionKey) =>
  RUBRICS.includes(section) ? canEditRubrics(a) : isFull(a) || (a.site >= 3 && runsTeam(a, 'events')) || headsEvent(a, { department: 'events', event_id })

export const canSetHeads = (a: Access) => isFull(a) || (a.site >= 3 && runsTeam(a, 'events'))

type Person = Pick<Crew, 'department' | 'post' | 'access' | 'judging'>
/**
 * Heads look after their own assistants and members. Everyone else is up to people with "manage".
 * Someone with the judging switch can only be changed by someone who has it too: otherwise a manager could put
 * their own email on that person and walk in. The first one is set by a manager, while nobody has it (`first`).
 * A super admin may too: somebody has to write down the first emails, and that person hands out the roles anyway.
 */
export const canManageCrew = (a: Access, who: Person, first = false) => {
  if (who.judging && !seesJudging(a) && !(isFull(a) && (first || a.superAdmin))) return false
  return isFull(a) || (a.site >= 3 && runsTeam(a, who.department) && (a.post === 'head' || a.post === 'vp') && who.access !== 'manage' && (who.post === 'assistant' || who.post === 'member'))
}

/** The database refuses these too. */
export const badPermissions = (who: Person) =>
  who.department === 'prize' && who.judging ? 'The Prize Wing can never see judging'
    : who.department === 'prize' && who.access === 'manage' ? 'The Prize Wing cannot have "Manage", because that opens judging too'
      : null

/**
 * The IPL Auction desk: the player ratings and the money every franchise has left. Only the super admins and the heads of
 * the IPL Auction run it, never the teams that bid. Add people here when the event heads name them.
 */
export const AUCTION_EVENT = 'IPL Auction'
export const canRunAuction = (a: Access, events: { id: string; title: string }[]) =>
  a.department !== 'prize' && (a.superAdmin || events.some((e) => e.title === AUCTION_EVENT && a.heads.includes(e.id)))

export const AD_WAR_EVENT = 'Ad War'
/** The Ad War draw of absurd products: the heads of Ad War, and everyone from level 4 up. */
export const canRunAdWar = (a: Access, events: { id: string; title: string }[]) =>
  a.site >= 4 || events.some((e) => e.title === AD_WAR_EVENT && a.heads.includes(e.id))

export const FEUD_EVENT = 'Reverse Feud'
/** The Reverse Feud board and its answers: the heads of Reverse Feud, and everyone from level 4 up. */
export const canRunFeud = (a: Access, events: { id: string; title: string }[]) =>
  a.site >= 4 || events.some((e) => e.title === FEUD_EVENT && a.heads.includes(e.id))

/** The lists from the Zonal Representatives: only the website admins put them in. The demo on localhost may try it. */
export const canEnterRoster = (a: Access, demo: boolean) => a.superAdmin || demo
/**
 * People below level 4 who also read who signed up: the Interest page with its downloads, and what the ZRs have filled in.
 * By their id in the team list. They see the zone codes, to hand them out. New codes and Populate Data stay with the Super Admins.
 */
const SIGNUP_READERS = ['9985bade-efdb-4cd1-bfa7-da5e5714ccce'] // Hasini
export const canReadSignups = (a: Access) => a.crewId !== null && SIGNUP_READERS.includes(a.crewId)
/** Submission slots, the shortlist and what came in: the heads of the event and those who run the whole control room. */
export const canRunEntries = (a: Access, eventId: string) => a.superAdmin || isFull(a) || a.heads.includes(eventId)
