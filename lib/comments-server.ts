import type { SupabaseClient } from '@supabase/supabase-js'
import { avatarUserFrom } from '@/lib/avatars'
import { createAdminClient } from '@/lib/supabase/admin'
import { COMMENT_CONFIG, type CommentTag, type FileKind } from '@/lib/comments-config'
import type { CommentView, LikerView, PersonView } from '@/lib/comments'

export const COMMENT_BUCKET = 'comment-files'

type Row = {
  id: string
  user_id: string
  parent_id: string | null
  body: string
  tag: string | null
  mention_everyone: boolean
  mentions: string[] | null
  created_at: string
  edited_at: string | null
  deleted_at: string | null
  files_kept: boolean
  files_removed_at: string | null
  profiles: unknown
  comment_files:
    | { id: string; path: string; name: string; mime: string; size: number; kind: string }[]
    | null
}

// Everything the post page needs for the comment section, in a handful of requests.
export async function loadComments(
  supabase: SupabaseClient,
  announcementId: string,
  isStaff: boolean
): Promise<{ comments: CommentView[]; people: PersonView[] }> {
  const [{ data: rows }, { data: likes }, { data: peopleRows }] = await Promise.all([
    supabase
      .from('comments')
      .select(
        'id, user_id, parent_id, body, tag, mention_everyone, mentions, created_at, edited_at, deleted_at, files_kept, files_removed_at, profiles!comments_user_id_fkey(name, avatar_key, avatar_url, border_key), comment_files(id, path, name, mime, size, kind)'
      )
      .eq('announcement_id', announcementId)
      .order('created_at', { ascending: true }),
    supabase.rpc('comment_likes_info', { p_announcement: announcementId }),
    supabase
      .from('profiles')
      .select('id, name, avatar_key, avatar_url, border_key')
      .order('name', { ascending: true })
      .limit(1000),
  ])

  const list = (rows ?? []) as unknown as Row[]
  const people: PersonView[] = (peopleRows ?? []).map((p) => ({
    id: p.id as string,
    name: (p.name as string) ?? '',
    avatar_key: p.avatar_key as string | null,
    avatar_url: p.avatar_url as string | null,
    border_key: p.border_key as string | null,
  }))
  const nameById = new Map(people.map((p) => [p.id, p.name]))

  // Private files: short-lived links, all in one request
  const paths = list.flatMap((c) => (c.comment_files ?? []).map((f) => f.path))
  const urlByPath = new Map<string, string>()
  if (paths.length > 0) {
    // The comments above were already filtered by the person's own access, so the links are made
    // with the server key (no dependence on Storage read rules).
    const { data: signed } = await createAdminClient()
      .storage.from(COMMENT_BUCKET)
      .createSignedUrls(paths, 60 * 60)
    for (const s of signed ?? []) {
      if (s.path && s.signedUrl) urlByPath.set(s.path, s.signedUrl)
    }
  }

  const likeById = new Map<
    string,
    { like_count: number; liked_by_me: boolean; recent: LikerView[] }
  >()
  for (const l of (likes ?? []) as {
    comment_id: string
    like_count: number
    liked_by_me: boolean
    recent: LikerView[]
  }[]) {
    likeById.set(l.comment_id, l)
  }

  // Edit history is only readable by admins and mods (the database enforces this)
  const historyById = new Map<string, CommentView['history']>()
  if (isStaff) {
    const edited = list.filter((c) => c.edited_at).map((c) => c.id)
    if (edited.length > 0) {
      const { data: edits } = await supabase
        .from('comment_edits')
        .select('id, comment_id, body, tag, edited_at')
        .in('comment_id', edited)
        .order('edited_at', { ascending: true })
      for (const e of edits ?? []) {
        const arr = historyById.get(e.comment_id as string) ?? []
        arr.push({
          id: e.id as string,
          body: e.body as string,
          tag: (e.tag as CommentTag | null) ?? null,
          edited_at: e.edited_at as string,
        })
        historyById.set(e.comment_id as string, arr)
      }
    }
  }

  const now = Date.now()
  const comments: CommentView[] = list.map((c) => {
    const files = (c.comment_files ?? []).map((f) => ({
      id: f.id,
      name: f.name,
      mime: f.mime,
      size: Number(f.size),
      kind: f.kind as FileKind,
      url: urlByPath.get(f.path) ?? null,
    }))
    const like = likeById.get(c.id)
    const ageDays = (now - new Date(c.created_at).getTime()) / 86_400_000
    const left = Math.max(0, Math.ceil(COMMENT_CONFIG.filesKeepDays - ageDays))
    return {
      id: c.id,
      userId: c.user_id,
      parentId: c.parent_id,
      author: avatarUserFrom(c.profiles) ?? { name: 'Someone' },
      body: c.body,
      tag: (c.tag as CommentTag | null) ?? null,
      mentionEveryone: c.mention_everyone,
      mentions: (c.mentions ?? []).map((id) => ({ id, name: nameById.get(id) ?? 'someone' })),
      createdAt: c.created_at,
      editedAt: c.edited_at,
      deletedAt: c.deleted_at,
      files,
      likeCount: Number(like?.like_count ?? 0),
      likedByMe: Boolean(like?.liked_by_me),
      recentLikers: like?.recent ?? [],
      filesDaysLeft:
        isStaff && files.length > 0 && !c.files_kept && !c.deleted_at ? left : null,
      filesKept: c.files_kept,
      filesRemoved: Boolean(c.files_removed_at),
      history: historyById.get(c.id) ?? [],
    }
  })

  return { comments, people }
}
