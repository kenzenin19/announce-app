'use server'

import { randomUUID } from 'crypto'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import {
  COMMENT_CONFIG,
  extOf,
  kindOf,
  mimeFor,
  type CommentTag,
} from '@/lib/comments-config'
import { COMMENT_BUCKET } from '@/lib/comments-server'

type Result = { error?: string }

async function me() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return { supabase, user }
}

function cleanTag(t: string | null): CommentTag | null {
  return t === 'reviewer' || t === 'sauce' ? t : null
}

function refresh(announcementId: string) {
  revalidatePath(`/announcements/${announcementId}`)
  revalidatePath('/')
}

export type UploadTicket = {
  path: string
  token: string
  name: string
  mime: string
  size: number
}

// Step 1 of posting: save the comment. If it has files, hand back one-time upload tickets so the
// browser can send each file straight to Storage (big files must not go through the server).
export async function postComment(input: {
  announcementId: string
  body: string
  tag: string | null
  everyone: boolean
  mentions: string[]
  parentId?: string | null
  files: { name: string; size: number; type: string }[]
}): Promise<Result & { commentId?: string; tickets?: UploadTicket[] }> {
  const { supabase, user } = await me()
  if (!user) return { error: 'You are signed out. Please log in again.' }

  if (input.files.length > COMMENT_CONFIG.maxFiles) {
    return { error: `You can attach up to ${COMMENT_CONFIG.maxFiles} files.` }
  }
  const checked: { name: string; size: number; mime: string }[] = []
  for (const f of input.files) {
    const mime = mimeFor(f.name, f.type)
    if (!mime) return { error: `"${f.name}" is not a file type that can be attached.` }
    if (f.size <= 0 || f.size > COMMENT_CONFIG.maxFileBytes) {
      return { error: `"${f.name}" is bigger than 24 MB.` }
    }
    checked.push({ name: f.name, size: f.size, mime })
  }

  const { data: id, error } = await supabase.rpc('post_comment', {
    p_announcement: input.announcementId,
    p_body: input.body,
    p_tag: cleanTag(input.tag),
    p_everyone: input.everyone,
    p_mentions: input.mentions,
    p_expect_files: checked.length > 0,
    p_parent: input.parentId ?? null,
  })
  if (error) return { error: error.message }
  const commentId = id as string

  // The comment was just created by this person (checked by the database above), so the upload
  // tickets are made with the server key: they do not depend on any Storage policy.
  const admin = createAdminClient()
  const tickets: UploadTicket[] = []
  for (const f of checked) {
    const ext = extOf(f.name) || 'bin'
    const path = `${commentId}/${randomUUID()}.${ext}`
    const { data, error: upErr } = await admin.storage
      .from(COMMENT_BUCKET)
      .createSignedUploadUrl(path)
    if (upErr || !data) {
      await admin.from('comments').delete().eq('id', commentId)
      refresh(input.announcementId)
      return { error: `Could not prepare the upload: ${upErr?.message ?? 'unknown error'}` }
    }
    tickets.push({ path, token: data.token, name: f.name, mime: f.mime, size: f.size })
  }

  if (tickets.length === 0) refresh(input.announcementId)
  return { commentId, tickets }
}

// Step 2: the browser finished uploading. Check what really arrived in Storage, then attach it.
export async function finishUploads(
  announcementId: string,
  commentId: string,
  uploaded: { path: string; name: string }[]
): Promise<Result> {
  const { supabase, user } = await me()
  if (!user) return { error: 'You are signed out. Please log in again.' }

  const { data: mine } = await supabase
    .from('comments')
    .select('id, user_id')
    .eq('id', commentId)
    .maybeSingle()
  if (!mine || mine.user_id !== user.id) return { error: 'That comment is not yours.' }

  const admin = createAdminClient()
  const { data: objects, error } = await admin.storage.from(COMMENT_BUCKET).list(commentId, {
    limit: 20,
  })
  if (error) return { error: error.message }

  const { count } = await admin
    .from('comment_files')
    .select('id', { count: 'exact', head: true })
    .eq('comment_id', commentId)
  if ((count ?? 0) + uploaded.length > COMMENT_CONFIG.maxFiles) {
    return { error: `You can attach up to ${COMMENT_CONFIG.maxFiles} files.` }
  }

  const rows: {
    comment_id: string
    path: string
    name: string
    mime: string
    size: number
    kind: string
  }[] = []
  for (const u of uploaded) {
    if (!u.path.startsWith(`${commentId}/`)) continue
    const obj = (objects ?? []).find((o) => `${commentId}/${o.name}` === u.path)
    const meta = (obj?.metadata ?? {}) as { size?: number; mimetype?: string }
    const mime = mimeFor(u.name, String(meta.mimetype ?? ''))
    const size = Number(meta.size ?? 0)
    if (!obj || !mime || size <= 0 || size > COMMENT_CONFIG.maxFileBytes) continue
    rows.push({
      comment_id: commentId,
      path: u.path,
      name: u.name.replace(/[\\/]/g, '_').slice(0, 120),
      mime,
      size,
      kind: kindOf(mime),
    })
  }

  if (rows.length === 0) return { error: 'The files did not arrive. Please try again.' }
  const { error: insErr } = await admin.from('comment_files').insert(rows)
  if (insErr) return { error: insErr.message }

  refresh(announcementId)
  return {}
}

