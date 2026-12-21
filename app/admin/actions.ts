'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { AVATAR_BUCKET } from '@/lib/avatars'

type Result = { error?: string }

// Admin is not on the list on purpose: it can only be given in the SQL editor
const ROLES = ['member', 'mod'] as const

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

// Change someone's role. The database also checks that the caller is an admin.
export async function setRole(userId: string, role: string): Promise<Result> {
  if (!(ROLES as readonly string[]).includes(role)) {
    return { error: 'You can only make someone a member or a mod.' }
  }

  const { supabase, user, isAdmin } = await requireAdmin()
  if (!user) return { error: 'You are signed out. Please log in again.' }
  if (!isAdmin) return { error: 'Only admins can change roles.' }
  if (userId === user.id) return { error: 'You cannot change your own role.' }

  const { data, error } = await supabase
    .from('profiles')
    .update({ role })
    .eq('id', userId)
    .select('id')

  if (error) return { error: error.message }
  if (!data || data.length === 0) return { error: 'Could not change that role.' }

  revalidatePath('/admin')
  revalidatePath('/admin/activity')
  return {}
}

// Delete an announcement from the admin list and stay on the admin page.
export async function removeAnnouncement(id: string): Promise<void> {
  const { supabase, user, isAdmin } = await requireAdmin()
  if (!user || !isAdmin) throw new Error('Only admins can do this.')

  const { error } = await supabase.from('announcements').delete().eq('id', id)
  if (error) throw new Error(error.message)

  revalidatePath('/admin')
  revalidatePath('/admin/activity')
  revalidatePath('/')
}

// Admin: remove someone's uploaded photo. They go back to the robot. The database checks the
// caller is an admin and writes the activity log entry; the photo file is deleted here.
export async function removeAvatarPhoto(userId: string): Promise<Result> {
  const { supabase, user, isAdmin } = await requireAdmin()
  if (!user) return { error: 'You are signed out. Please log in again.' }
  if (!isAdmin) return { error: 'Only admins can do this.' }

  const { error } = await supabase.rpc('admin_reset_avatar', { p_user: userId })
  if (error) return { error: error.message }

  // Storage policies only allow people to delete in their own folder, so the server does it
  try {
    const admin = createAdminClient()
    await admin.storage
      .from(AVATAR_BUCKET)
      .remove([`${userId}/avatar.webp`, `${userId}/avatar.jpg`])
  } catch {
    // the profile is already reset; a leftover file is harmless
  }

  revalidatePath('/', 'layout')
  return {}
}
