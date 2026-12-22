'use client'

import { useEffect, useState } from 'react'
import type { CommentView, PersonView } from '@/lib/comments'
import { CommentComposer } from './comment-composer'
import { CommentItem } from './comment-item'


type Filter = 'all' | 'reviewer' | 'sauce'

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
  const [filter, setFilter] = useState<Filter>('all')

  // Opened from a notification: jump to that comment
  useEffect(() => {
    const go = () => {
      const m = /^#c-([0-9a-f-]{36})$/i.exec(window.location.hash)
      if (!m) return
      const el = document.getElementById(`c-${m[1]}`)
      if (!el) return
      el.scrollIntoView({ block: 'center' })
      el.classList.add('cm-flash')
      setTimeout(() => el.classList.remove('cm-flash'), 2200)
    }
    const t = setTimeout(go, 150)
    window.addEventListener('hashchange', go)
    return () => {
      clearTimeout(t)
      window.removeEventListener('hashchange', go)
    }
  }, [])

  const live = comments.filter((c) => !c.deletedAt)
  const shown = comments.filter((c) => filter === 'all' || c.tag === filter)
  const reviewers = live.filter((c) => c.tag === 'reviewer').length
  const sauces = live.filter((c) => c.tag === 'sauce').length

  return (
    <section className="cm" aria-label="Comments">
      <div className="cm-top">
        <h2 className="cm-title">Comments{live.length > 0 ? ` · ${live.length}` : ''}</h2>
        {(reviewers > 0 || sauces > 0) && (
          <div className="cm-filter" role="group" aria-label="Filter comments">
            <button type="button" aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>All</button>
            <button type="button" aria-pressed={filter === 'reviewer'} onClick={() => setFilter('reviewer')}>Reviewer {reviewers}</button>
            <button type="button" aria-pressed={filter === 'sauce'} onClick={() => setFilter('sauce')}>Sauce {sauces}</button>
          </div>
        )}
      </div>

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

      <CommentComposer announcementId={announcementId} people={people} me={me} canEveryone={canEveryone} />
    </section>
  )
}
