import Link from 'next/link'

// Tabs at the top of the admin pages.
export function AdminTabs({
  active,
}: {
  active: 'overview' | 'notices' | 'subjects' | 'activity'
}) {
  return (
    <nav className="adm-tabs" aria-label="Admin sections">
      <Link
        href="/admin"
        className={active === 'overview' ? 'adm-tab adm-tab-on' : 'adm-tab'}
        aria-current={active === 'overview' ? 'page' : undefined}
      >
        Overview
      </Link>
      <Link
        href="/admin/notices"
        className={active === 'notices' ? 'adm-tab adm-tab-on' : 'adm-tab'}
        aria-current={active === 'notices' ? 'page' : undefined}
      >
        Notices
      </Link>
      <Link
        href="/admin/subjects"
        className={active === 'subjects' ? 'adm-tab adm-tab-on' : 'adm-tab'}
        aria-current={active === 'subjects' ? 'page' : undefined}
      >
        Subjects
      </Link>
      <Link
        href="/admin/activity"
        className={active === 'activity' ? 'adm-tab adm-tab-on' : 'adm-tab'}
        aria-current={active === 'activity' ? 'page' : undefined}
      >
        Activity
      </Link>
    </nav>
  )
}
