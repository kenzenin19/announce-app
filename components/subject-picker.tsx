'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { saveMySubjects } from '@/app/welcome/actions'
import './subject-picker.css'

// Tap the subjects you take. Used on the first-time screen and in Settings.
export function SubjectPicker({
  subjects,
  initial,
  first = false,
}: {
  subjects: string[]
  initial: string[]
  first?: boolean
}) {
  const router = useRouter()
  const [chosen, setChosen] = useState<string[]>(initial)
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null)
  const [pending, start] = useTransition()

  function toggle(s: string) {
    setStatus(null)
    setChosen((c) => (c.includes(s) ? c.filter((x) => x !== s) : [...c, s]))
  }

  function save() {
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

  return (
    <div>
      <div className="pick-grid" role="group" aria-label="Subjects">
        {subjects.map((s) => (
          <button
            key={s}
            type="button"
            className="pick-chip"
            aria-pressed={chosen.includes(s)}
            onClick={() => toggle(s)}
            disabled={pending}
          >
            {s}
          </button>
        ))}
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
          onClick={save}
          disabled={pending || chosen.length === 0}
        >
          {pending ? 'Saving…' : first ? 'Continue' : 'Save subjects'}
        </button>
        {chosen.length === 0 && <span className="hint">Pick at least one.</span>}
      </div>
      {status && (
        <p className={status.ok ? 'ok' : 'err'} role={status.ok ? 'status' : 'alert'}>
          {status.text}
        </p>
      )}
    </div>
  )
}
