import type { createClient } from '@/lib/supabase/server'
import { KINDS, PLATFORMS, SUBJECTS } from './options'

type Db = Awaited<ReturnType<typeof createClient>>

// The subjects, types and platforms the admin manages, in the admin's order.
// "None" is always first. If a list can't be read (for example the SQL was not run yet),
// the built-in list is used so the app keeps working.
export async function loadOptions(
  supabase: Db
): Promise<{
  subjects: string[]
  kinds: string[]
  platforms: string[]
  subjectLong: Record<string, string>
}> {
  const [s, k, p, l] = await Promise.all([
    supabase.from('subjects').select('name').order('sort_order', { ascending: true }),
    supabase.from('kinds').select('name').order('sort_order', { ascending: true }),
    supabase.from('platforms').select('name').order('sort_order', { ascending: true }),
    // full course names; only exist after the long-names SQL (file 20), so a failed read is fine
    supabase.from('subjects').select('name, long_name'),
  ])

  const subjectLong: Record<string, string> = {}
  if (!l.error) {
    for (const r of l.data ?? []) {
      if (r.long_name) subjectLong[r.name as string] = r.long_name as string
    }
  }

  const subjects =
    !s.error && s.data
      ? ['None', ...s.data.map((r) => r.name as string)]
      : [...SUBJECTS]
  const kinds =
    !k.error && k.data ? ['None', ...k.data.map((r) => r.name as string)] : [...KINDS]
  const platforms =
    !p.error && p.data
      ? ['None', ...p.data.map((r) => r.name as string)]
      : [...PLATFORMS]

  return { subjects, kinds, platforms, subjectLong }
}
