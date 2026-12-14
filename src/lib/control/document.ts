/**
 * The documentation of an event: its ten sections, the template, the AI prompt, and the splitter that turns one long
 * pasted text back into sections. Bodies are markdown. Nothing here touches the database or the screen.
 */

/** In the order people read them. `also` are other names a pasted heading may use. `start` is what an empty section opens with. */
export const SECTIONS = [
  { key: 'overview', title: 'Event Overview', also: ['overview', 'introduction', 'about the event'], start: '**Tagline:** TBD\n\n**Description:** TBD\n\n**Objective:** TBD\n\n**Event type:** TBD\n\n**Skills tested:** TBD' },
  { key: 'schedule', title: 'Event Schedule', also: ['schedule', 'date and time', 'timeline'], start: '- **Date:** TBD\n- **Time:** TBD\n- **Duration:** TBD\n- **Mode:** Online\n- **Platform:** TBD' },
  { key: 'participation', title: 'Participation Requirements', also: ['participation', 'eligibility', 'registration', 'eligibility and registration'], start: '**Eligibility:** TBD\n\n**Team composition:** TBD\n\n**Maximum participants:** TBD\n\n**Registration process:** TBD' },
  { key: 'structure', title: 'Event Structure & Execution', also: ['structure', 'event structure', 'format', 'event format', 'execution', 'rounds'], start: '**Number of rounds:** TBD\n\n### Round 1: TBD\n\n- **Description:** TBD\n- **Instructions:** TBD\n- **Duration:** TBD\n- **Submission requirements:** TBD\n\n### Final round and winner selection\n\nTBD' },
  { key: 'rules', title: 'Rules & Regulations', also: ['rules', 'regulations', 'event rules', 'rules and guidelines'], start: '1. TBD\n2. TBD\n3. TBD\n\n**Disqualification criteria:** TBD\n\n**Additional instructions:** TBD' },
  { key: 'judging', title: 'Judging & Evaluation Criteria', also: ['judging', 'judging criteria', 'evaluation', 'evaluation criteria', 'judging and evaluation'], start: '| Evaluation criteria | Marks |\n| --- | --- |\n| TBD | TBD |\n| TBD | TBD |\n| Total | 100 |\n\n**Judging method:** TBD\n\n**Tie-breaking criteria:** TBD' },
  { key: 'points', title: 'Points & Winner Declaration', also: ['points', 'points distribution', 'winner declaration', 'winners'], start: '**Winner selection:** TBD\n\n| Position | Points |\n| --- | --- |\n| Winner | TBD |\n| Runner-up | TBD |\n| Second runner-up | TBD |' },
  { key: 'online', title: 'Online Event Requirements', also: ['online requirements', 'technical requirements', 'platform'], start: '**Platform:** TBD\n\n**Technical requirements:**\n\n- TBD\n\n**Communication channel:** TBD\n\n**Technical difficulties:** TBD' },
  { key: 'resources', title: 'Resources & Requirements', also: ['resources', 'resources required'], start: '| Resource or requirement | Purpose | Availability |\n| --- | --- | --- |\n| TBD | TBD | TBD |' },
  { key: 'additional', title: 'Additional Information', also: ['additional', 'other information', 'miscellaneous', 'additional notes'], start: '**Pending decisions:** TBD\n\n**Other information:** TBD' },
] as const
export type SectionKey = (typeof SECTIONS)[number]['key']
/** Our own planning: what we still need and have not decided. Never part of the final document. */
export const INTERNAL_SECTIONS: SectionKey[] = ['resources', 'additional']
export const MAX_BODY = 30000

export const SECTION_STATUS = { empty: 'Empty', draft: 'Draft', ready: 'Ready' } as const
export type SectionStatus = keyof typeof SECTION_STATUS

export const isSection = (key: unknown): key is SectionKey => SECTIONS.some((s) => s.key === key)
export const sectionTitle = (key: SectionKey) => SECTIONS.find((s) => s.key === key)!.title

/** Where the work of a checklist task is written down. */
const TASK_SECTION: Record<string, SectionKey> = { slot: 'schedule', rules: 'rules', points: 'points', rubric: 'judging', screening: 'structure' }
export const sectionOfTask = (templateKey: string | null): SectionKey | null => (templateKey && TASK_SECTION[templateKey]) || null
/** Ready finishes these tasks by itself. The database does it (section_finishes_task). The rubric is finished by Judgement. */
export const FINISHES: Partial<Record<SectionKey, string>> = { schedule: 'slot', rules: 'rules' }

/** How many answers are still open. */
export const openAnswers = (body: string) => (body.match(/\bTBD\b/g) ?? []).length

