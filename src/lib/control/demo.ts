import 'server-only'
import { checklistFor } from './checklist'
import { PROPOSALS, proposedEvent, proposedSections } from './proposals'
import { usualLevel, type Crew, type Department, type Doc, type EventHead, type Post, type Status, type Task } from './types'

/**
 * Sample team, events, tasks and documents for "Demo logins" on localhost. The names follow the team plan and the
 * event documentation. How far each task is, and every document link, is made up.
 */
const fresh = { version: 1, updated_by: null, deleted_at: null }
const person = (id: string, full_name: string, batch: string | null, department: Department, post: Post): Crew =>
  ({ ...fresh, id, full_name, email: null, batch, department, post, access: usualLevel(post), judging: department === 'judgement' || post === 'president' })

const CREW: Crew[] = [
  person('harsh', 'Harsh Makhija', null, 'command', 'president'),
  person('ojj', 'Ojj Gehani', 'Batch 3', 'prize', 'vp'),
  person('atharv', 'Atharv Shukla', 'Batch 2', 'social', 'vp'),
  person('arshabh', 'Arshabh', null, 'social', 'head'),
  person('shailasri', 'Shailasri', null, 'events', 'head'),
  person('anmol', 'Anmol', 'Batch 2', 'events', 'assistant'),
  person('pranav', 'Pranav', 'Batch 1', 'operations', 'head'),
  person('hasini', 'Hasini', null, 'comms', 'head'),
  person('satwik', 'Satwik', 'Batch 3', 'judgement', 'head'),
  person('madhwendra', 'Madhwendra Shukla', 'Batch 2', 'events', 'member'),
  person('sarthak', 'Sarthak', 'Batch 1', 'events', 'member'),
  person('ayush', 'Ayush Akbari', 'Batch 2', 'events', 'member'),
  person('ayush-b3', 'Ayush (B3)', 'Batch 3', 'events', 'member'),
  person('lakshita', 'Lakshita', 'Batch 3', 'events', 'member'),
  person('udit', 'Udit', 'Batch 3', 'events', 'member'),
]

const EVENTS: { id: string; title: string; judged: boolean; heads: string[] }[] = [
  { id: 'debate', title: 'British Parliamentary Debate', judged: true, heads: ['shailasri', 'anmol'] },
  { id: 'big-bull', title: 'Big Bull', judged: false, heads: ['madhwendra', 'sarthak'] },
  { id: 'ipl', title: 'IPL Auction', judged: false, heads: ['sarthak'] },
  { id: 'ad-war', title: 'Ad War', judged: true, heads: ['ayush', 'ayush-b3'] },
  { id: 'reverse-feud', title: 'Reverse Feud', judged: false, heads: ['shailasri', 'lakshita'] },
  { id: 'case', title: 'Case Competition', judged: true, heads: ['anmol', 'udit'] },
  { id: 'esports', title: 'Esports', judged: false, heads: [] },
  { id: 'venture-vault', title: 'Venture Vault', judged: true, heads: ['satwik', 'pranav'] },
  { id: 'hackathon', title: 'Hackathon', judged: true, heads: ['madhwendra', 'anmol'] },
]

const planOf = (title: string) => PROPOSALS.find((plan) => plan.title === title)!

const HEAD_OF: Partial<Record<Department, string>> = { judgement: 'satwik', operations: 'pranav', social: 'arshabh', comms: 'hasini', prize: 'ojj' }

export function seedDemo(today: string) {
  const db = (globalThis as any).__NOVA_SAMPLE_DB__
  if (!db || db.crew) return

  const tasks: Task[] = []
  const add = (task: Partial<Task> & Pick<Task, 'title' | 'department'>) =>
    tasks.push({ id: `task-${tasks.length + 1}`, details: null, event_id: null, owner_id: null, due: null, status: 'todo', stuck_reason: null, template_key: null, ...fresh, ...task })

  EVENTS.forEach((event, i) => checklistFor(event.judged, today).forEach((line, j) => {
    const status: Status = !event.heads.length ? 'todo' : j < i % 4 ? 'done' : j === i % 4 ? 'doing' : 'todo'
    add({ ...line, event_id: event.id, owner_id: line.department === 'events' ? event.heads[0] ?? null : HEAD_OF[line.department] ?? null, status })
  }))
  const judges = tasks.find((t) => t.event_id === 'case' && t.template_key === 'judges')
  if (judges) Object.assign(judges, { status: 'stuck', stuck_reason: 'Waiting for a company to say yes' })

  add({ title: 'Submit the fest plan to Outreach', department: 'command', owner_id: 'harsh', due: '2026-12-13', status: 'doing' })
  add({ title: 'Get the Case Competition prize approved by Outreach', department: 'command', event_id: 'case', owner_id: 'harsh', due: '2026-12-16' })
  add({ title: 'Choose the Prize Head', department: 'prize', owner_id: 'ojj', due: '2026-12-15' })
  add({ title: 'Choose the Design Co-Head', department: 'social', owner_id: 'atharv', due: '2026-12-15' })
  add({ title: 'Decide how a shared win splits the prize', department: 'prize', owner_id: 'ojj', due: '2026-12-17' })
  add({ title: 'Make the posting calendar', department: 'social', owner_id: 'arshabh', due: '2026-12-16', status: 'doing' })
  add({ title: 'Choose which Google account owns the master score sheet', department: 'judgement', owner_id: 'satwik', due: '2026-12-16' })
  add({ title: 'List the main contact of every zone', department: 'comms', owner_id: 'hasini', due: '2026-12-15' })

  const doc = (id: string, title: string, department: Department, event_id: string | null, owner_id: string, status: Doc['status'], judging_only = false): Doc =>
    ({ id, title, url: 'https://drive.google.com/', department, event_id, owner_id, status, judging_only, ...fresh })
  db.crew = CREW.map((c) => ({ ...c }))
  db.event_heads = EVENTS.flatMap((event) => event.heads.map((crew_id, i): EventHead => ({ id: `${event.id}-${i + 1}`, version: 1, event_id: event.id, crew_id, slot: (i + 1) as 1 | 2 })))
  db.tasks = tasks
  db.documents = [
    doc('doc-1', 'Debate rules', 'events', 'debate', 'shailasri', 'draft'),
    doc('doc-2', 'Ad War rules', 'events', 'ad-war', 'ayush', 'ready'),
    doc('doc-3', 'Debate rubric', 'judgement', 'debate', 'satwik', 'draft'),
    doc('doc-4', 'Debate score sheet', 'judgement', 'debate', 'satwik', 'draft', true),
    doc('doc-5', 'Poster template', 'social', null, 'arshabh', 'ready'),
    doc('doc-6', 'Master schedule', 'operations', null, 'pranav', 'draft'),
    doc('doc-7', 'Prize list', 'prize', null, 'ojj', 'draft'),
  ]
  db.event_sections = EVENTS.flatMap((event) => Object.entries(proposedSections(planOf(event.title))).map(([section, body]) =>
    ({ id: `${event.id}-${section}`, version: 1, event_id: event.id, section, status: 'draft', body, updated_by: 'Sample', updated_at: new Date().toISOString() })))
  // Hidden from students, like a real event before it is announced.
  db.events.push(...EVENTS.map(({ id, title }) => ({
    id, title, banner_url: null, category_id: null, rulebook_url: null, organizer_name: null, organizer_contact: null, group_join_link: null,
    is_submission_based: false, is_active: false, created_by: null, created_at: new Date().toISOString(), ...proposedEvent(planOf(title)),
  })))
}
