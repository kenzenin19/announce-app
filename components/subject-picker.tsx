'use client'

import { useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { saveMySubjects } from '@/app/welcome/actions'
import './subject-picker.css'

// Tap the courses you take. Used on the pick screen and in Settings.
// Saving asks "are you sure?" first.
export function SubjectPicker({
  subjects,
  longNames = {},
  initial,
  first = false,
  note,
}: {
  subjects: string[]
  longNames?: Record<string, string>
  initial: string[]
  first?: boolean
  note?: string
}) {
  const router = useRouter()
  const [chosen, setChosen] = useState<string[]>(initial)
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null)
  const [pending, start] = useTransition()
  const dlg = useRef<HTMLDialogElement>(null)

  function toggle(s: string) {
    setStatus(null)
    setChosen((c) => (c.includes(s) ? c.filter((x) => x !== s) : [...c, s]))
  }

  function save() {
    dlg.current?.close()
    setStatus(null)
    start(async () => {
      const res = await saveMySubjects(chosen)
      if (res.error) {
        setStatus({ ok: false, text: res.error })
        return
      }
      if (first) {
        router.replace('/')
        router.refresh()
      } else {
        setStatus({ ok: true, text: 'Saved.' })
        router.refresh()
      }
    })
  }

  const n = chosen.length

  return (
    <div>
      <p className="pick-count" aria-live="polite">
        {n}/{subjects.length} courses picked
      </p>
      <div className="pick-list" role="group" aria-label="Courses">
        {subjects.map((s) => {
          const on = chosen.includes(s)
          const long = longNames[s]
          return (
            <button
              key={s}
              type="button"
              className="pick-row"
              aria-pressed={on}
              onClick={() => toggle(s)}
              disabled={pending}
            >
              <span className="pick-box" aria-hidden="true">
                {on ? '✓' : ''}
              </span>
              <span className="pick-long">{long || s}</span>
              {long && <span className="pick-short">{s}</span>}
            </button>
          )
        })}
      </div>
      <div className="pick-tools">
        <button type="button" className="pick-link" onClick={() => setChosen(subjects)}>
          Select all
        </button>
        <button type="button" className="pick-link" onClick={() => setChosen([])}>
          Clear
        </button>
      </div>
      <div className="pick-actions">
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => dlg.current?.showModal()}
          disabled={pending || n === 0}
        >
          {pending ? 'Saving…' : first ? 'Continue' : 'Save courses'}
        </button>
        {n === 0 && <span className="hint">Pick at least one.</span>}
      </div>
      {status && (
        <p className={status.ok ? 'ok' : 'err'} role={status.ok ? 'status' : 'alert'}>
          {status.text}
        </p>
      )}

      <dialog ref={dlg} className="pick-dialog" aria-labelledby="pick-confirm-h">
        <h2 className="panel-h" id="pick-confirm-h">
          Are you sure?
        </h2>
        <p className="hint" style={{ margin: '6px 0 0' }}>
          You picked {n} of {subjects.length} courses. You will only see these on the list
          and calendar, and only these will send you notifications.
          {note ? ` ${note}` : ''}
        </p>
        <div className="pick-actions">
          <button type="button" className="btn btn-primary" onClick={save}>
            Yes, save
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => dlg.current?.close()}
          >
            Go back
          </button>
        </div>
      </dialog>
    </div>
  )
}