// ───────── Text and tables ─────────

export type Block = { type: 'text'; text: string } | { type: 'table'; rows: string[][] }

const isDivider = (line: string) => line.includes('|') && /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(line)
const cells = (line: string) =>
  line.trim().replace(/^\|/, '').replace(/(^|[^\\])\|$/, '$1').split(/(?<!\\)\|/).map((cell) => cell.trim().replace(/\\\|/g, '|'))

export function toBlocks(body: string): Block[] {
  const lines = body.replace(/\r\n?/g, '\n').split('\n')
  const blocks: Block[] = []
  let text: string[] = []
  const flush = () => {
    const kept = text.join('\n').replace(/^\n+|\s+$/g, '')
    if (kept) blocks.push({ type: 'text', text: kept })
    text = []
  }
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].includes('|') || !isDivider(lines[i + 1] ?? '')) { text.push(lines[i]); continue }
    flush()
    const rows = [cells(lines[i])]
    for (i += 2; i < lines.length && lines[i].includes('|'); i++) rows.push(cells(lines[i]))
    i--
    const width = Math.max(...rows.map((row) => row.length))
    blocks.push({ type: 'table', rows: rows.map((row) => [...row, ...Array(width - row.length).fill('')]) })
  }
  flush()
  return blocks
}

export const tableText = (rows: string[][]) => {
  const line = (row: string[]) => `| ${row.map((cell) => cell.replace(/\s*\n\s*/g, ' ').trim().replace(/\|/g, '\\|')).join(' | ')} |`
  return [line(rows[0]), `|${' --- |'.repeat(rows[0].length)}`, ...rows.slice(1).map(line)].join('\n')
}
export const toBody = (blocks: Block[]) =>
  blocks.map((block) => (block.type === 'text' ? block.text.trim() : tableText(block.rows))).filter(Boolean).join('\n\n')

