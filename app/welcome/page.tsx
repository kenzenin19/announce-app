import { redirect } from 'next/navigation'
import { Mark } from '@/components/mark'
import { SubjectPicker } from '@/components/subject-picker'
import { GenderPicker } from '@/components/gender-picker'
import { Avatar } from '@/components/avatar'
import { getCurrentUser } from '@/lib/auth'
import { loadOptions } from '@/lib/options-server'
import { getSubjectPrefs, isShown } from '@/lib/subjects'
import '@/components/subject-picker.css'

// Pick your courses: first screen for a new account, and again when the admin asks everyone to.
export default async function WelcomePage() {
  const { supabase, name, avatar, needsGender } = await getCurrentUser()

  // Step 1 (new accounts, and existing accounts once): male or female, then the avatar is assigned.
  if (needsGender) {
    return (
      <main className="pick-wrap">
        <div className="pick-head">
          <Mark size={40} />
          <h1 className="title" style={{ margin: 0 }}>
            Welcome, {name}
          </h1>
        </div>
        <section className="panel panel-pad">
          <h2 className="panel-h">Male or Female?</h2>
          <p className="hint" style={{ margin: '4px 0 0' }}>
            This gives you a starting avatar. You can change it any time in Settings.
          </p>
          <GenderPicker />
        </section>
      </main>
    )
  }

  // Step 2: pick your courses (new accounts, and when the admin asks everyone to pick again)
  const { needsPick, repick, hidden } = await getSubjectPrefs()
  if (!needsPick) redirect('/')

  const options = await loadOptions(supabase)
  const courses = options.subjects.filter((s) => s !== 'None')
  if (courses.length === 0) redirect('/')

  // Asked to pick again: keep what they had ticked. Brand new: start empty.
  const initial = repick ? courses.filter((c) => isShown(hidden, c)) : []

  return (
    <main className="pick-wrap">
      <div className="pick-head">
        {avatar.avatar_key || avatar.avatar_url ? (
          <Avatar user={avatar} size={40} border={false} />
        ) : (
          <Mark size={40} />
        )}
        <h1 className="title" style={{ margin: 0 }}>
          {repick ? 'Pick your courses again' : `Welcome, ${name}`}
        </h1>
      </div>
      <section className="panel panel-pad">
        <h2 className="panel-h">Which courses do you take?</h2>
        <p className="hint" style={{ margin: '4px 0 0' }}>
          {repick
            ? 'The admin asked everyone to confirm their courses. Your current picks are ticked. '
            : ''}
          You will only see these on the list and calendar, and only these can send you
          notifications. You can change this any time in Settings.
          {repick ? '' : ' Anything already past due starts out marked as done for you.'}
        </p>
        <SubjectPicker
          subjects={courses}
          longNames={options.subjectLong}
          initial={initial}
          first
          note={repick ? '' : 'Anything already past due will be marked done for you.'}
        />
      </section>
    </main>
  )
}
