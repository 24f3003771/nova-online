import { formatInTimeZone } from 'date-fns-tz'

const TZ = 'Asia/Kolkata'

/**
 * Formats a given date string or Date object directly into Indian Standard Time (Asia/Kolkata).
 * Prevents Vercel server components from defaulting to UTC format.
 */
export function formatIST(date: string | Date | null | undefined, fmt: string = 'PPp', fallback: string = 'Unknown Date'): string {
  if (!date) return fallback
  
  try {
    return formatInTimeZone(new Date(date), TZ, fmt)
  } catch (error) {
    console.error('Date formatting error:', error)
    return fallback
  }
}

/** '2026-01-31' + '10:30:00' → 'Sat 31 Jan, 10:30 am'. Returns '' when there is no date. */
export function eventWhen(date?: string | null, time?: string | null): string {
  if (!date) return ''
  const day = new Date(`${date.slice(0, 10)}T00:00:00`)
  const label = Number.isNaN(day.getTime()) ? date : day.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
  return [label, clock(time)].filter(Boolean).join(', ')
}

/** The whole stretch: 'Sat 26 Dec, 2:00 pm to 4:30 pm', or 'Sat 26 Dec, 6:00 pm to Sun 27 Dec, 6:00 pm' over more days. */
export function eventSpan(event: { event_date?: string | null; end_date?: string | null; start_time?: string | null; end_time?: string | null }): string {
  const start = eventWhen(event.event_date, event.start_time)
  if (!start) return ''
  if (event.end_date) return `${start} to ${eventWhen(event.end_date, event.end_time)}`
  return event.start_time && event.end_time ? `${start} to ${clock(event.end_time)}` : start
}

export function clock(time?: string | null): string {
  const [h, m] = (time || '').split(':').map(Number)
  if (Number.isNaN(h) || m === undefined || Number.isNaN(m)) return time || ''
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`
}
