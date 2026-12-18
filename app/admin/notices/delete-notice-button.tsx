'use client'

import { deleteNotice } from './actions'

export function DeleteNoticeButton({ id, label }: { id: string; label: string }) {
  return (
    <form
      action={deleteNotice.bind(null, id)}
      onSubmit={(e) => {
        if (!confirm(`Delete the notice "${label}"? This cannot be undone.`)) {
          e.preventDefault()
        }
      }}
    >
      <button type="submit" className="btn btn-danger btn-sm">
        Delete
      </button>
    </form>
  )
}
