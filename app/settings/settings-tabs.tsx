import Link from 'next/link'

export type SettingsTab = 'general' | 'avatar' | 'borders'

// Tabs at the top of Settings: the page is the same, ?tab= picks what is shown.
export function SettingsTabs({ active }: { active: SettingsTab }) {
  const tabs: { id: SettingsTab; label: string; href: string }[] = [
    { id: 'general', label: 'General', href: '/settings' },
    { id: 'avatar', label: 'Avatar', href: '/settings?tab=avatar' },
    { id: 'borders', label: 'Borders', href: '/settings?tab=borders' },
  ]
  return (
    <nav className="set-tabs" aria-label="Settings sections">
      {tabs.map((t) => (
        <Link
          key={t.id}
          href={t.href}
          className={active === t.id ? 'set-tab set-tab-on' : 'set-tab'}
          aria-current={active === t.id ? 'page' : undefined}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  )
}
