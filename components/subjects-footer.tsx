import Link from 'next/link'
import './subject-picker.css'

// Small line at the bottom of the board: which subjects are showing, and where to change it.
export function SubjectsFooter({ on, total }: { on: number; total: number }) {
  if (total === 0) return null
  return (
    <p className="subjects-foot">
      Showing {on} of {total} subjects.{' '}
      <Link href="/settings#subjects">Change my subjects</Link>
    </p>
  )
}
