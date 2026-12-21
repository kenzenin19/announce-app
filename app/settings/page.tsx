import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { Shell } from '@/components/app-shell'
import { PushToggle } from '@/components/push-toggle'
import { getCurrentUser } from '@/lib/auth'
import { loadOptions } from '@/lib/options-server'
import { getSubjectPrefs, isShown } from '@/lib/subjects'
import { SubjectPicker } from '@/components/subject-picker'
import { AvatarSettings } from '@/components/avatar-settings'
import { BorderPicker, type BorderCard } from '@/components/border-picker'
import { NotificationSettings } from './settings-form'
import { SettingsTabs, type SettingsTab } from './settings-tabs'
import { ALL_PRESETS, BOT_AVATAR } from '@/lib/avatars'
import {
  BORDERS,
  EMPTY_METRICS,
  needLabel,
  needValue,
  type Metrics,
} from '@/lib/borders'
import { refreshBorders } from '@/lib/borders-server'
import './settings.css'

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>
}) {
  const sp = await searchParams
  const tab: SettingsTab = sp.tab === 'avatar' || sp.tab === 'borders' ? sp.tab : 'general'

  const { supabase, user, role, avatar } = await getCurrentUser()
  const header = (
    <div>
      <Link href="/" className="back">
        <ArrowLeft size={16} aria-hidden="true" />
        Announcements
      </Link>
      <h1 className="title" style={{ marginTop: 8 }}>
        Settings
      </h1>
      <p className="sub">Your avatar, courses and how you want to be notified.</p>
    </div>
  )

  if (tab === 'avatar') {
    // Presets other people have are hidden. Mine stays visible. The robot is always free.
    const { data: used } = await supabase
      .from('profiles')
      .select('avatar_key')
      .not('avatar_key', 'is', null)
      .neq('avatar_key', BOT_AVATAR)
    const taken = new Set((used ?? []).map((r) => r.avatar_key as string))
    const free = [
      ...ALL_PRESETS.filter((k) => !taken.has(k) || k === avatar.avatar_key),
      BOT_AVATAR,
    ]

    return (
      <Shell>
        {header}
        <SettingsTabs active="avatar" />
        <AvatarSettings me={avatar} free={free} />
      </Shell>
    )
  }

  if (tab === 'borders') {
    // Opening this tab re-checks every quest on the server first
    const state = await refreshBorders(user.id)
    let unlocked: string[]
    let metrics: Metrics = EMPTY_METRICS
    if (state) {
      unlocked = state.unlocked
      metrics = state.metrics
    } else {
      const { data: rows } = await supabase
        .from('user_borders')
        .select('border_key')
        .eq('user_id', user.id)
      unlocked = (rows ?? []).map((r) => r.border_key as string)
    }

    const cards: BorderCard[] = BORDERS.map((b) => ({
      key: b.key,
      name: b.name,
      style: b.style,
      unlocked: unlocked.includes(b.key),
      note: b.note ?? null,
      needs: b.needs.map((n) => ({
        label: needLabel(n),
        value: needValue(metrics, n),
        target: n.target,
      })),
    }))

    return (
      <Shell>
        {header}
        <SettingsTabs active="borders" />
        <BorderPicker me={avatar} current={avatar.border_key ?? null} cards={cards} role={role} />
      </Shell>
    )
  }

  const { hidden } = await getSubjectPrefs()
  const options = await loadOptions(supabase)
  const allSubjects = options.subjects.filter((x) => x !== 'None')

  const { data: s } = await supabase
    .from('notification_settings')
    .select('push_enabled, push_mode')
    .eq('user_id', user.id)
    .maybeSingle()

  // No saved choice yet means on + Default, exactly like before
  const enabled = s?.push_enabled ?? true
  const mode = (s?.push_mode === 'light' ? 'light' : 'default') as
    | 'light'
    | 'default'

  return (
    <Shell>
      {header}
      <SettingsTabs active="general" />

      {allSubjects.length > 0 && (
        <section className="panel panel-pad" id="subjects" aria-labelledby="subj-h">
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
      )}

      <section className="panel panel-pad" aria-labelledby="notif-h">
        <h2 className="panel-h" id="notif-h">
          Notifications
        </h2>
        <NotificationSettings initialEnabled={enabled} initialMode={mode} />
      </section>

      <section className="panel panel-pad" aria-labelledby="device-h">
        <h2 className="panel-h" id="device-h">
          This device
        </h2>
        <p className="hint" style={{ margin: '4px 0 12px' }}>
          Each phone or browser has to allow notifications once. This is separate
          from the choice above.
        </p>
        <PushToggle variant="compact" />
      </section>
    </Shell>
  )
}