// Edit my comment: text and tag (the database keeps the old version for admins and mods).
export async function editComment(
  announcementId: string,
  commentId: string,
  body: string,
  tag: string | null,
  mentions: string[]
): Promise<Result> {
  const { supabase, user } = await me()
  if (!user) return { error: 'You are signed out. Please log in again.' }

  const { error } = await supabase.rpc('edit_comment', {
    p_comment: commentId,
    p_body: body,
    p_tag: cleanTag(tag),
    p_mentions: mentions,
  })
  if (error) return { error: error.message }
  refresh(announcementId)
  return {}
}

// Remove one attachment from my own comment (the file is really deleted).
export async function removeCommentFile(
  announcementId: string,
  commentId: string,
  fileId: string
): Promise<Result> {
  const { supabase, user } = await me()
  if (!user) return { error: 'You are signed out. Please log in again.' }

  const { data: c } = await supabase
    .from('comments')
    .select('id, user_id, body')
    .eq('id', commentId)
    .maybeSingle()
  if (!c || c.user_id !== user.id) return { error: 'That comment is not yours.' }

  const admin = createAdminClient()
  const { data: files } = await admin
    .from('comment_files')
    .select('id, path')
    .eq('comment_id', commentId)
  const target = (files ?? []).find((f) => f.id === fileId)
  if (!target) return { error: 'That file is already gone.' }
  if ((files ?? []).length === 1 && !String(c.body).trim()) {
    return { error: 'A comment needs text or a file. Delete the comment instead.' }
  }

  await admin.storage.from(COMMENT_BUCKET).remove([target.path as string])
  await admin.from('comment_files').delete().eq('id', fileId)
  refresh(announcementId)
  return {}
}

// Delete a comment (mine, or any if I am an admin / mod). Its files are removed from Storage too.
export async function deleteComment(announcementId: string, commentId: string): Promise<Result> {
  const { supabase, user } = await me()
  if (!user) return { error: 'You are signed out. Please log in again.' }

  const { data: paths, error } = await supabase.rpc('delete_comment', { p_comment: commentId })
  if (error) return { error: error.message }

  const list = (paths ?? []) as string[]
  if (list.length > 0) {
    try {
      await createAdminClient().storage.from(COMMENT_BUCKET).remove(list)
    } catch {
      // the weekly sweep removes anything left behind
    }
  }
  refresh(announcementId)
  return {}
}

export async function toggleCommentLike(
  commentId: string
): Promise<Result & { liked?: boolean }> {
  const { supabase, user } = await me()
  if (!user) return { error: 'You are signed out. Please log in again.' }
  const { data, error } = await supabase.rpc('toggle_comment_like', { p_comment: commentId })
  if (error) return { error: error.message }
  return { liked: Boolean(data) }
}

export async function getCommentLikers(commentId: string): Promise<{
  people: { id: string; name: string; avatar_key: string | null; avatar_url: string | null; border_key: string | null }[]
}> {
  const { supabase, user } = await me()
  if (!user) return { people: [] }
  const { data } = await supabase.rpc('comment_likers', { p_comment: commentId })
  return {
    people: (data ?? []) as {
      id: string
      name: string
      avatar_key: string | null
      avatar_url: string | null
      border_key: string | null
    }[],
  }
}

// Admins and mods: keep (or stop keeping) a comment's files past the cleanup date.
export async function keepCommentFiles(
  announcementId: string,
  commentId: string,
  keep: boolean
): Promise<Result> {
  const { supabase, user } = await me()
  if (!user) return { error: 'You are signed out. Please log in again.' }
  const { error } = await supabase.rpc('set_comment_files_kept', {
    p_comment: commentId,
    p_keep: keep,
  })
  if (error) return { error: error.message }
  refresh(announcementId)
  return {}
}

// A post whose files did not upload is thrown away completely (nothing half-posted is left behind).
export async function discardComment(announcementId: string, commentId: string): Promise<Result> {
  const { supabase, user } = await me()
  if (!user) return { error: 'You are signed out. Please log in again.' }

  const { data: mine } = await supabase
    .from('comments')
    .select('id, user_id, created_at')
    .eq('id', commentId)
    .maybeSingle()
  if (!mine || mine.user_id !== user.id) return { error: 'That comment is not yours.' }
  // Only brand-new comments can be discarded this way
  if (Date.now() - new Date(mine.created_at as string).getTime() > 10 * 60 * 1000) {
    return { error: 'Too late to discard. Delete it instead.' }
  }

  const admin = createAdminClient()
  const { data: objs } = await admin.storage.from(COMMENT_BUCKET).list(commentId, { limit: 20 })
  const paths = (objs ?? []).map((o) => `${commentId}/${o.name}`)
  if (paths.length > 0) await admin.storage.from(COMMENT_BUCKET).remove(paths)
  await admin.from('comments').delete().eq('id', commentId)
  refresh(announcementId)
  return {}
}
