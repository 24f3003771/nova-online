import type { Department } from './types'

export const FEST_START = '2026-12-26'

type Line = { key: string; title: string; department: Department; daysBefore: number; judged?: boolean }

/** Every event needs these. `judged` lines are only for events with external judges, or only for those without. */
const LINES: Line[] = [
  { key: 'slot', title: 'Fix the date, time and format', department: 'events', daysBefore: 10 },
  { key: 'rules', title: 'Write the rules', department: 'events', daysBefore: 9 },
  { key: 'points', title: 'Decide how points are counted', department: 'events', daysBefore: 8, judged: false },
  { key: 'screening', title: 'Write the first-level screening criteria', department: 'events', daysBefore: 8, judged: true },
  { key: 'script', title: 'Write the host script', department: 'events', daysBefore: 4 },
  { key: 'rubric', title: 'Finalise the judging rubric', department: 'judgement', daysBefore: 7, judged: true },
  { key: 'judges', title: 'Confirm the external judges', department: 'judgement', daysBefore: 6, judged: true },
  { key: 'sheet', title: 'Set up the score sheet', department: 'judgement', daysBefore: 4 },
  { key: 'open', title: 'Open registration on the website', department: 'operations', daysBefore: 9 },
  { key: 'link', title: 'Make the live meeting link', department: 'operations', daysBefore: 3 },
  { key: 'dry-run', title: 'Do a practice run', department: 'operations', daysBefore: 2 },
  { key: 'poster', title: 'Design the event poster', department: 'social', daysBefore: 9 },
  { key: 'zones', title: 'Share the event with all zones', department: 'comms', daysBefore: 8 },
  { key: 'prize', title: 'Confirm the prizes', department: 'prize', daysBefore: 5 },
]

export const daysFrom = (date: string, days: number) => {
  const day = new Date(`${date}T00:00:00Z`)
  day.setUTCDate(day.getUTCDate() + days)
  return day.toISOString().slice(0, 10)
}

/** The checklist of one event, due in time for the first day of the fest. Nothing is due before `today`. */
export const checklistFor = (judged: boolean, today: string) =>
  LINES.filter((line) => line.judged === undefined || line.judged === judged).map(({ key, title, department, daysBefore }) => {
    const due = daysFrom(FEST_START, -daysBefore)
    return { template_key: key, title, department, due: due < today ? today : due }
  })
