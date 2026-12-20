import { redirect } from 'next/navigation'
import { Mark } from '@/components/mark'
import { SubjectPicker } from '@/components/subject-picker'
import { getCurrentUser } from '@/lib/auth'
import { loadOptions } from '@/lib/options-server'
import { getSubjectPrefs } from '@/lib/subjects'
import '@/components/subject-picker.css'

// First screen for a new account: pick the subjects you take.
export default async function WelcomePage() {
  const { supabase, name } = await getCurrentUser()
  const { needsPick } = await getSubjectPrefs()
  if (!needsPick) redirect('/')

  const options = await loadOptions(supabase)
  const subjects = options.subjects.filter((s) => s !== 'None')
  if (subjects.length === 0) redirect('/')

  return (
    <main className="pick-wrap">
      <div className="pick-head">
        <Mark size={40} />
        <h1 className="title" style={{ margin: 0 }}>
          Welcome, {name}
        </h1>
      </div>
      <section className="panel panel-pad">
        <h2 className="panel-h">Which subjects do you take?</h2>
        <p className="hint" style={{ margin: '4px 0 0' }}>
          You will only see these on the list and calendar, and only these can send you
          notifications. You can change this any time in Settings. Anything already past
          due starts out marked as done for you.
        </p>
        <SubjectPicker subjects={subjects} initial={[]} first />
      </section>
    </main>
  )
}
