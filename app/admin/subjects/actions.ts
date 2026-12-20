'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

type Which = 'subject' | 'kind' | 'platform'
type Result = { error?: string; count?: number }

function okWhich(w: string): w is Which {
  return w === 'subject' || w === 'kind' || w === 'platform'
}

// Every action calls an admin-only database function, which does the real checking
// (admin only, valid name, no duplicates). The messages it raises are shown as they are.
async function db() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return { supabase, user }
}

function done() {
  // the lists show up in the forms and on the board, so refresh everything
  revalidatePath('/', 'layout')
}

export async function addOption(which: string, name: string): Promise<Result> {
  if (!okWhich(which)) return { error: 'Unknown list.' }
  const { supabase, user } = await db()
  if (!user) return { error: 'You are signed out. Please log in again.' }

  const { error } = await supabase.rpc('options_add', { p_which: which, p_name: name })
  if (error) return { error: error.message }
  done()
  return {}
}

export async function renameOption(
  which: string,
  oldName: string,
  newName: string
): Promise<Result> {
  if (!okWhich(which)) return { error: 'Unknown list.' }
  const { supabase, user } = await db()
  if (!user) return { error: 'You are signed out. Please log in again.' }

  const { data, error } = await supabase.rpc('options_rename', {
    p_which: which,
    p_old: oldName,
    p_new: newName,
  })
  if (error) return { error: error.message }
  done()
  return { count: typeof data === 'number' ? data : 0 }
}

export async function deleteOption(which: string, name: string): Promise<Result> {
  if (!okWhich(which)) return { error: 'Unknown list.' }
  const { supabase, user } = await db()
  if (!user) return { error: 'You are signed out. Please log in again.' }

  const { data, error } = await supabase.rpc('options_delete', {
    p_which: which,
    p_name: name,
  })
  if (error) return { error: error.message }
  done()
  return { count: typeof data === 'number' ? data : 0 }
}

export async function moveOption(
  which: string,
  name: string,
  dir: number
): Promise<Result> {
  if (!okWhich(which)) return { error: 'Unknown list.' }
  const { supabase, user } = await db()
  if (!user) return { error: 'You are signed out. Please log in again.' }

  const { error } = await supabase.rpc('options_move', {
    p_which: which,
    p_name: name,
    p_dir: dir < 0 ? -1 : 1,
  })
  if (error) return { error: error.message }
  done()
  return {}
}

// Admin only (the database checks it): set or clear a course's full name.
export async function setCourseLongName(name: string, long: string): Promise<Result> {
  const { supabase, user } = await db()
  if (!user) return { error: 'You are signed out. Please log in again.' }

  const { error } = await supabase.rpc('options_set_long_name', {
    p_name: name,
    p_long: long,
  })
  if (error) return { error: error.message }
  done()
  return {}
}

// Admin only (the database checks it): everyone must confirm their courses again.
export async function requestRepick(): Promise<Result> {
  const { supabase, user } = await db()
  if (!user) return { error: 'You are signed out. Please log in again.' }

  const { data, error } = await supabase.rpc('admin_request_repick')
  if (error) return { error: error.message }
  done()
  return { count: typeof data === 'number' ? data : 0 }
}
