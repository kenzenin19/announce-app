'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { refreshBorders, refreshBordersLater } from '@/lib/borders-server'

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

  // Border quests (courses picked): checked on the server
  refreshBordersLater(user.id)

  revalidatePath('/', 'layout')
  return {}
}

// Welcome question "Male or Female?". The database gives this person a random avatar nobody else
// has (the robot if that gender's avatars are all taken). It can only be answered once; after that
// the avatar is changed in Settings.
export async function chooseGender(gender: string): Promise<{ error?: string }> {
  if (gender !== 'male' && gender !== 'female') {
    return { error: 'Pick male or female.' }
  }
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'You are signed out. Please log in again.' }

  const { error } = await supabase.rpc('assign_my_avatar', { p_gender: gender })
  if (error) return { error: error.message }

  // Cloud Puffs unlocks now: wait for it so Settings is already up to date
  await refreshBorders(user.id)

  revalidatePath('/', 'layout')
  return {}
}
