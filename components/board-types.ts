import type { AvatarUser } from '@/lib/avatars'

export type BoardItem = {
  id: string
  title: string
  body: string
  due_at: string | null
  created_at: string
  updated_at: string | null
  subject: string | null
  kind: string | null
  platform: string | null
  author: string | null
  authorAvatar: AvatarUser | null
  commentCount: number
  doAt: string | null
  done: boolean
  doneAt: string | null
  isNew: boolean
  canEdit: boolean
}
