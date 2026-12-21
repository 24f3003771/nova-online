import { eventSpan } from '@/lib/utils/dateUtils'

type CoverEvent = {
  venue?: string | null; participation_type?: string | null; team_size_min?: number | null; team_size_max?: number | null; open_entry?: boolean | null
  event_date?: string | null; end_date?: string | null; start_time?: string | null; end_time?: string | null
}

/** When, Where and Entry for the cover of an event's printed sheet. */
export function coverFacts(event: CoverEvent): { label: string; value: string }[] {
  const { team_size_min: min, team_size_max: max } = event
  const size = min && max ? (min === max ? `${min}` : `${min} to ${max}`) : ''
  const entry = event.open_entry ? 'Open to all' : event.participation_type === 'team' ? `Teams${size ? ` of ${size}` : ''}` : event.participation_type ? 'Individual' : ''
  return [
    { label: 'When', value: eventSpan(event) },
    { label: 'Where', value: event.venue ?? '' },
    { label: 'Entry', value: entry },
  ].filter((f) => f.value)
}

/** The tagline written in the overview, for the line under the title. */
export const taglineOf = (overview?: string | null) => overview?.match(/\*\*Tagline:\*\*\s*(.+)/)?.[1]?.trim() ?? null
