'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { MoreHorizontal, Pencil, Trash2 } from 'lucide-react'

// The ⋯ button on the post: Edit and Delete (only shown to people who may do them).
export function PostMenu({
  editHref,
  title,
  deleteAction,
}: {
  editHref: string
  title: string
  deleteAction: () => Promise<void>
}) {
  const [open, setOpen] = useState(false)
  const boxRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('touchstart', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('touchstart', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div className="pm" ref={boxRef}>
      <button
        type="button"
        className="pm-btn"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="More"
        onClick={() => setOpen((o) => !o)}
      >
        <MoreHorizontal size={18} aria-hidden="true" />
      </button>
      {open && (
        <div className="pm-menu" role="menu">
          <Link href={editHref} role="menuitem">
            <Pencil size={15} aria-hidden="true" /> Edit
          </Link>
          <form
            action={deleteAction}
            onSubmit={(e) => {
              if (!confirm(`Delete "${title}"? This cannot be undone.`)) e.preventDefault()
            }}
          >
            <button type="submit" role="menuitem" className="pm-danger">
              <Trash2 size={15} aria-hidden="true" /> Delete
            </button>
          </form>
        </div>
      )}
    </div>
  )
}
