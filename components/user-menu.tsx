'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { Settings, ShieldCheck } from 'lucide-react'
import { Avatar } from '@/components/avatar'
import { LogoutButton } from '@/components/logout-button'
import type { AvatarUser } from '@/lib/avatars'
import './user-menu.css'

export function UserMenu({
  name,
  role,
  avatar,
}: {
  name: string
  role: string
  avatar: AvatarUser
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function onDown(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [])

  return (
    <div className="anchor" ref={ref}>
      <button
        type="button"
        className="avatarbtn"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={`Account menu for ${name}`}
      >
        <Avatar user={avatar} size={30} />
      </button>

      {open && (
        <div className="pop pop-narrow">
          <div className="menu-who menu-who-av">
            <Avatar user={avatar} size={40} />
            <div className="menu-who-text">
              <strong>{name}</strong>
              <span>{role}</span>
            </div>
          </div>
          <Link
            href="/settings"
            className="menu-link"
            onClick={() => setOpen(false)}
          >
            <Settings size={16} strokeWidth={1.75} aria-hidden="true" />
            Settings
          </Link>
          {role === 'admin' && (
            <Link
              href="/admin"
              className="menu-link"
              onClick={() => setOpen(false)}
            >
              <ShieldCheck size={16} strokeWidth={1.75} aria-hidden="true" />
              Admin
            </Link>
          )}
          <div className="menu-act">
            <LogoutButton />
          </div>
        </div>
      )}
    </div>
  )
}
