'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { chooseGender } from '@/app/welcome/actions'
import './gender-picker.css'

// "Male or Female?" Two big buttons. The server then hands out a random free avatar.
export function GenderPicker() {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [chosen, setChosen] = useState<string | null>(null)
  const [pending, start] = useTransition()

  function pick(gender: 'male' | 'female') {
    setError(null)
    setChosen(gender)
    start(async () => {
      const res = await chooseGender(gender)
      if (res.error) {
        setError(res.error)
        setChosen(null)
        return
      }
      router.refresh()
    })
  }

  return (
    <div>
      <div className="gender-grid" role="group" aria-label="Male or female">
        <button
          type="button"
          className="gender-btn"
          onClick={() => pick('male')}
          disabled={pending}
          aria-busy={pending && chosen === 'male'}
        >
          <span className="gender-sym" aria-hidden="true">
            ♂
          </span>
          Male
        </button>
        <button
          type="button"
          className="gender-btn"
          onClick={() => pick('female')}
          disabled={pending}
          aria-busy={pending && chosen === 'female'}
        >
          <span className="gender-sym" aria-hidden="true">
            ♀
          </span>
          Female
        </button>
      </div>
      {pending && (
        <p className="hint" role="status" style={{ marginTop: 12 }}>
          Finding your avatar…
        </p>
      )}
      {error && (
        <p className="err" role="alert" style={{ marginTop: 12 }}>
          {error}
        </p>
      )}
    </div>
  )
}
