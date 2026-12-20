'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

// Saves which subjects this person takes. The database checks the names and who is asking.
export async function saveMySubjects(visible: string[]): Promise<{ error?: string }> {
  if (!Array.isArray(visible) || visible.some((s) => typeof s !== 'string')) {
    return { error: 'That choice is not valid.' }
  }
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'You are signed out. Please log in again.' }

  const { error } = await supabase.rpc('set_my_subjects', { p_visible: visible })
  if (error) return { error: error.message }

  revalidatePath('/', 'layout')
  return {}
}
