import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

// Top of every settings page: back link, title, one line of help.
export function SettingsHeader({ title, sub }: { title: string; sub: string }) {
  return (
    <div>
      <Link href="/" className="back">
        <ArrowLeft size={16} aria-hidden="true" />
        Announcements
      </Link>
      <h1 className="title" style={{ marginTop: 8 }}>
        {title}
      </h1>
      <p className="sub">{sub}</p>
    </div>
  )
}
