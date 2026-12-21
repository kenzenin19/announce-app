import { firstRow } from '@/lib/format'

// The preset avatars in public/avatars. The same names live in avatar_pool() in SQL file 11:
// if you add images, add the names in both places.
const pad = (n: number) => String(n).padStart(2, '0')

export const FEMALE_AVATARS = Array.from({ length: 10 }, (_, i) => `f${pad(i + 1)}`)
export const MALE_AVATARS = Array.from({ length: 16 }, (_, i) => `m${pad(i + 1)}`)
// The robot is the one avatar that more than one person may have.
export const BOT_AVATAR = 'bot'

export const ALL_PRESETS: string[] = [...FEMALE_AVATARS, ...MALE_AVATARS]

export function isAvatarKey(key: unknown): key is string {
  return (
    typeof key === 'string' && (key === BOT_AVATAR || ALL_PRESETS.includes(key))
  )
}

export type Gender = 'male' | 'female'

// Everything <Avatar> needs to draw one person.
export type AvatarUser = {
  name: string
  avatar_key?: string | null
  avatar_url?: string | null
  border_key?: string | null
}

// A joined profile row (object or one-item array) -> AvatarUser, or null when there is no name.
export function avatarUserFrom(profile: unknown): AvatarUser | null {
  const p = firstRow<{
    name?: string | null
    avatar_key?: string | null
    avatar_url?: string | null
    border_key?: string | null
  }>(profile)
  if (!p) return null
  return {
    name: p.name ?? '',
    avatar_key: p.avatar_key ?? null,
    avatar_url: p.avatar_url ?? null,
    border_key: p.border_key ?? null,
  }
}

// Columns to ask for when joining a profile onto something.
export const AVATAR_COLUMNS = 'name, avatar_key, avatar_url, border_key'

// Where uploaded photos live (bucket "avatars", folder = user id).
export const AVATAR_BUCKET = 'avatars'
export const PHOTO_SIZE = 128
export const PHOTO_MAX_INPUT_BYTES = 2 * 1024 * 1024
// The browser aims for under 50 KB. The server accepts a little more and refuses anything bigger.
export const PHOTO_TARGET_BYTES = 50 * 1024
export const PHOTO_MAX_BYTES = 100 * 1024
