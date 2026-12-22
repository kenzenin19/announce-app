import type { AvatarUser } from '@/lib/avatars'
import type { CommentTag, FileKind } from '@/lib/comments-config'

// What the browser gets for one comment (built on the server in lib/comments-server.ts).
export type CommentFileView = {
  id: string
  name: string
  mime: string
  size: number
  kind: FileKind
  url: string | null
}

export type LikerView = { id: string; name: string; avatar_key: string | null; avatar_url: string | null }

export type EditView = { id: string; body: string; tag: CommentTag | null; edited_at: string }

export type CommentView = {
  id: string
  userId: string
  parentId: string | null
  author: AvatarUser
  body: string
  tag: CommentTag | null
  mentionEveryone: boolean
  mentions: { id: string; name: string }[]
  createdAt: string
  editedAt: string | null
  deletedAt: string | null
  files: CommentFileView[]
  likeCount: number
  likedByMe: boolean
  recentLikers: LikerView[]
  // staff only: files are scheduled for deletion
  filesDaysLeft: number | null
  filesKept: boolean
  filesRemoved: boolean
  // staff only: older versions of this comment
  history: EditView[]
}

export type PersonView = AvatarUser & { id: string }
