'use client'

import { useState, useTransition } from 'react'
import { removeAvatarPhoto } from './actions'

// Admin: take down someone's uploaded photo (they go back to the robot).
export function RemovePhotoButton({ userId, name }: { userId: string; name: string }) {
  const [error, setError] = useState<string | null>(null)
  const [pending, start] = useTransition()

  function run() {
    if (!confirm(`Remove the photo of ${name}? They will get the robot avatar.`)) return
    setError(null)
    start(async () => {
      const res = await removeAvatarPhoto(userId)
      if (res.error) setError(res.error)
    })
  }

  return (
    <div>
      <button type="button" className="btn btn-danger btn-sm" onClick={run} disabled={pending}>
        {pending ? 'Removing…' : 'Remove photo'}
      </button>
      {error && (
        <p className="err" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
