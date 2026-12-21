import Link from 'next/link'
import { getCurrentUser, canPost } from '@/lib/auth'
import { NotificationBell } from '@/components/notification-bell'
import { AppNav } from '@/components/app-nav'
import { AccountMenu } from '@/components/account-menu'
import { Mark } from '@/components/mark'
import { redirect } from 'next/navigation'
import { getSubjectPrefs } from '@/lib/subjects'
import { DailyCheck } from '@/components/daily-check'

// The frame every signed-in screen sits in: top bar, content column, phone tab bar.
export async function Shell({ children }: { children: React.ReactNode }) {
  const { name, role, avatar, needsGender } = await getCurrentUser()
  // A new account answers "male or female?" and picks its subjects first
  if (needsGender || (await getSubjectPrefs()).needsPick) redirect('/welcome')
  const poster = canPost(role)

  return (
    <>
      <header className="topbar">
        <div className="wrap topbar-in">
          <Link href="/" className="brand" aria-label="CSB Announcements, home">
            <Mark />
            <span className="brand-name-long">CSB Announcements</span>
            <span className="brand-name-short">CSB</span>
          </Link>
          <AppNav canPost={poster} variant="top" />
          <div className="topbar-right">
            <NotificationBell />
            <AccountMenu name={name} role={role} avatar={avatar} variant="top" />
          </div>
        </div>
      </header>

      <main className="wrap page">{children}</main>

      <AppNav canPost={poster} variant="tabs">
        <AccountMenu name={name} role={role} avatar={avatar} variant="tab" />
      </AppNav>
      <DailyCheck />
    </>
  )
}
