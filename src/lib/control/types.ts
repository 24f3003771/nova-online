import type { SectionKey, SectionStatus } from './document'

export const DEPARTMENTS = {
  command: 'Command',
  website: 'Website',
  events: 'Events',
  operations: 'Operations',
  comms: 'Comms & Reporting',
  judgement: 'Judgement',
  social: 'Social Media + Design',
  prize: 'Prize Wing',
} as const
export type Department = keyof typeof DEPARTMENTS

export const POSTS = { president: 'President', vp: 'Vice President', head: 'Head', assistant: 'Assistant', member: 'Member' } as const
export type Post = keyof typeof POSTS

export const LEVELS = { view: 'View', edit: 'Edit', manage: 'Manage' } as const
export type Level = keyof typeof LEVELS
export const LEVEL_HELP: Record<Level, string> = {
  view: 'Sees everything except judging. Updates their own tasks, and the event work of an event they head.',
  edit: 'Runs their own team: its tasks and its documents.',
  manage: 'Runs every team, the people and their permissions.',
}
/** What a new person starts with. */
export const usualLevel = (post: Post): Level => (post === 'president' ? 'manage' : post === 'member' ? 'view' : 'edit')

/** Three, and no dates: the team asked for work that is not tied to a day. */
export const STATUSES = { todo: 'Pending', doing: 'Ongoing', done: 'Completed' } as const
export type Status = keyof typeof STATUSES

/** Every save names the `version` it started from, so nobody writes over somebody else without knowing. */
type Kept = { id: string; version: number; updated_by: string | null; deleted_at: string | null }
export type Crew = Kept & { full_name: string; email: string | null; batch: string | null; department: Department; post: Post; access: Level; judging: boolean; note?: string | null }
export type EventHead = { id: string; version: number; event_id: string; crew_id: string | null; slot: 1 | 2 }
export type Task = Kept & {
  title: string; details: string | null; department: Department; event_id: string | null; owner_id: string | null
  status: Status; template_key: string | null
}
export type Doc = Kept & {
  title: string; url: string; department: Department; event_id: string | null; owner_id: string | null
  status: 'draft' | 'ready'; judging_only: boolean
}
export const JUDGE_STATUS = { ask: 'To ask', asked: 'Asked', confirmed: 'Confirmed', declined: 'Said no' } as const
export type JudgeStatus = keyof typeof JUDGE_STATUS
export type Judge = Kept & { event_id: string; full_name: string; about: string | null; email: string | null; phone: string | null; status: JudgeStatus }
export type FestEvent = { id: string; title: string; event_date: string | null; end_date: string | null; start_time: string | null; end_time: string | null; deadline: string | null; rank_points: number[]; judges_needed: number; is_active: boolean }
export type HistoryRow = {
  id: number; at: string; who: string | null; kind: 'crew' | 'event_heads' | 'tasks' | 'documents' | 'event_sections' | 'judges' | 'judging_rounds'; row_id: string
  action: 'added' | 'changed' | 'deleted' | 'restored'; title: string; changes: Record<string, [unknown, unknown]>; judging_only: boolean
}

/** One section of an event's documentation, without its text. A section nobody has touched has no row. */
export type Section = { id: string; version: number; event_id: string; section: SectionKey; status: SectionStatus; updated_by: string | null; updated_at: string }
/** The same with its text. `version` is 0 while nobody has touched it. */
export type SectionView = { key: SectionKey; version: number; body: string; status: SectionStatus; by: string | null; at: string | null; canEdit: boolean }

/** What a page gets: the row, the names to show, and what this person may do with it. */
export type TaskView = Task & { owner: string | null; event: string | null; canWork: boolean; canManage: boolean; canOpenSection: boolean }
export type DocView = Doc & { owner: string | null; event: string | null; canManage: boolean }
export type Choices = {
  crew: { id: string; name: string; department: Department }[]
  events: { id: string; title: string }[]
  /** Departments this person may add something to. */
  departments: Department[]
}
