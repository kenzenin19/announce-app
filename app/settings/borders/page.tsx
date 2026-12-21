import { Shell } from '@/components/app-shell'
import { BorderPicker, type BorderCard } from '@/components/border-picker'
import { getCurrentUser } from '@/lib/auth'
import { BORDERS, EMPTY_METRICS, needLabel, needValue, type Metrics } from '@/lib/borders'
import { refreshBorders } from '@/lib/borders-server'
import { SettingsHeader } from '../settings-header'
import '../settings.css'

export default async function BordersPage() {
  const { supabase, user, role, avatar } = await getCurrentUser()

  // Opening this page re-checks every quest on the server first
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
      <SettingsHeader title="Borders" sub="Finish quests to unlock borders for your avatar." />
      <BorderPicker me={avatar} current={avatar.border_key ?? null} cards={cards} role={role} />
    </Shell>
  )
}
