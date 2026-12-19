import type { createClient } from '@/lib/supabase/server'
import { KINDS, SUBJECTS } from './options'

type Db = Awaited<ReturnType<typeof createClient>>

// The subjects and types the admin manages, in the admin's order. "None" is always first.
// If the lists can't be read (for example the SQL was not run yet), the built-in lists are
// used so the app keeps working.
export async function loadOptions(
  supabase: Db
): Promise<{ subjects: string[]; kinds: string[] }> {
  const [s, k] = await Promise.all([
    supabase.from('subjects').select('name').order('sort_order', { ascending: true }),
    supabase.from('kinds').select('name').order('sort_order', { ascending: true }),
  ])

  const subjects =
    !s.error && s.data
      ? ['None', ...s.data.map((r) => r.name as string)]
      : [...SUBJECTS]
  const kinds =
    !k.error && k.data ? ['None', ...k.data.map((r) => r.name as string)] : [...KINDS]

  return { subjects, kinds }
}
