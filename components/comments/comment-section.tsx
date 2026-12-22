'use client'

import { useEffect, useState } from 'react'
import { ChevronRight, MessageCircle, X } from 'lucide-react'
import type { CommentView, PersonView } from '@/lib/comments'
import { CommentComposer } from './comment-composer'
import { CommentItem } from './comment-item'

type Filter = 'all' | 'reviewer' | 'sauce'

// Closed: one line on the post ("💬 3 comments"). Tap it and the comments open in a sheet with the
// comment box at the bottom (like Facebook Lite).
export function CommentSection({
  announcementId,
  comments,
  people,
  me,
  isStaff,
  canEveryone,
}: {
  announcementId: string
  comments: CommentView[]
  people: PersonView[]
  me: PersonView
  isStaff: boolean
  canEveryone: boolean
}) {
  const [open, setOpen] = useState(false)
  const [filter, setFilter] = useState<Filter>('all')
  // The part of the screen that is really visible (shrinks when the keyboard opens)
  const [vv, setVv] = useState<{ top: number; height: number } | null>(null)

  // Opened from a notification (#c-<id>): open the sheet and jump to that comment
  useEffect(() => {
    const go = () => {
      const m = /^#c-([0-9a-f-]{36})$/i.exec(window.location.hash)
      if (!m) return
      setOpen(true)
      setTimeout(() => {
        const el = document.getElementById(`c-${m[1]}`)
        if (!el) return
        el.scrollIntoView({ block: 'center' })
        el.classList.add('cm-flash')
        setTimeout(() => el.classList.remove('cm-flash'), 2200)
      }, 200)
    }
    const t = setTimeout(go, 100)
    window.addEventListener('hashchange', go)
    return () => {
      clearTimeout(t)
      window.removeEventListener('hashchange', go)
    }
  }, [])

  // Page behind the sheet does not scroll; Escape closes
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const v = window.visualViewport
    const measure = () => v && setVv({ top: v.offsetTop, height: v.height })
    const first = requestAnimationFrame(measure)
    v?.addEventListener('resize', measure)
    v?.addEventListener('scroll', measure)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      cancelAnimationFrame(first)
      v?.removeEventListener('resize', measure)
      v?.removeEventListener('scroll', measure)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const live = comments.filter((c) => !c.deletedAt)
  const shown = comments.filter((c) => filter === 'all' || c.tag === filter)
  const reviewers = live.filter((c) => c.tag === 'reviewer').length
  const sauces = live.filter((c) => c.tag === 'sauce').length

  return (
    <>
      <button type="button" className="cm-open" onClick={() => setOpen(true)} aria-haspopup="dialog">
        <span>
          <MessageCircle size={18} strokeWidth={1.75} aria-hidden="true" />
          {live.length === 0 ? 'Add a comment' : `${live.length} comment${live.length === 1 ? '' : 's'}`}
        </span>
        <span className="cm-open-view">
          {live.length === 0 ? '' : 'View'} <ChevronRight size={16} aria-hidden="true" />
        </span>
      </button>

      {open && (
        <div
          className="cm-sheet-back"
          style={vv ? { top: vv.top, height: vv.height, bottom: 'auto' } : undefined}
          onClick={() => setOpen(false)}
        >
          <section
            className="cm-sheet"
            role="dialog"
            aria-modal="true"
            aria-label="Comments"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="cm-grab" aria-hidden="true" />
            <div className="cm-top">
              <h2 className="cm-title">Comments{live.length > 0 ? ` · ${live.length}` : ''}</h2>
              <button type="button" className="cm-icon-btn" onClick={() => setOpen(false)} aria-label="Close comments">
                <X size={20} aria-hidden="true" />
              </button>
            </div>
            {(reviewers > 0 || sauces > 0) && (
              <div className="cm-filter" role="group" aria-label="Filter comments">
                <button type="button" aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>All</button>
                <button type="button" aria-pressed={filter === 'reviewer'} onClick={() => setFilter('reviewer')}>Reviewer {reviewers}</button>
                <button type="button" aria-pressed={filter === 'sauce'} onClick={() => setFilter('sauce')}>Sauce {sauces}</button>
              </div>
            )}

            <div className="cm-scroll">
              {shown.length === 0 ? (
                <p className="hint cm-empty">
                  {comments.length === 0 ? 'No comments yet. Start the conversation.' : 'Nothing here.'}
                </p>
              ) : (
                <ul className="cm-list">
                  {shown.map((c) => (
                    <CommentItem key={c.id} c={c} announcementId={announcementId} people={people} me={me} isStaff={isStaff} />
                  ))}
                </ul>
              )}
            </div>

            <CommentComposer announcementId={announcementId} people={people} me={me} canEveryone={canEveryone} />
          </section>
        </div>
      )}
    </>
  )
}
