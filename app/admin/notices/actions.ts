'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

type State = { error?: string } | undefined

async function requireAdmin() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { supabase, user: null, isAdmin: false }

  const { data: me } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  return { supabase, user, isAdmin: me?.role === 'admin' }
}

// Create a notice, or change one (id given). The database only lets admins write notices.
export async function saveNotice(
  id: string | null,
  _prev: State,
  formData: FormData
): Promise<State> {
  const { supabase, user, isAdmin } = await requireAdmin()
  if (!user) redirect('/login')
  if (!isAdmin) return { error: 'Only admins can post notices.' }

  const title = String(formData.get('title') ?? '').trim()
  const body = String(formData.get('body') ?? '').trim()
  const style = String(formData.get('style') ?? 'banner')
  const endsRaw = String(formData.get('ends_at') ?? '').trim()
  const notify = formData.get('notify') === 'on'

  if (title.length > 120) return { error: 'The title is too long (max 120).' }
  if (!body) return { error: 'Write the text of the notice.' }
  if (body.length > 2000) return { error: 'The text is too long (max 2000).' }
  if (style !== 'banner' && style !== 'popup') {
    return { error: 'Pick banner or pop-up.' }
  }

  let ends_at: string | null = null
  if (endsRaw) {
    const d = new Date(endsRaw)
    if (isNaN(d.getTime())) return { error: 'That end time is not valid.' }
    if (d.getTime() <= new Date().getTime()) {
      return { error: 'The end time is already in the past.' }
    }
    ends_at = d.toISOString()
  }

  let noticeId = id
  if (id) {
    const { data, error } = await supabase
      .from('admin_notices')
      .update({ title, body, style, ends_at })
      .eq('id', id)
      .select('id')
    if (error) return { error: error.message }
    if (!data || data.length === 0) return { error: 'Could not save that notice.' }
  } else {
    const { data, error } = await supabase
      .from('admin_notices')
      .insert({ title, body, style, ends_at, created_by: user.id })
      .select('id')
      .single()
    if (error) return { error: error.message }
    noticeId = data.id as string
  }

  revalidatePath('/admin/notices')
  revalidatePath('/')

  if (notify && noticeId) {
    const { error } = await supabase.rpc('notify_notice', { p_notice: noticeId })
    if (error) {
      return {
        error: `The notice is saved, but telling everyone failed: ${error.message}`,
      }
    }
  }

  redirect('/admin/notices')
}

// Turn a notice on or off without losing it
export async function setNoticeActive(id: string, active: boolean): Promise<void> {
  const { supabase, user, isAdmin } = await requireAdmin()
  if (!user || !isAdmin) throw new Error('Only admins can do this.')

  const { error } = await supabase
    .from('admin_notices')
    .update({ active })
    .eq('id', id)
  if (error) throw new Error(error.message)

  revalidatePath('/admin/notices')
  revalidatePath('/')
}

export async function deleteNotice(id: string): Promise<void> {
  const { supabase, user, isAdmin } = await requireAdmin()
  if (!user || !isAdmin) throw new Error('Only admins can do this.')

  const { error } = await supabase.from('admin_notices').delete().eq('id', id)
  if (error) throw new Error(error.message)

  revalidatePath('/admin/notices')
  revalidatePath('/')
}
