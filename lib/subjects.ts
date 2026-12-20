import { cache } from 'react'
import { getCurrentUser } from '@/lib/auth'

// Which subjects this person has turned off, and whether they have picked yet.
// If the SQL has not been run yet, both reads fail quietly: nothing is hidden and
// nobody is sent to the pick screen, so the app keeps working exactly as before.
export const getSubjectPrefs = cache(async () => {
  const { supabase, user } = await getCurrentUser()

  const [{ data: prof, error: pErr }, { data: hid, error: hErr }] = await Promise.all([
    supabase.from('profiles').select('subjects_set').eq('id', user.id).maybeSingle(),
    supabase.from('user_hidden_subjects').select('subject').eq('user_id', user.id),
  ])

  const needsPick = !pErr && prof ? prof.subjects_set === false : false
  const hidden = new Set<string>(
    !hErr && hid ? hid.map((r) => r.subject as string) : []
  )
  return { needsPick, hidden }
})

// "None" and empty subjects are always shown.
export function isShown(hidden: Set<string>, subject: string | null | undefined) {
  return !subject || subject === 'None' || !hidden.has(subject)
}
