'use client'

import Link from 'next/link'
import { useActionState, useEffect, useRef } from 'react'
import { saveNotice } from './actions'

export type NoticeInitial = {
  id: string
  title: string
  body: string
  style: string
  ends_at: string | null
}

// "2026-12-25T09:00" in the browser's own timezone, which is what the
// datetime-local box expects.
function toLocalInput(iso: string) {
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(
    d.getHours()
  )}:${p(d.getMinutes())}`
}

export function NoticeForm({ initial }: { initial?: NoticeInitial }) {
  const editing = Boolean(initial)
  const [state, formAction, pending] = useActionState(
    saveNotice.bind(null, initial?.id ?? null),
    undefined
  )

  // The box gives a time with no timezone. We turn it into a full time in the
  // browser (when you press the button) so the server stores the right moment.
  const endsRef = useRef<HTMLInputElement>(null)
  const initialEnds = initial?.ends_at ?? null
  useEffect(() => {
    if (endsRef.current && initialEnds) {
      endsRef.current.value = toLocalInput(initialEnds)
    }
  }, [initialEnds])

  function submit(formData: FormData) {
    const v = endsRef.current?.value ?? ''
    formData.set('ends_at', v ? new Date(v).toISOString() : '')
    formAction(formData)
  }

  return (
    <form action={submit} className="form">
      <div className="field">
        <label htmlFor="n-title">Title (optional)</label>
        <input
          id="n-title"
          name="title"
          className="input"
          maxLength={120}
          defaultValue={initial?.title ?? ''}
        />
      </div>

      <div className="field">
        <label htmlFor="n-body">Text</label>
        <textarea
          id="n-body"
          name="body"
          rows={5}
          required
          maxLength={2000}
          className="textarea"
          defaultValue={initial?.body ?? ''}
        />
      </div>

      <div className="field-row">
        <div className="field">
          <label htmlFor="n-style">Show as</label>
          <select
            id="n-style"
            name="style"
            className="input select"
            defaultValue={initial?.style === 'popup' ? 'popup' : 'banner'}
          >
            <option value="banner">Banner on the board</option>
            <option value="popup">Pop-up when the app opens</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="n-ends">Ends on (optional)</label>
          <input id="n-ends" type="datetime-local" className="input" ref={endsRef} />
        </div>
      </div>

      <label className="nt-check">
        <input type="checkbox" name="notify" />
        <span>
          Also notify everyone
          <span className="hint"> (a bell item, and a push for people on Default)</span>
        </span>
      </label>

      {state?.error && (
        <p className="err" role="alert">
          {state.error}
        </p>
      )}

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? 'Saving...' : editing ? 'Save changes' : 'Publish notice'}
        </button>
        {editing && (
          <Link href="/admin/notices" className="btn btn-secondary">
            Cancel
          </Link>
        )}
      </div>
    </form>
  )
}
