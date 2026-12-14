import { toBlocks } from './document'

/** How marks become a result. No database here, so the same rules count on the server and on the screen. */
export type Criterion = [name: string, marks: number]
export type Mark = number | null
export type Entry = { id: string; number: number; name: string; members: string[] }
export type JudgeMarks = { judgeId: string; judge: string; submitted: boolean; rows: Record<string, { marks: Mark[]; knows: boolean; complete: boolean }> }
export type Ranked = { entry: Entry; place: number; average: number | null; heaviest: number | null; totals: (number | 'knows' | null)[] }

export const entryCode = (number: number) => `E${String(number).padStart(2, '0')}`

/** The criteria from the table in the Judging section, or null if its marks do not add up. */
export function criteriaFrom(body: string): Criterion[] | null {
  const table = toBlocks(body).find((block) => block.type === 'table')
  if (table?.type !== 'table') return null
  const rows = table.rows.slice(1).filter((row) => row[0]).map((row): Criterion => [row[0].replace(/\*\*/g, ''), Number(row[1]?.replace(/\*\*/g, ''))])
  const total = rows.find(([name]) => /^total$/i.test(name))
  const criteria = rows.filter((row) => row !== total)
  if (!criteria.length || criteria.length > 12 || criteria.some(([, marks]) => !Number.isInteger(marks) || marks < 1 || marks > 100)) return null
  if (total && total[1] !== criteria.reduce((sum, [, marks]) => sum + marks, 0)) return null
  return criteria
}

const mean = (numbers: number[]) => (numbers.length ? numbers.reduce((a, b) => a + b, 0) / numbers.length : null)
const same = (a: number | null, b: number | null) => a !== null && b !== null && Math.abs(a - b) < 1e-9

/** The average of the judges who sent their marks and do not know the team. A tie goes to the heaviest criterion. */
export function rank(criteria: Criterion[], entries: Entry[], judges: JudgeMarks[]): Ranked[] {
  const heavy = criteria.reduce((best, [, marks], i) => (marks > criteria[best][1] ? i : best), 0)
  const rows = entries.map((entry) => {
    const given = judges.map((judge) => (judge.submitted ? judge.rows[entry.id] : undefined))
    const counted = given.filter((row) => row?.complete && !row.knows).map((row) => row!.marks as number[])
    return {
      entry, place: 0, average: mean(counted.map((marks) => marks.reduce((a, b) => a + b, 0))), heaviest: mean(counted.map((marks) => marks[heavy])),
      totals: given.map((row) => (!row ? null : row.knows ? 'knows' as const : (row.marks as number[]).reduce((a, b) => a + b, 0))),
    }
  })
  rows.sort((a, b) => (same(a.average, b.average) ? 0 : (b.average ?? -1) - (a.average ?? -1)) || (same(a.heaviest, b.heaviest) ? 0 : (b.heaviest ?? -1) - (a.heaviest ?? -1)) || a.entry.number - b.entry.number)
  rows.forEach((row, i) => { row.place = i > 0 && same(rows[i - 1].average, row.average) && same(rows[i - 1].heaviest, row.heaviest) ? rows[i - 1].place : i + 1 })
  return rows
}

/** Why the result cannot be locked yet, or null. `places` is how many places get points. */
export function notReady(ranked: Ranked[], judges: JudgeMarks[], places: number): string | null {
  const waiting = judges.filter((j) => !j.submitted)
  if (judges.length < 2) return 'At least two confirmed judges are needed'
  if (waiting.length) return `Still waiting for ${waiting.map((j) => j.judge).join(', ')}`
  const thin = ranked.find((r) => r.totals.filter((t) => typeof t === 'number').length < 2)
  if (thin) return `${thin.entry.name} has marks from fewer than two judges. Add another judge for this event`
  const tie = ranked.find((r, i) => i > 0 && r.place <= places && r.place === ranked[i - 1].place)
  if (tie) return `${ranked.filter((r) => r.place === tie.place).map((r) => r.entry.name).join(' and ')} are exactly level for a place that gets points. Ask a judge to look again`
  return null
}

/** A file that opens in Excel. Text that looks like a formula stays text. */
export const csv = (rows: (string | number | null)[][]) =>
  '﻿' + rows.map((row) => row.map((cell) => `"${String(typeof cell === 'string' && /^[=+\-@\t\r]/.test(cell) ? `'${cell}` : cell ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n')
