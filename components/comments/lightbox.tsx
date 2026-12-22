'use client'

import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Download, X } from 'lucide-react'

export type LightboxImage = { id: string; url: string; name: string }

// Full-screen photo viewer: swipe left/right between the photos of a comment, download the one you see.
export function Lightbox({
  images,
  start,
  onClose,
}: {
  images: LightboxImage[]
  start: number
  onClose: () => void
}) {
  const [index, setIndex] = useState(start)
  const [busy, setBusy] = useState(false)
  const trackRef = useRef<HTMLDivElement>(null)

  const goTo = (i: number, smooth = true) => {
    const el = trackRef.current
    if (!el) return
    const n = Math.max(0, Math.min(images.length - 1, i))
    el.scrollTo({ left: n * el.clientWidth, behavior: smooth ? 'smooth' : 'auto' })
  }

  // Open on the photo that was tapped
  useEffect(() => {
    goTo(start, false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowLeft') goTo(index - 1)
      if (e.key === 'ArrowRight') goTo(index + 1)
    }
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      document.removeEventListener('keydown', onKey)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, onClose])

  function onScroll() {
    const el = trackRef.current
    if (!el || el.clientWidth === 0) return
    setIndex(Math.round(el.scrollLeft / el.clientWidth))
  }

  async function download() {
    const img = images[index]
    if (!img || busy) return
    setBusy(true)
    try {
      const res = await fetch(img.url)
      const blob = await res.blob()
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = img.name
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(a.href), 4000)
    } catch {
      // If the browser blocks the direct download, open the photo so it can be saved from there
      window.open(img.url, '_blank', 'noopener')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="lb" role="dialog" aria-modal="true" aria-label="Photos">
      <div className="lb-top">
        <button type="button" className="lb-btn" onClick={onClose} aria-label="Close">
          <X size={22} aria-hidden="true" />
        </button>
        <span className="lb-count">{images.length > 1 ? `${index + 1} / ${images.length}` : ''}</span>
        <button type="button" className="lb-btn" onClick={download} disabled={busy} aria-label="Download photo">
          <Download size={22} aria-hidden="true" />
        </button>
      </div>

      <div className="lb-track" ref={trackRef} onScroll={onScroll}>
        {images.map((im) => (
          <div key={im.id} className="lb-slide" onClick={(e) => e.target === e.currentTarget && onClose()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={im.url} alt={im.name} draggable={false} />
          </div>
        ))}
      </div>

      {images.length > 1 && (
        <>
          {index > 0 && (
            <button type="button" className="lb-arrow lb-prev" onClick={() => goTo(index - 1)} aria-label="Previous photo">
              <ChevronLeft size={26} aria-hidden="true" />
            </button>
          )}
          {index < images.length - 1 && (
            <button type="button" className="lb-arrow lb-next" onClick={() => goTo(index + 1)} aria-label="Next photo">
              <ChevronRight size={26} aria-hidden="true" />
            </button>
          )}
          <div className="lb-dots" aria-hidden="true">
            {images.map((im, i) => (
              <span key={im.id} className={i === index ? 'on' : ''} />
            ))}
          </div>
        </>
      )}
    </div>
  )
}
