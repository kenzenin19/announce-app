'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { BookOpen, Bell, Frame, ShieldCheck, Smile } from 'lucide-react'
import { Avatar } from '@/components/avatar'
import { LogoutButton } from '@/components/logout-button'
import type { AvatarUser } from '@/lib/avatars'
import './account-menu.css'

const noop = () => () => {}

// The account menu. Two looks, same content:
//   variant "top": avatar button in the top bar, opens a dropdown (desktop)
//   variant "tab": "Menu" tab in the phone bottom bar, opens a sheet that slides up
export function AccountMenu({
  name,
  role,
  avatar,
  variant,
}: {
  name: string
  role: string
  avatar: AvatarUser
  variant: 'top' | 'tab'
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  // Red dot while this device has not been asked about notifications yet
  const notifyNudge = useSyncExternalStore(
    noop,
    () => typeof Notification !== 'undefined' && Notification.permission === 'default',
    () => false
  )

  useEffect(() => {
    if (!open) return
    function onDown(e: MouseEvent) {
      if (variant === 'top' && ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false)
      }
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
  }, [open, variant])

  const close = () => setOpen(false)

  const panel = (
    <>
      <div className="menu-who menu-who-av">
        <Avatar user={avatar} size={40} />
        <div className="menu-who-text">
          <strong>{name}</strong>
          <span>{role}</span>
        </div>
      </div>
      <Link href="/settings/avatar" className="menu-link" onClick={close}>
        <Smile size={16} strokeWidth={1.75} aria-hidden="true" />
        Avatar
      </Link>
      <Link href="/settings/borders" className="menu-link" onClick={close}>
        <Frame size={16} strokeWidth={1.75} aria-hidden="true" />
        Borders
      </Link>
      <Link href="/settings/notifications" className="menu-link" onClick={close}>
        <Bell size={16} strokeWidth={1.75} aria-hidden="true" />
        Notifications
        {notifyNudge && <span className="menu-dot menu-dot-inline" aria-label="Not set up yet" />}
      </Link>
      <Link href="/settings/courses" className="menu-link" onClick={close}>
        <BookOpen size={16} strokeWidth={1.75} aria-hidden="true" />
        My courses
      </Link>
      {role === 'admin' && (
        <Link href="/admin" className="menu-link" onClick={close}>
          <ShieldCheck size={16} strokeWidth={1.75} aria-hidden="true" />
          Admin
        </Link>
      )}
      <div className="menu-act">
        <LogoutButton />
      </div>
    </>
  )

  if (variant === 'top') {
    return (
      <div className="anchor menu-top" ref={ref}>
        <button
          type="button"
          className="avatarbtn"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-haspopup="true"
          aria-label={`Menu for ${name}`}
        >
          <Avatar user={avatar} size={30} />
          {notifyNudge && <span className="menu-dot" aria-hidden="true" />}
        </button>
        {open && <div className="pop pop-narrow">{panel}</div>}
      </div>
    )
  }

  return (
    <div className="tab-menu-wrap">
      <button
        type="button"
        className="tab-menu"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="dialog"
      >
        <span className="tab-menu-av">
          <Avatar user={avatar} size={20} />
          {notifyNudge && <span className="menu-dot" aria-hidden="true" />}
        </span>
        Menu
      </button>
      {open && (
        <>
          <div className="sheet-backdrop" onClick={close} aria-hidden="true" />
          <div className="sheet" role="dialog" aria-label="Menu">
            {panel}
          </div>
        </>
      )}
    </div>
  )
}
