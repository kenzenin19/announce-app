'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Avatar } from '@/components/avatar'
import { setMyBorder } from '@/app/settings/avatar-actions'
import type { Role } from '@/lib/auth'
import type { AvatarUser } from '@/lib/avatars'
import './border-picker.css'

export type BorderCard = {
  key: string
  name: string
  style: 'cute' | 'cool' | 'staff'
  unlocked: boolean
  note: string | null
  needs: { label: string; value: number; target: number }[]
}

const STYLE_LABEL = { cute: 'Cute', cool: 'Cool', staff: 'Staff' } as const

// Settings > Borders. Unlocked borders can be worn; locked ones show their quest and progress.
// (Whether something is unlocked is decided on the server. This only displays it.)
export function BorderPicker({
  me,
  current,
  cards,
}: {
  me: AvatarUser
  current: string | null
  cards: BorderCard[]
  role: Role
}) {
  const router = useRouter()
  const [wearing, setWearing] = useState<string | null>(current)
  const [error, setError] = useState<string | null>(null)
  const [pending, start] = useTransition()

  function wear(key: string | null) {
    if (key === wearing) return
    const before = wearing
    setWearing(key)
    setError(null)
    start(async () => {
      const res = await setMyBorder(key)
      if (res.error) {
        setWearing(before)
        setError(res.error)
        return
      }
      router.refresh()
    })
  }

  const unlockedCount = cards.filter((c) => c.unlocked).length

  return (
    <section className="panel panel-pad" aria-labelledby="bd-h">
      <h2 className="panel-h" id="bd-h">
        Borders
      </h2>
      <p className="hint" style={{ margin: '4px 0 0' }}>
        {unlockedCount} of {cards.length} unlocked. Once unlocked, a border is yours for good.
      </p>

      <ul className="bd-grid">
        <li>
          <button
            type="button"
            className="bd-card bd-pick"
            aria-pressed={wearing === null}
            onClick={() => wear(null)}
            disabled={pending}
          >
            <span className="bd-art">
              <Avatar user={{ ...me, border_key: null }} size={52} />
            </span>
            <span className="bd-name">None</span>
            <span className="bd-sub">No border</span>
          </button>
        </li>

        {cards.map((c) => {
          const art = <Avatar user={{ ...me, border_key: c.key }} size={52} />
          if (c.unlocked) {
            return (
              <li key={c.key}>
                <button
                  type="button"
                  className="bd-card bd-pick"
                  aria-pressed={wearing === c.key}
                  onClick={() => wear(c.key)}
                  disabled={pending}
                >
                  <span className="bd-art">{art}</span>
                  <span className="bd-name">{c.name}</span>
                  <span className="bd-sub">
                    {STYLE_LABEL[c.style]} · {wearing === c.key ? 'Wearing' : 'Unlocked'}
                  </span>
                </button>
              </li>
            )
          }
          return (
            <li key={c.key}>
              <div className="bd-card bd-locked">
                <span className="bd-art bd-art-dim">{art}</span>
                <span className="bd-name">{c.name}</span>
                <span className="bd-sub">{STYLE_LABEL[c.style]} · Locked</span>
                {c.needs.length === 0 ? (
                  <span className="bd-quest">{c.note}</span>
                ) : (
                  <ul className="bd-needs">
                    {c.needs.map((n) => {
                      const ok = n.value >= n.target
                      return (
                        <li key={n.label} className={ok ? 'bd-need bd-need-ok' : 'bd-need'}>
                          <span className="bd-quest">
                            {ok ? '✓ ' : ''}
                            {n.label}
                          </span>
                          <span className="bd-bar-row">
                            <span
                              className="bd-bar"
                              role="progressbar"
                              aria-label={n.label}
                              aria-valuemin={0}
                              aria-valuemax={n.target}
                              aria-valuenow={n.value}
                            >
                              <span style={{ width: `${(n.value / n.target) * 100}%` }} />
                            </span>
                            <span className="bd-count">
                              {n.value}/{n.target}
                            </span>
                          </span>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>
            </li>
          )
        })}
      </ul>

      {error && (
        <p className="err" role="alert" style={{ marginTop: 12 }}>
          {error}
        </p>
      )}
    </section>
  )
}
