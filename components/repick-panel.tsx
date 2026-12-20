'use client'

import { useRef, useState, useTransition } from 'react'
import { requestRepick } from '@/app/admin/subjects/actions'
import './subject-picker.css'

// Admin only: make everyone confirm their courses again before they can use the app.
export function RepickPanel() {
  const dlg = useRef<HTMLDialogElement>(null)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [pending, start] = useTransition()

  function go() {
    dlg.current?.close()
    setMsg(null)
    start(async () => {
      const res = await requestRepick()
      setMsg(
        res.error
          ? { ok: false, text: res.error }
          : {
              ok: true,
              text: `Done. ${res.count ?? 0} ${res.count === 1 ? 'person has' : 'people have'} to pick their courses before they can continue.`,
            }
      )
    })
  }

  return (
    <section className="panel panel-pad" aria-labelledby="repick-h">
      <h2 className="panel-h" id="repick-h">
        Ask everyone to pick courses again
      </h2>
      <p className="hint" style={{ margin: '4px 0 0' }}>
        Everyone has to confirm their courses before they can use the app. Their
        current picks stay ticked. Nothing is marked done.
      </p>
      <div className="pick-actions">
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => dlg.current?.showModal()}
          disabled={pending}
        >
          {pending ? 'Working…' : 'Ask everyone to pick again'}
        </button>
      </div>
      {msg && (
        <p className={msg.ok ? 'ok' : 'err'} role={msg.ok ? 'status' : 'alert'}>
          {msg.text}
        </p>
      )}

      <dialog ref={dlg} className="pick-dialog" aria-labelledby="repick-confirm-h">
        <h2 className="panel-h" id="repick-confirm-h">
          Are you sure?
        </h2>
        <p className="hint" style={{ margin: '6px 0 0' }}>
          Every member has to pick their courses on their next visit. They cannot use the
          app until they do.
        </p>
        <div className="pick-actions">
          <button type="button" className="btn btn-primary" onClick={go}>
            Yes, ask everyone
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => dlg.current?.close()}
          >
            Cancel
          </button>
        </div>
      </dialog>
    </section>
  )
}
