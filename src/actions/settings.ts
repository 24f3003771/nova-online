'use server'

import { revalidatePath } from 'next/cache'
import { createAdminClient, createClient } from '@/lib/neon/server'

/** On: only people on the allowed list can register. Off: anyone with an IIMB email can. */
export async function setAllowedListOnly(on: boolean): Promise<{ error?: string }> {
  const db = await createClient()
  const { data: { user } } = await db.auth.getUser()
  const { data: me } = user ? await db.from('users').select('full_name, user_roles(permissions_level)').eq('id', user.id).maybeSingle() : { data: null }
  if ((me?.user_roles?.permissions_level ?? 0) < 4) return { error: 'Only an admin can change this' }
  const { error } = await (await createAdminClient()).from('site_settings')
    .update({ allowed_list_only: on === true, updated_by: me.full_name, updated_at: new Date().toISOString() }).eq('one_row', true)
  if (error) { console.error('[settings]', error.message); return { error: 'This could not be saved. Please try again' } }
  revalidatePath('/admin/allowed-emails')
  return {}
}

/** Open: students can log in and register. Closed: only the Nova team can log in, and nothing is sent to Microsoft. */
export async function setLoginOpen(open: boolean): Promise<{ error?: string }> {
  const db = await createClient()
  const { data: { user } } = await db.auth.getUser()
  const { data: me } = user ? await db.from('users').select('full_name, user_roles(permissions_level)').eq('id', user.id).maybeSingle() : { data: null }
  if ((me?.user_roles?.permissions_level ?? 0) < 4) return { error: 'Only an admin can change this' }
  const { error } = await (await createAdminClient()).from('site_settings')
    .update({ login_open: open === true, updated_by: me.full_name, updated_at: new Date().toISOString() }).eq('one_row', true)
  if (error) { console.error('[settings]', error.message); return { error: 'This could not be saved. Please try again' } }
  revalidatePath('/admin/allowed-emails')
  revalidatePath('/login')
  revalidatePath('/register')
  return {}
}
