import 'server-only'
import ExcelJS from 'exceljs'
import { formatIST } from '@/lib/utils/dateUtils'
import { zoneName } from '@/lib/zones'
import { phoneText } from '@/lib/interest'

export type InterestPerson = { event_id: string; full_name: string; email: string; phone: string; zone: string; batch: string; created_at: Date }

/** Excel takes at most 31 letters for a sheet, without : \ / ? * [ ]. "Casomania I: Unacademy" → "Casomania I" */
const sheetName = (title: string) => title.split(':')[0].replace(/[\\/?*[\]]/g, ' ').replace(/^'+|'+$/g, '').trim().slice(0, 31).trim()

/** Who would like to take part: one sheet with everyone, then a sheet for each event. */
export async function makeInterestBook(events: { id: string; title: string }[], people: InterestPerson[]): Promise<Buffer> {
  const book = new ExcelJS.Workbook()
  book.creator = 'Nova Online 26'

  const add = (name: string, list: InterestPerson[], withEvent: boolean) => {
    const sheet = book.addWorksheet(name, { views: [{ state: 'frozen', ySplit: 1 }] })
    sheet.columns = [
      ...(withEvent ? [{ header: 'Event', key: 'event', width: 34 }] : []),
      { header: 'Zone', key: 'zone', width: 16 }, { header: 'Batch', key: 'batch', width: 11 }, { header: 'Name', key: 'name', width: 28 },
      { header: 'Email', key: 'email', width: 36 }, { header: 'WhatsApp', key: 'phone', width: 20, style: { numFmt: '@' } }, { header: 'Sent', key: 'sent', width: 18 },
    ]
    const top = sheet.getRow(1)
    top.font = { bold: true, color: { argb: 'FFFFFFFF' } }
    top.height = 20
    top.eachCell((cell) => { cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD6336C' } } })
    for (const p of list) {
      sheet.addRow({ event: titleOf.get(p.event_id), zone: zoneName(p.zone), batch: p.batch, name: p.full_name, email: p.email, phone: phoneText(p.phone), sent: formatIST(p.created_at.toISOString(), 'd MMM, h:mm a') })
    }
    if (list.length) sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: list.length + 1, column: sheet.columns.length } }
    else sheet.addRow(['Nobody yet'])
  }

  const titleOf = new Map(events.map((e) => [e.id, e.title]))
  if (events.length > 1) add('All events', people, true)
  const used = new Set(['all events'])
  for (const event of events) {
    const base = sheetName(event.title) || 'Event'
    let name = base
    for (let n = 2; used.has(name.toLowerCase()); n++) name = `${base.slice(0, 27)} ${n}`
    used.add(name.toLowerCase())
    add(name, people.filter((p) => p.event_id === event.id), false)
  }
  return Buffer.from(await book.xlsx.writeBuffer())
}
