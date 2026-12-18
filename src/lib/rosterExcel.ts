import 'server-only'
import ExcelJS from 'exceljs'
import { BATCHES, ZONES, zoneName } from '@/lib/zones'

export type ListEvent = {
  title: string; participation_type: string; team_size_min: number | null; team_size_max: number | null
  teams_per_zone: number | null; list_columns: string[]
}

const ROWS = 500
const PINK = 'FFD6336C'

/** The headings of the list of an event, in order. The importer reads these same words. */
export function listHeadings(event: ListEvent) {
  const team = event.participation_type === 'team'
  return ['Zone', ...(team ? ['Team'] : []), 'Name', 'Email', 'Phone', 'Batch', ...(team ? ['Leader'] : []), ...event.list_columns]
}

/** The Excel file a ZR fills in for one event: the list, with dropdowns, and a sheet that says how to fill it. */
export async function makeTemplate(event: ListEvent): Promise<Buffer> {
  const team = event.participation_type === 'team'
  const book = new ExcelJS.Workbook()
  book.creator = 'Nova Online 26'

  const sheet = book.addWorksheet('List', { views: [{ state: 'frozen', ySplit: 1 }] })
  const heads = listHeadings(event)
  sheet.columns = heads.map((h) => ({ header: h, key: h, width: h === 'Email' ? 32 : h === 'Name' || h === 'Team' ? 24 : h === 'Zone' ? 16 : 14 }))
  const top = sheet.getRow(1)
  top.font = { bold: true, color: { argb: 'FFFFFFFF' } }
  top.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PINK } }
  top.height = 20

  const col = (h: string) => heads.indexOf(h) + 1
  const letter = (h: string) => sheet.getColumn(col(h)).letter
  const list = (values: string[]) => ({ type: 'list' as const, allowBlank: true, formulae: [`"${values.join(',')}"`], showErrorMessage: true })
  for (let r = 2; r <= ROWS + 1; r++) {
    sheet.getCell(r, col('Zone')).dataValidation = { ...list(ZONES.map(zoneName)), errorTitle: 'Zone', error: 'Choose a zone from the list' }
    sheet.getCell(r, col('Batch')).dataValidation = { ...list([...BATCHES]), errorTitle: 'Batch', error: 'Choose a batch from the list' }
    sheet.getCell(r, col('Email')).dataValidation = {
      type: 'custom', allowBlank: true, showErrorMessage: true, errorTitle: 'Email', error: 'Use the IIMB email, ending in @iimb.ac.in',
      formulae: [`ISNUMBER(SEARCH("@iimb.ac.in",${letter('Email')}${r}))`],
    }
    if (team) sheet.getCell(r, col('Leader')).dataValidation = { ...list(['Yes']), errorTitle: 'Leader', error: 'Write Yes for the leader, or leave it empty' }
  }
  // Phone numbers stay as written, without Excel turning them into 9.8E+09
  sheet.getColumn(col('Phone')).numFmt = '@'

  const size = !team ? '' : event.team_size_min && event.team_size_max && event.team_size_min !== event.team_size_max
    ? `${event.team_size_min} to ${event.team_size_max} people` : `${event.team_size_max ?? event.team_size_min ?? 'any number of'} people`
  const how = book.addWorksheet('How to fill')
  how.getColumn(1).width = 110
  const lines: [string, boolean?][] = [
    [`${event.title}: list from the Zonal Representative`, true],
    [''],
    ['Fill the sheet "List". One row for each person. Do not change the heading row.'],
    ...(team ? [
      [`This is a team event. Each team has ${size}. Write the same team name on the row of every member.`] as [string],
      ['Write Yes in the Leader column for one person in each team. If nobody has Yes, the first person is the leader.'] as [string],
    ] : [['This is an individual event: each row is one participant.'] as [string]]),
    ...(event.teams_per_zone ? [[`Each zone sends at most ${event.teams_per_zone} ${team ? (event.teams_per_zone === 1 ? 'team' : 'teams') : 'people'}.`] as [string]] : []),
    ['Zone and Batch: pick from the dropdown. Email: the IIMB email only (ending in @iimb.ac.in), because that is how the person logs in.'],
    ['A person can be in only one team of an event.'],
    ...event.list_columns.map((c) => [`${c}: needed for every person.`] as [string]),
    [''],
    ['Example', true],
    [listHeadings(event).join('  |  ')],
    [['North Zone 1', ...(team ? ['Bulls'] : []), 'Riya Sharma', 'riya.sharma26@iimb.ac.in', '98xxxxxxxx', 'Batch 3', ...(team ? ['Yes'] : []), ...event.list_columns.map(() => '…')].join('  |  ')],
    [''],
    ['When it is filled, send the file back to the organisers. They check it and put it on the Nova website, where each person sees their team after logging in.'],
  ]
  lines.forEach(([text, bold], i) => {
    const cell = how.getCell(i + 1, 1)
    cell.value = text
    cell.alignment = { wrapText: true, vertical: 'top' }
    if (bold) cell.font = { bold: true, size: i === 0 ? 14 : 11, color: i === 0 ? { argb: PINK } : undefined }
  })

  return Buffer.from(await book.xlsx.writeBuffer())
}

/** Reads a filled Excel file into the same tab-separated text that a paste gives. */
export async function readTemplate(data: ArrayBuffer): Promise<string> {
  const book = new ExcelJS.Workbook()
  await book.xlsx.load(data)
  const hasZone = (s: ExcelJS.Worksheet) => (s.getRow(1).values as any[]).some((v) => String(v?.text ?? v ?? '').trim().toLowerCase() === 'zone')
  const sheet = book.getWorksheet('List') ?? book.worksheets.find(hasZone) ?? book.worksheets[0]
  if (!sheet) return ''
  const width = sheet.getRow(1).cellCount
  const lines: string[] = []
  sheet.eachRow({ includeEmpty: false }, (row) => {
    const cells = Array.from({ length: width }, (_, i) => String(row.getCell(i + 1).text ?? '').replace(/[\t\r\n]+/g, ' ').trim())
    if (cells.some(Boolean)) lines.push(cells.join('\t'))
  })
  return lines.join('\n')
}
