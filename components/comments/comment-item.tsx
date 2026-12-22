'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Heart, Pencil, Trash2, FileText, Download, X, History, Pin } from 'lucide-react'
import { Avatar } from '@/components/avatar'
import { formatShort } from '@/lib/format'
import { COMMENT_CONFIG, COMMENT_TAGS, fileSizeLabel, type CommentTag } from '@/lib/comments-config'
import type { CommentView, LikerView, PersonView } from '@/lib/comments'
import {
  deleteComment,
  editComment,
  getCommentLikers,
  keepCommentFiles,
  removeCommentFile,
  toggleCommentLike,
} from '@/app/announcements/[id]/comment-actions'
import { findMentions, splitMentions } from './mentions'
import { Modal } from './modal'
import { Lightbox } from './lightbox'

export function CommentItem({
  c,
  announcementId,
  people,
  me,
  isStaff,
  isReply = false,
  onReply,
}: {
  c: CommentView
  announcementId: string
  people: PersonView[]
  me: PersonView
  isStaff: boolean
  isReply?: boolean
  onReply?: (c: CommentView) => void
}) {
  const router = useRouter()
  const [, startTransition] = useTransition()
  const refresh = () => startTransition(() => router.refresh())

  const mine = c.userId === me.id
  const deleted = Boolean(c.deletedAt)

  const [liked, setLiked] = useState(c.likedByMe)
  const [count, setCount] = useState(c.likeCount)
  const [recent, setRecent] = useState<LikerView[]>(c.recentLikers)
  const [likers, setLikers] = useState<PersonView[] | null>(null)
  const [history, setHistory] = useState(false)
  const [lightbox, setLightbox] = useState<number | null>(null)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(c.body)
  const [draftTag, setDraftTag] = useState<CommentTag | null>(c.tag)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  // Keep the server's numbers when fresh data arrives
  const [seen, setSeen] = useState(c)
  if (seen !== c) {
    setSeen(c)
    setLiked(c.likedByMe)
    setCount(c.likeCount)
    setRecent(c.recentLikers)
  }

  async function like() {
    const wasLiked = liked
    setLiked(!wasLiked)
    setCount((n) => n + (wasLiked ? -1 : 1))
    setRecent((r) =>
      wasLiked
        ? r.filter((x) => x.id !== me.id)
        : [{ id: me.id, name: me.name, avatar_key: me.avatar_key ?? null, avatar_url: me.avatar_url ?? null }, ...r].slice(0, 3)
    )
    const res = await toggleCommentLike(c.id)
    if (res.error) {
      setLiked(wasLiked)
      setCount(c.likeCount)
      setRecent(c.recentLikers)
    } else {
      refresh()
    }
  }

  async function openLikers() {
    if (count === 0) return
    const { people: list } = await getCommentLikers(c.id)
    setLikers(list as PersonView[])
  }

  async function save() {
    const body = draft.trim()
    if (!body && c.files.length === 0) {
      setError('Write something, or delete the comment.')
      return
    }
    setBusy(true)
    setError(null)
    const res = await editComment(
      announcementId,
      c.id,
      body,
      draftTag,
      findMentions(body, people, me.id).slice(0, COMMENT_CONFIG.maxMentions)
    )
    setBusy(false)
    if (res.error) return setError(res.error)
    setEditing(false)
    refresh()
  }

  async function dropFile(fileId: string) {
    if (!window.confirm('Remove this file from your comment?')) return
    const res = await removeCommentFile(announcementId, c.id, fileId)
    if (res.error) return setError(res.error)
    refresh()
  }

  async function remove() {
    const text = mine ? 'Delete your comment?' : `Delete ${c.author.name}'s comment?`
    if (!window.confirm(text)) return
    const res = await deleteComment(announcementId, c.id)
    if (res.error) return setError(res.error)
    refresh()
  }

  async function keep(keepIt: boolean) {
    const res = await keepCommentFiles(announcementId, c.id, keepIt)
    if (res.error) return setError(res.error)
    refresh()
  }

  const photos = c.files
    .filter((f) => f.kind === 'image' && f.url)
    .map((f) => ({ id: f.id, url: f.url as string, name: f.name }))
  const pieces = splitMentions(c.body, c.mentions.map((m) => m.name))
  const tagLabel = COMMENT_TAGS.find((t) => t.id === c.tag)?.label

  return (
    <li id={`c-${c.id}`} className={`cm-item${isReply ? ' cm-reply' : ''}${deleted ? ' cm-deleted' : ''}`}>
      <Avatar user={c.author} size={isReply ? 24 : 32} border={false} className="cm-av" />
      <div className="cm-main">
        <div className="cm-head">
          <span className="cm-name">{c.author.name}</span>
          {tagLabel && <span className={`cm-tag cm-tag-${c.tag}`}>{tagLabel}</span>}
          {c.mentionEveryone && <span className="cm-tag cm-tag-everyone">@everyone</span>}
          <span className="cm-time">{formatShort(c.createdAt)}</span>
          {c.editedAt &&
            (isStaff && c.history.length > 0 ? (
              <button type="button" className="cm-edited cm-edited-btn" onClick={() => setHistory(true)}>
                <History size={12} aria-hidden="true" /> edited
              </button>
            ) : (
              <span className="cm-edited">edited</span>
            ))}
        </div>

        {deleted && <p className="cm-note">Deleted. Only admins and mods can see this.</p>}

        {editing ? (
          <div className="cm-edit">
            <textarea value={draft} maxLength={COMMENT_CONFIG.maxLength} rows={3} onChange={(e) => setDraft(e.target.value)} aria-label="Edit comment" />
            {!isReply && (
            <div className="cm-chips">
              <button type="button" className="cm-chip" aria-pressed={draftTag === null} onClick={() => setDraftTag(null)}>Comment</button>
              {COMMENT_TAGS.map((t) => (
                <button key={t.id} type="button" className={`cm-chip cm-chip-${t.id}`} aria-pressed={draftTag === t.id} onClick={() => setDraftTag(t.id)}>{t.label}</button>
              ))}
            </div>
            )}
            {c.files.length > 0 && (
              <ul className="cm-edit-files">
                {c.files.map((f) => (
                  <li key={f.id}>
                    <span>{f.name}</span>
                    <button type="button" className="cm-icon-btn" onClick={() => dropFile(f.id)} aria-label={`Remove ${f.name}`}>
                      <X size={14} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <div className="cm-edit-actions">
              <button type="button" className="btn btn-primary btn-sm" onClick={save} disabled={busy}>Save</button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setEditing(false); setDraft(c.body); setDraftTag(c.tag); setError(null) }}>Cancel</button>
            </div>
          </div>
        ) : (
          c.body && (
            <p className="cm-body">
              {pieces.map((p, i) =>
                p.mention ? <span key={i} className="cm-mention">{p.text}</span> : <span key={i}>{p.text}</span>
              )}
            </p>
          )
        )}

        {c.files.length > 0 && !editing && (
          <div className="cm-files">
            {c.files.map((f) =>
              !f.url ? null : f.kind === 'image' ? (
                <button key={f.id} type="button" className="cm-img" onClick={() => setLightbox(photos.findIndex((x) => x.id === f.id))} aria-label={`Open ${f.name}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={f.url} alt={f.name} loading="lazy" />
                </button>
              ) : f.kind === 'video' ? (
                <video key={f.id} className="cm-video" src={f.url} controls preload="metadata" playsInline />
              ) : (
                <a key={f.id} className="cm-file" href={f.url} target="_blank" rel="noopener noreferrer" download={f.name}>
                  <FileText size={18} aria-hidden="true" />
                  <span className="cm-file-name">{f.name}</span>
                  <small>{fileSizeLabel(f.size)}</small>
                  <Download size={14} aria-hidden="true" />
                </a>
              )
            )}
          </div>
        )}
        {c.filesRemoved && c.files.length === 0 && !deleted && (
          <p className="cm-note">Files removed after {COMMENT_CONFIG.filesKeepDays} days.</p>
        )}

        {isStaff && c.filesDaysLeft !== null && (
          <p className="cm-staff">
            Files will be deleted in {c.filesDaysLeft} day{c.filesDaysLeft === 1 ? '' : 's'}.
            <button type="button" onClick={() => keep(true)}><Pin size={12} aria-hidden="true" /> Keep</button>
          </p>
        )}
        {isStaff && c.filesKept && c.files.length > 0 && !deleted && (
          <p className="cm-staff">
            Files are kept.
            <button type="button" onClick={() => keep(false)}>Stop keeping</button>
          </p>
        )}

        {!deleted && !editing && (
          <div className="cm-actions">
            <button type="button" className={`cm-like${liked ? ' is-liked' : ''}`} aria-pressed={liked} onClick={like} aria-label={liked ? 'Unlike' : 'Like'}>
              <Heart size={16} aria-hidden="true" fill={liked ? 'currentColor' : 'none'} />
            </button>
            {count > 0 && (
              <button type="button" className="cm-likers" onClick={openLikers} aria-label={`${count} like${count === 1 ? '' : 's'}. See who liked`}>
                <span className="cm-stack" aria-hidden="true">
                  {recent.map((p) => (
                    <Avatar key={p.id} user={p} size={16} border={false} />
                  ))}
                </span>
                <span>{count}</span>
              </button>
            )}
            {onReply && (
              <button type="button" className="cm-replybtn" onClick={() => onReply(c)}>
                Reply
              </button>
            )}
            <span className="cm-spacer" />
            {mine && (
              <button type="button" className="cm-icon-btn" onClick={() => setEditing(true)} aria-label="Edit comment">
                <Pencil size={15} aria-hidden="true" />
              </button>
            )}
            {(mine || isStaff) && (
              <button type="button" className="cm-icon-btn" onClick={remove} aria-label="Delete comment">
                <Trash2 size={15} aria-hidden="true" />
              </button>
            )}
          </div>
        )}
        {error && <p className="err cm-msg">{error}</p>}
      </div>

      {likers && (
        <Modal title={`Liked by ${likers.length}`} onClose={() => setLikers(null)}>
          <ul className="cm-people">
            {likers.map((p) => (
              <li key={p.id}>
                <Avatar user={p} size={32} />
                <span>{p.name}</span>
              </li>
            ))}
          </ul>
        </Modal>
      )}

      {history && (
        <Modal title="Earlier versions" onClose={() => setHistory(false)}>
          <ul className="cm-history">
            {[...c.history].reverse().map((h) => (
              <li key={h.id}>
                <small>
                  {formatShort(h.edited_at)}
                  {h.tag ? ` · ${COMMENT_TAGS.find((t) => t.id === h.tag)?.label}` : ''}
                </small>
                <p>{h.body || '(no text)'}</p>
              </li>
            ))}
          </ul>
        </Modal>
      )}

      {lightbox !== null && photos.length > 0 && (
        <Lightbox images={photos} start={Math.max(0, lightbox)} onClose={() => setLightbox(null)} />
      )}
    </li>
  )
}
