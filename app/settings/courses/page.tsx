import { Shell } from '@/components/app-shell'
import { SubjectPicker } from '@/components/subject-picker'
import { loadOptions } from '@/lib/options-server'
import { getCurrentUser } from '@/lib/auth'
import { getSubjectPrefs, isShown } from '@/lib/subjects'
import { SettingsHeader } from '../settings-header'
import '../settings.css'

export default async function CoursesPage() {
  const { supabase } = await getCurrentUser()
  const { hidden } = await getSubjectPrefs()
  const options = await loadOptions(supabase)
  const allSubjects = options.subjects.filter((x) => x !== 'None')

  return (
    <Shell>
      <SettingsHeader title="My courses" sub="Choose the courses you want to see." />

      {allSubjects.length > 0 ? (
        <section className="panel panel-pad" aria-labelledby="subj-h">
          <h2 className="panel-h" id="subj-h">
            My courses
          </h2>
          <p className="hint" style={{ margin: '4px 0 0' }}>
            Only the courses you pick show on the list and calendar, and only they
            send you notifications. General announcements always show.
          </p>
          <SubjectPicker
            subjects={allSubjects}
            longNames={options.subjectLong}
            initial={allSubjects.filter((x) => isShown(hidden, x))}
          />
        </section>
      ) : (
        <p className="empty">There are no courses yet.</p>
      )}
    </Shell>
  )
}
