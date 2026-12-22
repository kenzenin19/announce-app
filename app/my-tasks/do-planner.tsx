'use client'

import { useRef, useState, useTransition } from 'react'
import { CalendarPlus, Pencil } from 'lucide-react'
import { setDoDate, clearDoDate } from '@/app/announcements/do-date-actions'

// Turns a saved time into the "YYYY-MM-DDTHH:mm" text a datetime-local box needs (viewer's timezone).
function toLocalInput(iso: string) {
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

// Set, change or remove my do date for one announcement. Opens on tap (or at once when asked to).
export function DoPlanner({
  announcementId,
  dueAt,
  doAt,
  startOpen = false,
}: {
  announcementId: string
  dueAt: string | null
  doAt: string | null
  startOpen?: boolean
}) {
  const planned = Boolean(doAt)
  const [open, setOpen] = useState(startOpen)
  // Only created once the box opens (in the browser), so it uses the viewer's own timezone
  const [value, setValue] = useState(() => (startOpen && doAt ? toLocalInput(doAt) : ''))
  const [err, setErr] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const ref = useRef<HTMLDivElement>(null)

  const afterDue = value && dueAt && new Date(value).getTime() > new Date(dueAt).getTime()

  function openIt() {
    setValue(doAt ? toLocalInput(doAt) : '')
    setErr(null)
    setOpen(true)
  }

  function save() {
    if (!value) return setErr('Pick a date and time first.')
    startTransition(async () => {
      const res = await setDoDate(announcementId, new Date(value).toISOString())
      if (res.error) setErr(res.error)
      else setOpen(false)
    })
  }

  function clear() {
    startTransition(async () => {
      const res = await clearDoDate(announcementId)
      if (res.error) setErr(res.error)
      else setOpen(false)
    })
  }

  if (!open) {
    return (
      <button type="button" className="btn btn-secondary btn-sm" onClick={openIt}>
        {planned ? (
          <Pencil size={14} strokeWidth={1.75} aria-hidden="true" />
        ) : (
          <CalendarPlus size={14} strokeWidth={1.75} aria-hidden="true" />
        )}
        {planned ? 'Change' : 'Set do date'}
      </button>
    )
  }

  return (
    <div className="planner" ref={ref}>
      <input
        type="datetime-local"
        className="input"
        value={value}
        aria-label="Do date and time"
        onChange={(e) => {
          setValue(e.target.value)
          setErr(null)
        }}
        autoFocus
      />
      {afterDue && <p className="hint" style={{ color: 'var(--warn-ink)' }}>This is after the due date.</p>}
      <div className="planner-actions">
        <button type="button" className="btn btn-primary btn-sm" onClick={save} disabled={pending}>
          {pending ? 'Saving...' : planned ? 'Update' : 'Plan it'}
        </button>
        {planned && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={clear} disabled={pending}>
            Remove
          </button>
        )}
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setOpen(false)} disabled={pending}>
          Cancel
        </button>
      </div>
      {err && <p className="err" role="alert">{err}</p>}
    </div>
  )
}
