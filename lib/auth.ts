import { cache } from 'react'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import type { AvatarUser, Gender } from '@/lib/avatars'

export type Role = 'admin' | 'mod' | 'member'

export const getCurrentUser = cache(async () => {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  // Name and role are asked on their own, so the app keeps working even before the
  // avatar SQL (file 11) has been run.
  const [{ data: profile }, { data: av }] = await Promise.all([
    supabase.from('profiles').select('name, role').eq('id', user.id).single(),
    supabase
      .from('profiles')
      .select('gender, avatar_key, avatar_url, border_key')
      .eq('id', user.id)
      .maybeSingle(),
  ])

  const name = (profile?.name ?? user.email ?? 'there') as string

  return {
    supabase,
    user,
    name,
    role: (profile?.role ?? 'member') as Role,
    // How this person looks everywhere (<Avatar user={avatar} />)
    avatar: {
      name,
      avatar_key: (av?.avatar_key as string | null | undefined) ?? null,
      avatar_url: (av?.avatar_url as string | null | undefined) ?? null,
      border_key: (av?.border_key as string | null | undefined) ?? null,
    } as AvatarUser,
    gender: ((av?.gender as Gender | null | undefined) ?? null) as Gender | null,
    // Existing accounts have no gender yet: they see the welcome question once.
    needsGender: av ? av.gender === null : false,
  }
})

export function canPost(role: Role) {
  return role === 'admin' || role === 'mod'
}
