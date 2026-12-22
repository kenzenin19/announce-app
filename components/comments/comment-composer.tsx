'use client'

import { useEffect, useMemo, useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Paperclip, Send, X, FileText, Megaphone, ChevronDown, Check } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Avatar } from '@/components/avatar'
import {
  COMMENT_CONFIG,
  COMMENT_TAGS,
  FILE_ACCEPT,
  fileSizeLabel,
  mimeFor,
  type CommentTag,
} from '@/lib/comments-config'
import type { PersonView } from '@/lib/comments'
import { discardComment, finishUploads, postComment } from '@/app/announcements/[id]/comment-actions'
import { findMentions } from './mentions'
import { shrinkImage } from './shrink-image'

type Picked = { key: string; file: File; preview: string | null }

export function CommentComposer({
  announcementId,
  people,
  me,
  canEveryone,
  replyTo,
  onCancelReply,
}: {
  announcementId: string
  people: PersonView[]
  me: PersonView
  canEveryone: boolean
  replyTo: { id: string; name: string } | null
  onCancelReply: () => void
}) {
  const router = useRouter()
  const supabase = useMemo(() => createClient(), [])
  const [text, setText] = useState('')
  const [tag, setTag] = useState<CommentTag | null>(null)
  const [everyone, setEveryone] = useState(false)
  const [picked, setPicked] = useState<Picked[]>([])
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [query, setQuery] = useState<string | null>(null)
  const [menu, setMenu] = useState(false)
  const [, startTransition] = useTransition()
  const areaRef = useRef<HTMLTextAreaElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  // Tapping Reply: put @Name in the box and focus it
  const replyId = replyTo?.id ?? null
  const replyName = replyTo?.name ?? null
  useEffect(() => {
    if (!replyId || !replyName) return
    const t = setTimeout(() => {
      setText((cur) => (cur.trim() === '' ? `@${replyName} ` : cur))
      const el = areaRef.current
      el?.focus()
    }, 50)
    return () => clearTimeout(t)
  }, [replyId, replyName])

  const typeRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!menu) return
    const close = (e: MouseEvent | TouchEvent) => {
      if (!typeRef.current?.contains(e.target as Node)) setMenu(false)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('touchstart', close)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('touchstart', close)
    }
  }, [menu])

  const matches = useMemo(() => {
    if (query === null) return []
    const q = query.toLowerCase()
    return people
      .filter((p) => p.id !== me.id && p.name && p.name.toLowerCase().includes(q))
      .slice(0, 6)
  }, [query, people, me.id])

  function grow() {
    const el = areaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`
  }

  function onChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    setText(e.target.value)
    const upto = e.target.value.slice(0, e.target.selectionStart ?? 0)
    const m = /(^|\s)@([^\s@]{0,30})$/.exec(upto)
    setQuery(m ? m[2] : null)
    grow()
  }

  function pick(p: PersonView) {
    const el = areaRef.current
    const pos = el?.selectionStart ?? text.length
    const before = text.slice(0, pos).replace(/@([^\s@]{0,30})$/, `@${p.name} `)
    const next = before + text.slice(pos)
    setText(next)
    setQuery(null)
    requestAnimationFrame(() => {
      el?.focus()
      el?.setSelectionRange(before.length, before.length)
      grow()
    })
  }

  function onFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const list = Array.from(e.target.files ?? [])
    e.target.value = ''
    setError(null)
    const next = [...picked]
    for (const f of list) {
      if (next.length >= COMMENT_CONFIG.maxFiles) {
        setError(`You can attach up to ${COMMENT_CONFIG.maxFiles} files.`)
        break
      }
      if (!mimeFor(f.name, f.type)) {
        setError(`"${f.name}" is not a file type that can be attached.`)
        continue
      }
      if (f.size > COMMENT_CONFIG.maxFileBytes) {
        setError(`"${f.name}" is bigger than 24 MB.`)
        continue
      }
      next.push({
        key: `${f.name}-${f.size}-${f.lastModified}-${next.length}`,
        file: f,
        preview: f.type.startsWith('image/') ? URL.createObjectURL(f) : null,
      })
    }
    setPicked(next)
  }

  function dropFile(key: string) {
    setPicked((p) => {
      const gone = p.find((x) => x.key === key)
      if (gone?.preview) URL.revokeObjectURL(gone.preview)
      return p.filter((x) => x.key !== key)
    })
  }

  async function submit() {
    if (busy) return
    const body = text.trim()
    if (!body && picked.length === 0) return
    setError(null)
    setBusy('Posting…')

    // Shrink big photos first, so the size we report is the size we upload
    const files: File[] = []
    for (const p of picked) files.push(await shrinkImage(p.file))
    for (const f of files) {
      if (f.size > COMMENT_CONFIG.maxFileBytes) {
        setBusy(null)
        setError(`"${f.name}" is bigger than 24 MB.`)
        return
      }
    }

    const res = await postComment({
      announcementId,
      body,
      tag: replyTo ? null : tag,
      everyone: !replyTo && canEveryone && everyone,
      parentId: replyTo?.id ?? null,
      mentions: findMentions(body, people, me.id).slice(0, COMMENT_CONFIG.maxMentions),
      files: files.map((f) => ({ name: f.name, size: f.size, type: f.type })),
    })
    if (res.error || !res.commentId) {
      setBusy(null)
      setError(res.error ?? 'Could not post. Please try again.')
      return
    }

    const tickets = res.tickets ?? []
    if (tickets.length > 0) {
      const done: { path: string; name: string }[] = []
      let failed = false
      let failMsg = ''
      for (let i = 0; i < tickets.length; i++) {
        setBusy(`Uploading ${i + 1} of ${tickets.length}…`)
        const t = tickets[i]
        const { error } = await supabase.storage
          .from('comment-files')
          .uploadToSignedUrl(t.path, t.token, files[i], { contentType: t.mime })
        if (error) {
          failed = true
          failMsg = error.message
          break
        }
        done.push({ path: t.path, name: t.name })
      }
      const fin = failed ? { error: 'upload' } : await finishUploads(announcementId, res.commentId, done)
      if (!failed && fin.error) failMsg = fin.error
      if (failed || fin.error) {
        // Do not leave a half-posted comment behind
        await discardComment(announcementId, res.commentId)
        setBusy(null)
        setError(
          `The upload did not finish, so nothing was posted. ${failMsg ? `(${failMsg}) ` : ''}Please try again.`
        )
        startTransition(() => router.refresh())
        return
      }
    }

    picked.forEach((p) => p.preview && URL.revokeObjectURL(p.preview))
    setText('')
    setTag(null)
    setEveryone(false)
    setPicked([])
    setBusy(null)
    onCancelReply()
    if (areaRef.current) areaRef.current.style.height = 'auto'
    startTransition(() => router.refresh())
  }

  const canSend = !busy && (text.trim().length > 0 || picked.length > 0)

  return (
    <div className="cm-composer">
      {matches.length > 0 && (
        <ul className="cm-suggest" role="listbox" aria-label="People">
          {matches.map((p) => (
            <li key={p.id}>
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => pick(p)}>
                <Avatar user={p} size={24} border={false} />
                <span>{p.name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {picked.length > 0 && (
        <ul className="cm-picked">
          {picked.map((p) => (
            <li key={p.key}>
              {p.preview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.preview} alt="" />
              ) : (
                <span className="cm-picked-file">
                  <FileText size={18} aria-hidden="true" />
                  <small>{p.file.name}</small>
                </span>
              )}
              <small className="cm-picked-size">{fileSizeLabel(p.file.size)}</small>
              <button type="button" className="cm-picked-x" onClick={() => dropFile(p.key)} aria-label={`Remove ${p.file.name}`}>
                <X size={14} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {replyTo && (
        <div className="cm-replybar">
          <span>
            Replying to <b>{replyTo.name}</b>
          </span>
          <button type="button" className="cm-icon-btn" onClick={onCancelReply} aria-label="Cancel reply">
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="cm-row">
        <Avatar user={me} size={30} border={false} className="cm-me" />
        {!replyTo && (
        <div className="cm-typewrap" ref={typeRef}>
          <button
            type="button"
            className={`cm-type${tag ? ' is-set' : ''}${everyone ? ' is-everyone' : ''}`}
            aria-haspopup="menu"
            aria-expanded={menu}
            onClick={() => setMenu((m) => !m)}
          >
            {everyone ? '@everyone' : (COMMENT_TAGS.find((t) => t.id === tag)?.label ?? 'Comment')}
            <ChevronDown size={13} aria-hidden="true" />
          </button>
          {menu && (
            <div className="cm-typemenu" role="menu">
              <button type="button" role="menuitemradio" aria-checked={tag === null} onClick={() => { setTag(null); setMenu(false) }}>
                {tag === null && <Check size={14} aria-hidden="true" />} Comment
              </button>
              {COMMENT_TAGS.map((t) => (
                <button key={t.id} type="button" role="menuitemradio" aria-checked={tag === t.id} onClick={() => { setTag(t.id); setMenu(false) }}>
                  {tag === t.id && <Check size={14} aria-hidden="true" />} {t.label}
                </button>
              ))}
              {canEveryone && (
                <button
                  type="button"
                  role="switch"
                  aria-checked={everyone}
                  className="cm-typemenu-sep cm-switchrow"
                  onClick={() => setEveryone((v) => !v)}
                >
                  <span className="cm-switchtext">
                    <span><Megaphone size={14} aria-hidden="true" /> @everyone</span>
                    <small>{everyone ? 'Everyone will be notified' : 'Notify everyone'}</small>
                  </span>
                  <span className={`cm-switch${everyone ? ' on' : ''}`} aria-hidden="true" />
                </button>
              )}
            </div>
          )}
        </div>
        )}
        <div className="cm-box">
          <textarea
            ref={areaRef}
            value={text}
            rows={1}
            maxLength={COMMENT_CONFIG.maxLength}
            placeholder={replyTo ? `Reply to ${replyTo.name}…` : everyone ? 'Write to everyone…' : 'Write a comment…'}
            onChange={onChange}
            onFocus={() => setMenu(false)}
            onBlur={() => setTimeout(() => setQuery(null), 150)}
            aria-label="Comment"
          />
          <button type="button" className="cm-icon-btn" onClick={() => fileRef.current?.click()} aria-label="Attach photo, video or file" disabled={picked.length >= COMMENT_CONFIG.maxFiles}>
            <Paperclip size={18} aria-hidden="true" />
          </button>
          <input ref={fileRef} type="file" accept={FILE_ACCEPT} multiple hidden onChange={onFiles} />
        </div>
        <button type="button" className="cm-send" onClick={submit} disabled={!canSend} aria-label="Post comment" onMouseDown={(e) => e.preventDefault()}>
          <Send size={18} aria-hidden="true" />
        </button>
      </div>

      {(busy || error) && (
        <p className={error ? 'err cm-msg' : 'hint cm-msg'} role="status">
          {error ?? busy}
        </p>
      )}
    </div>
  )
}
