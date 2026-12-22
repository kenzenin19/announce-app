'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { loadOptions } from '@/lib/options-server'

type ActionState = { error?: string } | undefined

// Reads and checks the form. Returns the clean values or an error message.
function readForm(
  formData: FormData,
  subjects: string[],
  kinds: string[],
  platforms: string[]
) {
  const title = String(formData.get('title') ?? '').trim()
  const body = String(formData.get('body') ?? '').trim()
  const dueRaw = String(formData.get('due_at') ?? '').trim()
  const subject = String(formData.get('subject') ?? 'None')
  const kind = String(formData.get('kind') ?? 'None')
  const platform = String(formData.get('platform') ?? 'None')

  if (!title) return { error: 'Title is required.' } as const
  if (title.length > 200) return { error: 'Title is too long (max 200).' } as const
  if (!subjects.includes(subject))
    return { error: 'Pick a course from the list.' } as const
  if (!kinds.includes(kind))
    return { error: 'Pick a type from the list.' } as const
  if (!platforms.includes(platform))
    return { error: 'Pick a platform from the list.' } as const

  let due_at: string | null = null
  if (dueRaw) {
    const d = new Date(dueRaw)
    if (isNaN(d.getTime())) return { error: 'That due date is not valid.' } as const
    due_at = d.toISOString()
  }

  return { title, body, due_at, subject, kind, platform } as const
}

export async function createAnnouncement(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { subjects, kinds, platforms } = await loadOptions(supabase)
  const parsed = readForm(formData, subjects, kinds, platforms)
  if ('error' in parsed) return { error: parsed.error }
  const { title, body, due_at, subject, kind, platform } = parsed

  // RLS also blocks members from inserting, so this is safe even if the UI is bypassed
  const { error } = await supabase
    .from('announcements')
    .insert({ title, body, due_at, subject, kind, platform, created_by: user.id })

  if (error) {
    return {
      error: error.message.includes('row-level security')
        ? 'Only admins and mods can post announcements.'
        : error.message,
    }
  }

  revalidatePath('/')
  redirect('/?posted=1')
}

// Edit an announcement. RLS only lets an admin, or the mod who posted it, change a row.
// The database then takes care of the "Updated due" notifications, "New" again, and reminders.
export async function updateAnnouncement(
  id: string,
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { subjects, kinds, platforms } = await loadOptions(supabase)
  const parsed = readForm(formData, subjects, kinds, platforms)
  if ('error' in parsed) return { error: parsed.error }
  const { title, body, due_at, subject, kind, platform } = parsed

  const { data, error } = await supabase
    .from('announcements')
    .update({ title, body, due_at, subject, kind, platform })
    .eq('id', id)
    .select('id')

  if (error) return { error: error.message }
  if (!data || data.length === 0) {
    return { error: 'You can only edit announcements you posted (admins can edit any).' }
  }

  revalidatePath('/')
  revalidatePath(`/announcements/${id}`)
  redirect(`/announcements/${id}`)
}

export async function deleteAnnouncement(id: string) {
  const supabase = await createClient()

  // Remember the comment files first: once the announcement is gone, so are the rows that list them.
  const { data: comments } = await supabase.from('comments').select('id').eq('announcement_id', id)
  const ids = (comments ?? []).map((c) => c.id as string)
  let paths: string[] = []
  if (ids.length > 0) {
    const { data: files } = await createAdminClient()
      .from('comment_files')
      .select('path')
      .in('comment_id', ids)
    paths = (files ?? []).map((f) => f.path as string)
  }

  const { error } = await supabase.from('announcements').delete().eq('id', id)
  if (error) throw new Error(error.message)

  if (paths.length > 0) {
    try {
      await createAdminClient().storage.from('comment-files').remove(paths)
    } catch {
      // the weekly sweep removes anything left behind
    }
  }

  revalidatePath('/')
  redirect('/')
}
