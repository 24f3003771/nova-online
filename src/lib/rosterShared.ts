/** The parts of the lists and submissions that the browser may use too. Reading the database is in roster.ts. */
export type FieldType = 'link' | 'github' | 'text' | 'long' | 'number'
export type Field = { key: string; label: string; type: FieldType; required: boolean; private: boolean; help: string }
export type Slot = { id: string; event_id: string; title: string; instructions: string; opens_at: string; closes_at: string; round: number; fields: Field[] }
export type Member = { id: string; email: string; full_name: string; phone: string; batch: string; leader: boolean; details: Record<string, string> }
export type Entry = { id: string; event_id: string; name: string; zone: string; round: number; members: Member[] }
export type Mine = { entry: Entry; slots: (Slot & { submission: Submission | null })[] }
export type Submission = { slot_id: string; entry_id: string; answers: Record<string, string>; submitted_by: string; submitted_at: string }

/** On localhost, the demo student is this person on the lists. */
export const DEMO_EMAIL = 'demo.student@iimb.ac.in'

export const FIELD_TYPES: Record<FieldType, string> = { link: 'Link', github: 'GitHub link', text: 'Short text', long: 'Long text', number: 'Number' }

/** open: can be handed in now. soon: not yet. closed: the time is over. */
export const slotState = (slot: Pick<Slot, 'opens_at' | 'closes_at'>, now = Date.now()) =>
  now < new Date(slot.opens_at).getTime() ? 'soon' : now > new Date(slot.closes_at).getTime() ? 'closed' : 'open'

/** Checks one answer against its field. Returns the clean value, or the reason it is refused. */
export function checkAnswer(field: Field, raw: unknown): { value: string } | { error: string } {
  const value = String(raw ?? '').trim()
  if (!value) return field.required ? { error: `${field.label} is needed` } : { value: '' }
  switch (field.type) {
    case 'link':
      return /^https:\/\/\S{3,}$/.test(value) && value.length <= 500 ? { value } : { error: `${field.label} must be a link that starts with https://` }
    case 'github':
      return /^https:\/\/(www\.)?github\.com\/[\w.-]+\/[\w.-]+\/?\S*$/.test(value) && value.length <= 300 ? { value } : { error: `${field.label} must be a GitHub repository link, like https://github.com/name/project` }
    case 'number': {
      // People write ₹9,85,000 or 9 85 000: keep only the number
      const plain = value.replace(/[₹,\s]|^rs\.?/gi, '')
      return /^-?\d+(\.\d+)?$/.test(plain) && plain.length <= 20 ? { value: plain } : { error: `${field.label} must be a number, like 985000` }
    }
    case 'text':
      return value.length <= 300 ? { value } : { error: `${field.label} can be at most 300 characters` }
    case 'long':
      return value.length <= 3000 ? { value } : { error: `${field.label} can be at most 3000 characters` }
  }
}
