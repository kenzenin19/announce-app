import { redirect } from 'next/navigation'
import { Shell } from '@/components/app-shell'
import { getCurrentUser } from '@/lib/auth'
import { AdminTabs } from '../admin-tabs'
import { OptionsManager } from './options-manager'
import '../admin.css'
import './subjects.css'
import { RepickPanel } from '@/components/repick-panel'

export default async function SubjectsPage() {
  const { supabase, role } = await getCurrentUser()
  if (role !== 'admin') redirect('/')

  const [s, k, p, used, longs] = await Promise.all([
    supabase.from('subjects').select('name').order('sort_order', { ascending: true }),
    supabase.from('kinds').select('name').order('sort_order', { ascending: true }),
    supabase.from('platforms').select('name').order('sort_order', { ascending: true }),
    supabase.from('announcements').select('subject, kind, platform'),
    // only exists after the long-names SQL (file 20); if missing we just show no long names
    supabase.from('subjects').select('name, long_name'),
  ])
  const longOf = new Map<string, string>(
    (longs.data ?? []).map((r) => [r.name as string, (r.long_name as string | null) ?? ''])
  )

  // How many announcements use each name
  const subjectCount = new Map<string, number>()
  const kindCount = new Map<string, number>()
  const platformCount = new Map<string, number>()
  for (const r of used.data ?? []) {
    const a = r.subject as string
    const b = r.kind as string
    subjectCount.set(a, (subjectCount.get(a) ?? 0) + 1)
    kindCount.set(b, (kindCount.get(b) ?? 0) + 1)
    const c = r.platform as string
    platformCount.set(c, (platformCount.get(c) ?? 0) + 1)
  }

  const subjects = (s.data ?? []).map((r) => ({
    name: r.name as string,
    count: subjectCount.get(r.name as string) ?? 0,
    long: longOf.get(r.name as string) ?? '',
  }))
  const kinds = (k.data ?? []).map((r) => ({
    name: r.name as string,
    count: kindCount.get(r.name as string) ?? 0,
  }))

  const platforms = (p.data ?? []).map((r) => ({
    name: r.name as string,
    count: platformCount.get(r.name as string) ?? 0,
  }))

  const missing = s.error || k.error || p.error

  return (
    <Shell>
      <div>
        <h1 className="title">Admin</h1>
        <p className="sub">Members, announcements and what people have been doing.</p>
      </div>

      <AdminTabs active="subjects" />

      <RepickPanel />

      {missing ? (
        <p className="notice notice-err" role="alert">
          Couldn&apos;t load the lists: {(s.error ?? k.error ?? p.error)?.message}. Did you run the
          subjects SQL (file 16) and the platform SQL (file 17)?
        </p>
      ) : (
        <>
          <p className="hint">
            Changes show up right away in the New and Edit forms and on the board. Renaming
            or deleting never sends notifications. A deleted course, type or platform
            becomes &ldquo;None&rdquo; on the announcements that used it.
          </p>
          <OptionsManager which="subject" title="Courses" noun="course" items={subjects} />
          <OptionsManager which="kind" title="Types" noun="type" items={kinds} />
          <OptionsManager
            which="platform"
            title="Platforms"
            noun="platform"
            items={platforms}
          />
        </>
      )}
    </Shell>
  )
}
