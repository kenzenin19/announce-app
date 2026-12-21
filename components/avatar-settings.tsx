'use client'

import { useCallback, useEffect, useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Avatar } from '@/components/avatar'
import { choosePresetAvatar, uploadAvatarPhoto } from '@/app/settings/avatar-actions'
import {
  BOT_AVATAR,
  PHOTO_MAX_INPUT_BYTES,
  PHOTO_SIZE,
  PHOTO_TARGET_BYTES,
  type AvatarUser,
} from '@/lib/avatars'
import './avatar-settings.css'

const VIEW = 256 // crop box, in canvas pixels

type Crop = { zoom: number; x: number; y: number }

function clampCrop(img: HTMLImageElement, c: Crop): Crop {
  const base = VIEW / Math.min(img.naturalWidth, img.naturalHeight)
  const scale = base * c.zoom
  const dw = img.naturalWidth * scale
  const dh = img.naturalHeight * scale
  return {
    zoom: c.zoom,
    x: Math.min(0, Math.max(VIEW - dw, c.x)),
    y: Math.min(0, Math.max(VIEW - dh, c.y)),
  }
}

function centered(img: HTMLImageElement, zoom: number): Crop {
  const base = VIEW / Math.min(img.naturalWidth, img.naturalHeight)
  const scale = base * zoom
  return clampCrop(img, {
    zoom,
    x: (VIEW - img.naturalWidth * scale) / 2,
    y: (VIEW - img.naturalHeight * scale) / 2,
  })
}

// Crops the chosen square to 128x128 and saves it as webp (or jpeg), aiming for under 50 KB.
async function exportPhoto(img: HTMLImageElement, c: Crop): Promise<Blob | null> {
  const base = VIEW / Math.min(img.naturalWidth, img.naturalHeight)
  const scale = base * c.zoom
  const canvas = document.createElement('canvas')
  canvas.width = PHOTO_SIZE
  canvas.height = PHOTO_SIZE
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, PHOTO_SIZE, PHOTO_SIZE)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, -c.x / scale, -c.y / scale, VIEW / scale, VIEW / scale, 0, 0, PHOTO_SIZE, PHOTO_SIZE)

  const toBlob = (type: string, q: number) =>
    new Promise<Blob | null>((res) => canvas.toBlob(res, type, q))

  let type = 'image/webp'
  let blob = await toBlob(type, 0.85)
  if (!blob || blob.type !== 'image/webp') {
    type = 'image/jpeg' // this browser cannot save webp
    blob = await toBlob(type, 0.85)
  }
  for (let q = 0.75; blob && blob.size > PHOTO_TARGET_BYTES && q >= 0.4; q -= 0.1) {
    blob = await toBlob(type, q)
  }
  return blob
}

function PhotoUploader() {
  const router = useRouter()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const drag = useRef<{ x: number; y: number } | null>(null)
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const [crop, setCrop] = useState<Crop>({ zoom: 1, x: 0, y: 0 })
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const [pending, start] = useTransition()

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas || !img) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const scale = (VIEW / Math.min(img.naturalWidth, img.naturalHeight)) * crop.zoom
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, VIEW, VIEW)
    ctx.drawImage(img, crop.x, crop.y, img.naturalWidth * scale, img.naturalHeight * scale)
  }, [img, crop])

  useEffect(() => {
    draw()
  }, [draw])

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    setError(null)
    setDone(false)
    if (!file) return
    if (!file.type.startsWith('image/') || file.type === 'image/svg+xml') {
      setError('Please choose a photo (an image file).')
      return
    }
    if (file.size > PHOTO_MAX_INPUT_BYTES) {
      setError('That photo is bigger than 2 MB. Choose a smaller one.')
      return
    }
    const url = URL.createObjectURL(file)
    const el = new Image()
    el.onload = () => {
      URL.revokeObjectURL(url)
      setImg(el)
      setCrop(centered(el, 1))
    }
    el.onerror = () => {
      URL.revokeObjectURL(url)
      setError('That image could not be read. Try a JPG, PNG or WebP photo.')
    }
    el.src = url
  }

  function onZoom(z: number) {
    if (!img) return
    setCrop((c) => {
      const oldScale = (VIEW / Math.min(img.naturalWidth, img.naturalHeight)) * c.zoom
      const newScale = (VIEW / Math.min(img.naturalWidth, img.naturalHeight)) * z
      // keep the middle of the box where it is
      const cx = (VIEW / 2 - c.x) / oldScale
      const cy = (VIEW / 2 - c.y) / oldScale
      return clampCrop(img, { zoom: z, x: VIEW / 2 - cx * newScale, y: VIEW / 2 - cy * newScale })
    })
  }

  function onDown(e: React.PointerEvent<HTMLDivElement>) {
    if (!img) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { x: e.clientX, y: e.clientY }
  }
  function onMove(e: React.PointerEvent<HTMLDivElement>) {
    const d = drag.current
    if (!d || !img) return
    const k = VIEW / e.currentTarget.getBoundingClientRect().width
    const dx = (e.clientX - d.x) * k
    const dy = (e.clientY - d.y) * k
    drag.current = { x: e.clientX, y: e.clientY }
    setCrop((c) => clampCrop(img, { ...c, x: c.x + dx, y: c.y + dy }))
  }
  function onUp() {
    drag.current = null
  }

  function save() {
    if (!img) return
    setError(null)
    start(async () => {
      const blob = await exportPhoto(img, crop)
      if (!blob) {
        setError('Could not prepare the photo. Try another one.')
        return
      }
      const fd = new FormData()
      fd.append('photo', new File([blob], 'avatar', { type: blob.type }))
      const res = await uploadAvatarPhoto(fd)
      if (res.error) {
        setError(res.error)
        return
      }
      setImg(null)
      setDone(true)
      router.refresh()
    })
  }

  return (
    <div>
      <label className="btn av-file">
        {img ? 'Choose a different photo' : 'Upload my own photo'}
        <input type="file" accept="image/*" onChange={onFile} disabled={pending} />
      </label>
      <p className="hint" style={{ margin: '8px 0 0' }}>
        Photos only, up to 2 MB. It is cropped to a small square.
      </p>

      {img && (
        <div className="av-crop">
          <div
            className="av-crop-box"
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
          >
            <canvas ref={canvasRef} width={VIEW} height={VIEW} aria-label="Photo preview. Drag to move it." />
            <span className="av-crop-guide" aria-hidden="true" />
          </div>
          <label className="av-zoom">
            Zoom
            <input
              type="range"
              min={1}
              max={4}
              step={0.05}
              value={crop.zoom}
              onChange={(e) => onZoom(Number(e.target.value))}
            />
          </label>
          <p className="hint" style={{ margin: 0 }}>
            Drag the photo to choose the part you want inside the circle.
          </p>
          <button type="button" className="btn btn-primary" onClick={save} disabled={pending}>
            {pending ? 'Saving…' : 'Use this photo'}
          </button>
        </div>
      )}

      {error && (
        <p className="err" role="alert" style={{ marginTop: 12 }}>
          {error}
        </p>
      )}
      {done && !error && (
        <p className="hint" role="status" style={{ marginTop: 12 }}>
          Saved. Your photo is your avatar now.
        </p>
      )}
    </div>
  )
}

