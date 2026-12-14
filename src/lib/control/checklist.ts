import type { Department } from './types'

type Line = { key: string; title: string; department: Department; judged?: boolean }

/** Every event needs these. `judged` lines are only for events with external judges, or only for those without. */
const LINES: Line[] = [
  { key: 'slot', title: 'Fix the date, time and format', department: 'events' },
  { key: 'rules', title: 'Write the rules', department: 'events' },
  { key: 'points', title: 'Decide how points are counted', department: 'judgement', judged: false },
  { key: 'screening', title: 'Write the first-level screening criteria', department: 'events', judged: true },
  { key: 'script', title: 'Write the host script', department: 'events' },
  { key: 'rubric', title: 'Finalise the judging rubric', department: 'judgement', judged: true },
  { key: 'judges', title: 'Confirm the external judges', department: 'judgement', judged: true },
  { key: 'sheet', title: 'Set up the score sheet', department: 'judgement' },
  { key: 'open', title: 'Open registration on the website', department: 'operations' },
  { key: 'link', title: 'Make the live meeting link', department: 'operations' },
  { key: 'dry-run', title: 'Do a practice run', department: 'operations' },
  { key: 'poster', title: 'Design the event poster', department: 'social' },
  { key: 'zones', title: 'Share the event with all zones', department: 'comms' },
  { key: 'prize', title: 'Confirm the prizes', department: 'prize' },
]

/** The order the work usually goes in. */
export const CHECKLIST_ORDER = LINES.map((line) => line.key)

export const checklistFor = (judged: boolean) =>
  LINES.filter((line) => line.judged === undefined || line.judged === judged).map(({ key, title, department }) => ({ template_key: key, title, department }))
