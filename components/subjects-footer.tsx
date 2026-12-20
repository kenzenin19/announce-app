import Link from 'next/link'
import './subject-picker.css'

// Small line at the bottom of the board: which courses are showing, and where to change it.
export function SubjectsFooter({ on, total }: { on: number; total: number }) {
  if (total === 0) return null
  return (
    <p className="subjects-foot">
      {on}/{total} courses picked.{' '}
      <Link href="/settings#subjects">Change my courses</Link>
    </p>
  )
}
