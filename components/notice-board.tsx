'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { X } from 'lucide-react'
import './notice-board.css'

export type NoticeItem = {
  id: string
  title: string
  body: string
  style: 'banner' | 'popup'
  updated_at: string
}

// Closed notices are remembered on this device only. Editing a notice changes its
// updated_at, so the key changes and it shows again.
const STORE = 'csb-notices-closed'
const EVENT = 'csb-notices-changed'

const keyOf = (n: NoticeItem) => `${n.id}:${n.updated_at}`

function readRaw(): string {
  try {
    return window.localStorage.getItem(STORE) ?? '[]'
  } catch {
    return '[]'
  }
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb)
  window.addEventListener('storage', cb)
  return () => {
    window.removeEventListener(EVENT, cb)
    window.removeEventListener('storage', cb)
  }
}

function remember(key: string) {
  try {
    const list = JSON.parse(readRaw()) as string[]
    if (!list.includes(key)) {
      list.push(key)
      window.localStorage.setItem(STORE, JSON.stringify(list.slice(-100)))
    }
  } catch {
    // storage blocked: the in-memory list below still hides it until the next visit
  }
  window.dispatchEvent(new Event(EVENT))
}

export function NoticeBoard({ notices }: { notices: NoticeItem[] }) {
  // null on the server, so nothing flashes before we know what this device closed
  const raw = useSyncExternalStore(subscribe, readRaw, () => null)
  const [mem, setMem] = useState<string[]>([])
  const dialogRef = useRef<HTMLDialogElement>(null)

  let stored: string[] = []
  if (raw) {
    try {
      stored = JSON.parse(raw) as string[]
    } catch {
      stored = []
    }
  }

  const open = raw === null ? [] : notices.filter((n) => !stored.includes(keyOf(n)) && !mem.includes(keyOf(n)))
  const banners = open.filter((n) => n.style === 'banner')
  const popup = open.find((n) => n.style === 'popup')
  const popupKey = popup ? keyOf(popup) : ''

  function close(key: string) {
    setMem((m) => (m.includes(key) ? m : [...m, key]))
    remember(key)
  }

  // Open the pop-up as a real modal (focus stays inside, Escape closes it)
  useEffect(() => {
    const el = dialogRef.current
    if (el && popupKey && !el.open) el.showModal()
  }, [popupKey])

  return (
    <>
      {banners.map((n) => (
        <section
          key={keyOf(n)}
          className="nb-banner"
          aria-label={n.title || 'Notice from the admin'}
        >
          <div className="nb-text">
            {n.title && <p className="nb-title">{n.title}</p>}
            <p className="nb-body">{n.body}</p>
          </div>
          <button
            type="button"
            className="nb-x"
            aria-label="Close this notice"
            onClick={() => close(keyOf(n))}
          >
            <X size={16} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </section>
      ))}

      {popup && (
        <dialog
          key={popupKey}
          ref={dialogRef}
          className="nb-dialog"
          aria-labelledby="nb-dialog-title"
          onClose={() => close(popupKey)}
          onClick={(e) => {
            // a click on the dark area outside the box closes it
            if (e.target === dialogRef.current) dialogRef.current?.close()
          }}
        >
          <div className="nb-dialog-in">
            <p className="nb-title" id="nb-dialog-title">
              {popup.title || 'Notice'}
            </p>
            <p className="nb-body">{popup.body}</p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => dialogRef.current?.close()}
            >
              Got it
            </button>
          </div>
        </dialog>
      )}
    </>
  )
}
