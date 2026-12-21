import { Shell } from '@/components/app-shell'
import { AvatarSettings } from '@/components/avatar-settings'
import { getCurrentUser } from '@/lib/auth'
import { ALL_PRESETS, BOT_AVATAR } from '@/lib/avatars'
import { SettingsHeader } from '../settings-header'
import '../settings.css'

export default async function AvatarPage() {
  const { supabase, avatar } = await getCurrentUser()

  // Presets other people have are hidden. Mine stays visible. The robot is always free.
  const { data: used } = await supabase
    .from('profiles')
    .select('avatar_key')
    .not('avatar_key', 'is', null)
    .neq('avatar_key', BOT_AVATAR)
  const taken = new Set((used ?? []).map((r) => r.avatar_key as string))
  const free = [...ALL_PRESETS.filter((k) => !taken.has(k) || k === avatar.avatar_key), BOT_AVATAR]

  return (
    <Shell>
      <SettingsHeader title="Avatar" sub="Pick an avatar or use your own photo." />
      <AvatarSettings me={avatar} free={free} />
    </Shell>
  )
}
