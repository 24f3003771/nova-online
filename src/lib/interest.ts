import { BATCHES, isZone } from '@/lib/zones'

/** False closes the form for every event. The ZRs still have until the deadline of the event for their lists. */
export const INTEREST_OPEN: boolean = false

/** The checks of the "Express your interest" form. The browser and the server both use them. */
export type InterestForm = { name: string; email: string; phone: string; zone: string; batch: string }
export type InterestErrors = Partial<Record<keyof InterestForm, string>>

/** Letters of any script, at least two, with spaces, dots, hyphens and apostrophes */
const NAME = new RegExp("^\\p{L}[\\p{M}\\s.'’-]*\\p{L}[\\p{L}\\p{M}\\s.'’-]*$", 'u')

/** Turns the ways people write a number into one: +919812345678. Null when it cannot be a real mobile number. */
export function readPhone(raw: string): string | null {
  const typed = raw.trim()
  if (!/^\+?[\d\s().-]+$/.test(typed)) return null
  let digits = typed.replace(/\D/g, '')
  let abroad = typed.startsWith('+')
  if (!abroad && digits.startsWith('00')) { abroad = true; digits = digits.slice(2) }
  if (!abroad) {
    if (digits.length === 11 && digits[0] === '0') digits = digits.slice(1)
    if (digits.length === 10) digits = `91${digits}`
    if (!/^91\d{10,11}$/.test(digits)) return null
  }
  if (/^910\d{10}$/.test(digits)) digits = `91${digits.slice(3)}` // +91 098…
  // An Indian mobile number has ten digits and starts with 6, 7, 8 or 9
  const real = digits.startsWith('91') ? /^91[6-9]\d{9}$/.test(digits) && !/^91(\d)\1{9}$/.test(digits) : /^[1-9]\d{7,14}$/.test(digits) && !/^(\d)\1+$/.test(digits)
  return real ? `+${digits}` : null
}

/** '+919812345678' → '+91 98123 45678' */
export const phoneText = (phone: string) => phone.replace(/^(\+91)(\d{5})(\d{5})$/, '$1 $2 $3').replace(/^(\+\d{3})(\d+)$/, '$1 $2')

export function checkInterest(raw: Partial<Record<keyof InterestForm, unknown>>): { value: InterestForm } | { errors: InterestErrors } {
  const text = (key: keyof InterestForm) => String(raw?.[key] ?? '').slice(0, 300).replace(/\s+/g, ' ').trim()
  const name = text('name'), email = text('email').toLowerCase(), typed = text('phone'), zone = text('zone'), batch = text('batch')
  const phone = typed ? readPhone(typed) : ''
  const errors: InterestErrors = {}
  if (!name) errors.name = 'Write your full name'
  else if (name.length > 80 || !NAME.test(name)) errors.name = 'Write your name with letters only'
  if (!email) errors.email = 'Write your IIMB email'
  else if (email.length > 120 || !/^[a-z0-9]+([._+-]+[a-z0-9]+)*@(iimbx\.)?iimb\.ac\.in$/.test(email)) errors.email = 'Use your IIMB email, which ends in @iimb.ac.in'
  if (phone === null) errors.phone = 'This is not a mobile number. Write 10 digits, or start with + and the country code if it is not Indian'
  if (!isZone(zone)) errors.zone = 'Choose your zone'
  if (!(BATCHES as readonly string[]).includes(batch)) errors.batch = 'Choose your batch'
  return Object.keys(errors).length ? { errors } : { value: { name, email, phone: phone ?? '', zone, batch } }
}
