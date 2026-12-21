'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { refreshBorders } from '@/lib/borders-server'
import { AVATAR_BUCKET, PHOTO_MAX_BYTES, isAvatarKey } from '@/lib/avatars'
import { isBorderKey } from '@/lib/borders'

type Result = { error?: string }

async function currentUser() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return { supabase, user }
}

function refreshScreens() {
  revalidatePath('/', 'layout')
}

// What the file really is, from its first bytes (the file name and type the browser sends are
// not trusted).
function sniff(bytes: Uint8Array): 'webp' | 'jpeg' | null {
  if (bytes.length > 12) {
    const riff = String.fromCharCode(...bytes.slice(0, 4))
    const webp = String.fromCharCode(...bytes.slice(8, 12))
    if (riff === 'RIFF' && webp === 'WEBP') return 'webp'
  }
  if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'jpeg'
  }
  return null
}

// Pick a preset avatar. If a photo was uploaded before, its file is deleted.
export async function choosePresetAvatar(key: string): Promise<Result> {
  if (!isAvatarKey(key)) return { error: 'That avatar does not exist.' }

  const { supabase, user } = await currentUser()
  if (!user) return { error: 'You are signed out. Please log in again.' }

  const { data: oldUrl, error } = await supabase.rpc('set_my_avatar', { p_key: key })
  if (error) return { error: error.message }

  if (oldUrl) {
    // Storage policies only let people delete inside their own folder
    await supabase.storage
      .from(AVATAR_BUCKET)
      .remove([`${user.id}/avatar.webp`, `${user.id}/avatar.jpg`])
  }

  // "Change your avatar once" unlocks Strawberry
  await refreshBorders(user.id)

  refreshScreens()
  return {}
}

// Use my own photo. The browser already cropped it to a 128px square; here it is checked again
// before it is stored in <user id>/avatar.webp (or .jpg).
export async function uploadAvatarPhoto(formData: FormData): Promise<Result> {
  const { supabase, user } = await currentUser()
  if (!user) return { error: 'You are signed out. Please log in again.' }

  const file = formData.get('photo')
  if (!(file instanceof File) || file.size === 0) return { error: 'Choose a photo first.' }
  if (file.size > PHOTO_MAX_BYTES) return { error: 'That photo is too big.' }

  const bytes = new Uint8Array(await file.arrayBuffer())
  const kind = sniff(bytes)
  if (!kind) return { error: 'Only photos (webp or jpeg) can be used.' }

  const ext = kind === 'webp' ? 'webp' : 'jpg'
  const otherExt = ext === 'webp' ? 'jpg' : 'webp'
  const path = `${user.id}/avatar.${ext}`

  const { error: upErr } = await supabase.storage.from(AVATAR_BUCKET).upload(path, bytes, {
    contentType: kind === 'webp' ? 'image/webp' : 'image/jpeg',
    upsert: true,
    cacheControl: '3600',
  })
  if (upErr) return { error: upErr.message }

  // The file name never changes, so a version number keeps old copies out of the cache
  const { data } = supabase.storage.from(AVATAR_BUCKET).getPublicUrl(path)
  const url = `${data.publicUrl}?v=${Date.now()}`

  const { error } = await supabase.rpc('set_my_avatar_photo', { p_url: url })
  if (error) return { error: error.message }

  // Never keep two photos around
  await supabase.storage.from(AVATAR_BUCKET).remove([`${user.id}/avatar.${otherExt}`])

  await refreshBorders(user.id)

  refreshScreens()
  return {}
}

// Wear a border (or none). The database refuses a border that is not unlocked.
export async function setMyBorder(key: string | null): Promise<Result> {
  if (key !== null && !isBorderKey(key)) return { error: 'That border does not exist.' }

  const { supabase, user } = await currentUser()
  if (!user) return { error: 'You are signed out. Please log in again.' }

  const { error } = await supabase.rpc('set_my_border', { p_key: key })
  if (error) return { error: error.message }

  refreshScreens()
  return {}
}