/** What a cell says, without bold, links and the like. */
export const plainCell = (cell: string) =>
  cell.replace(/<\/?(?:u|s|mark|strong|em)>/g, '').replace(/(?<!\\)\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/(?<!\\)(?:\*+|__)/g, '').replace(/\\([!-/:-@[-`{-~])/g, '$1').trim()

export const PLACES = ['Winner', 'Runner-up', 'Second runner-up'] as const
const isPlaces = (block: Block): block is Extract<Block, { type: 'table' }> => block.type === 'table' && PLACES.every((place, i) => plainCell(block.rows[i + 1]?.[0] ?? '') === place)
/** The points written in the table of the Points section, or null while one is missing. */
export function pointsFrom(body: string): number[] | null {
  const points = toBlocks(body).find(isPlaces)?.rows.slice(1, 4).map((row) => Number(plainCell(row[1] ?? ''))) ?? []
  return points.length === 3 && points.every((p) => Number.isInteger(p) && p > 0 && p <= 10000) ? points : null
}
/** The same text with these points in its table. */
export function withPoints(body: string, points: number[]) {
  const blocks = toBlocks(body)
  const rows = [['Position', 'Points'], ...PLACES.map((place, i) => [place, String(points[i])])]
  const at = blocks.findIndex(isPlaces)
  if (at < 0) return toBody([...blocks, { type: 'table', rows }])
  return toBody(blocks.map((block, i) => (i === at && block.type === 'table' ? { ...block, rows: block.rows.map((row, r) => (r >= 1 && r <= 3 ? [row[0], String(points[r - 1]), ...row.slice(2)] : row)) } : block)))
}

/** Tables copied from a web page or a Google Doc arrive with tabs between their cells. */
function tabsToTables(text: string) {
  const out: string[] = []
  const lines = text.split('\n')
  for (let i = 0; i < lines.length; i++) {
    let end = i
    while (end < lines.length && lines[end].trim().includes('\t')) end++
    if (end - i < 2) { out.push(lines[i]); continue }
    out.push('', ...toBody([{ type: 'table', rows: lines.slice(i, end).map((line) => line.trim().split('\t')) }]).split('\n'), '')
    i = end - 1
  }
  return out.join('\n')
}

// ───────── One long text, back into sections ─────────

const plain = (text: string) => text.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim()

function heading(line: string) {
  const [, hashes = '', rest] = line.match(/^\s{0,3}(#{1,6}(?=\s|\*|\d))?\s*(.*?)\s*#*\s*$/)!
  const bold = /^(\*\*|__).+(\*\*|__):?$/.test(rest)
  const bare = rest.replace(/\*\*|__/g, '').replace(/\\([.&)])/g, '$1').trim()
  const [, number, name] = bare.match(/^(?:section\s+)?(\d{1,2})\s*[.):–-]\s*(.+)$/i) ?? [null, '', bare]
  return { level: hashes.length, bold, number: Number(number) || 0, name: name.replace(/:$/, '').trim() }
}

function sectionOf(line: string): SectionKey | null {
  if (!line.trim() || line.length > 120) return null
  const { level, bold, number, name } = heading(line)
  const said = plain(name)
  const exact = SECTIONS.find((s) => plain(s.title) === said)
  if (exact) return exact.key
  // Shorter names also appear inside sections, so they only count on a big heading or with the right number.
  const loose = SECTIONS.find((s) => (s.also as readonly string[]).includes(said))
  if (!loose) return null
  return (level > 0 && level <= 2) || ((level > 0 || bold) && SECTIONS[number - 1] === loose) ? loose.key : null
}

export type Loose = { title: string; body: string; /** Whatever stood above the first section. Usually just the name of the event. */ intro: boolean }
export type Split = { sections: { key: SectionKey; body: string }[]; loose: Loose[] }

/** Every line that was pasted ends up in a section or in `loose`. Only divider lines and the section headings themselves go. */
export function splitDocument(pasted: string): Split {
  let text = pasted.replace(/\r\n?/g, '\n').replace(/ /g, ' ').trim()
  const fenced = text.match(/(?:^|\n)(`{3,})[a-z]*\n([\s\S]*)\n\1\s*(?:\n|$)/i)
  // The whole answer inside one code block, perhaps with a sentence around it.
  if (fenced && fenced[2].length > text.length * 0.7) text = text.replace(fenced[0], () => `\n${fenced[2]}\n`)
  text = tabsToTables(text)

  const parts: { key: SectionKey | null; title: string; intro: boolean; lines: string[] }[] = [{ key: null, title: '', intro: true, lines: [] }]
  let top = 0
  for (const line of text.split('\n')) {
    const key = sectionOf(line)
    if (key) {
      if (parts.length === 1) top = heading(line).level
      parts.push({ key, title: '', intro: false, lines: [] })
      continue
    }
    const { level, name } = heading(line)
    // A heading as big as the sections themselves, that is none of them.
    const stranger = parts.length > 1 && level > 0 && (level <= top || /^event heads? ?'?s?'? details$/i.test(name.replace(/[’‘]/g, "'"))) && !/^(final |semi|quarter)?[ -]?(round|winner)/i.test(name)
    if (stranger) parts.push({ key: null, title: name, intro: false, lines: [] })
    else parts[parts.length - 1].lines.push(line)
  }

  const sections: Split['sections'] = []
  const loose: Loose[] = []
  const found = parts.length > 1
  for (const part of parts) {
    const body = part.lines.filter((line) => !/^\s*([-*_]\s?){3,}$/.test(line)).join('\n').replace(/\n{3,}/g, '\n\n').replace(/^\n+|\s+$/g, '')
    if (!body && !part.title) continue
    if (!part.key) { loose.push({ title: part.title, body: part.title ? `### ${part.title}\n\n${body}`.trim() : body, intro: part.intro && found }); continue }
    const before = sections.find((s) => s.key === part.key)
    if (before) before.body = `${before.body}\n\n${body}`
    else sections.push({ key: part.key, body })
  }
  return { sections: sections.filter((s) => s.body), loose }
}

// ───────── Template and prompt ─────────

/** The document as one text. Empty sections come out as the template. Pasting it back gives the same sections. */
export const documentText = (bodies: Partial<Record<SectionKey, string>>) =>
  SECTIONS.map((s, i) => `## ${i + 1}. ${s.title}\n\n${bodies[s.key] || s.start}`).join('\n\n')

export const aiPrompt = (event: string, heads: string[]) => `You are arranging the documentation of one event of NOVA '26, an online student fest.

Event: ${event}
Event heads: ${heads.join(' and ') || 'TBD'}

Put my notes at the end of this message into the format below.

1. Keep all ten headings exactly as they are, with their numbers and in this order. Use "##" only for these ten headings, and "###" for anything smaller.
2. Keep every fact and every rule from my notes. Do not shorten the rules.
3. Do not make anything up. Where my notes do not say something, write TBD.
4. Keep the tables as markdown tables. Add or remove rows as needed. Marks add up to the total.
5. Anything that fits nowhere goes under "10. Additional Information". List what is still undecided under "Pending decisions".
6. Leave out judges' scores and entry codes.
7. Answer with the document only, inside one markdown code block.

FORMAT

${documentText({})}

MY NOTES

[Paste your rules, notes or old document here]
`
