'use server'

import { revalidatePath } from 'next/cache'
import { sql } from '@/lib/neon/sql'
import { checkInterest, INTEREST_OPEN, type InterestErrors, type InterestForm } from '@/lib/interest'

/** Open to everyone, no login. `website` is a box people do not see: only a program fills it in. */
export async function expressInterest(eventId: string, form: InterestForm & { website?: string }): Promise<{ error?: string; errors?: InterestErrors; done?: boolean }> {
  try {
    if (form?.website) return { done: true }
    if (!INTEREST_OPEN) return { error: 'The interest form is closed now. Please talk to your Zonal Representative' }
    const checked = checkInterest(form ?? {})
    if ('errors' in checked) return { errors: checked.errors }
    if (!/^[0-9a-f-]{36}$/i.test(String(eventId))) return { error: 'This event is gone. Reload the page' }
    const { name, email, phone, zone, batch } = checked.value
    const db = sql()
    const [event] = await db`select title, open_entry, deadline < now() as late from public.events where id = ${eventId} and is_active`
    if (!event) return { error: 'This event is gone. Reload the page' }
    if (event.open_entry) return { error: 'This event needs no registration. Just join on the day' }
    if (event.late) return { error: `Registration for ${event.title} is closed` }
    // What is there already is never changed: anyone could type somebody else's email
    const added = await db`insert into public.interests (event_id, full_name, email, phone, zone, batch)
      values (${eventId}, ${name}, ${email}, ${phone}, ${zone}, ${batch}) on conflict (event_id, email) do nothing returning id`
    if (!added.length) return { error: 'We already have this email for this event. If something was wrong, tell your Zonal Representative' }
  } catch (error: any) {
    console.error('[interest]', error?.message)
    return { error: 'That could not be saved. Please try again' }
  }
  revalidatePath('/admin/interest')
  return { done: true }
}