export function AvatarSettings({ me, free }: { me: AvatarUser; free: string[] }) {
  const router = useRouter()
  const [selected, setSelected] = useState<string | null>(me.avatar_url ? null : (me.avatar_key ?? null))
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [pending, start] = useTransition()

  const hasPhoto = !!me.avatar_url
  const changed = selected !== null && (hasPhoto || selected !== me.avatar_key)

  function save() {
    if (!selected) return
    setError(null)
    setSaved(false)
    start(async () => {
      const res = await choosePresetAvatar(selected)
      if (res.error) {
        setError(res.error)
        router.refresh() // the list may have changed: someone else took one
        return
      }
      setSaved(true)
      router.refresh()
    })
  }

  return (
    <>
      <section className="panel panel-pad" aria-labelledby="av-now-h">
        <h2 className="panel-h" id="av-now-h">
          Your avatar
        </h2>
        <div className="av-now">
          <Avatar user={me} size={72} />
          <div>
            <strong>{me.name}</strong>
            <p className="hint" style={{ margin: '2px 0 0' }}>
              {hasPhoto
                ? 'Your own photo'
                : me.avatar_key === BOT_AVATAR
                  ? 'The robot'
                  : me.avatar_key
                    ? 'A starter avatar. Only you have it.'
                    : 'No avatar yet'}
            </p>
          </div>
        </div>
      </section>

      <section className="panel panel-pad" aria-labelledby="av-pick-h">
        <h2 className="panel-h" id="av-pick-h">
          Pick an avatar
        </h2>
        <p className="hint" style={{ margin: '4px 0 0' }}>
          Avatars other people already have are hidden.
          {hasPhoto && ' Picking one replaces your uploaded photo.'}
        </p>
        <div className="av-grid" role="group" aria-label="Free avatars">
          {free.map((k) => (
            <button
              key={k}
              type="button"
              className="av-tile"
              aria-pressed={selected === k}
              aria-label={k === BOT_AVATAR ? 'Robot' : `Avatar ${k}`}
              onClick={() => {
                setSelected(k)
                setSaved(false)
              }}
              disabled={pending}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/avatars/${k}.png`} alt="" width={56} height={56} />
              {k === BOT_AVATAR && <span className="av-tile-l">Robot</span>}
            </button>
          ))}
        </div>
        <div style={{ marginTop: 16 }}>
          <button type="button" className="btn btn-primary" onClick={save} disabled={!changed || pending}>
            {pending ? 'Saving…' : 'Save avatar'}
          </button>
        </div>
        {error && (
          <p className="err" role="alert" style={{ marginTop: 12 }}>
            {error}
          </p>
        )}
        {saved && !error && (
          <p className="hint" role="status" style={{ marginTop: 12 }}>
            Saved.
          </p>
        )}
      </section>

      <section className="panel panel-pad" aria-labelledby="av-up-h">
        <h2 className="panel-h" id="av-up-h">
          Use your own photo
        </h2>
        <p className="hint" style={{ margin: '4px 0 12px' }}>
          Your starter avatar goes back to the pool for other people.
        </p>
        <PhotoUploader />
      </section>
    </>
  )
}
