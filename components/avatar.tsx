import { isAvatarKey, type AvatarUser } from '@/lib/avatars'
import { isBorderKey } from '@/lib/borders'
import './avatar.css'

// Each person gets a stable pale tint of their own hue (used for the initials fallback).
function tint(name: string) {
  let h = 0
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) % 360
  return { background: `hsl(${h} 55% 90%)`, color: `hsl(${h} 45% 24%)` }
}

// The one avatar used everywhere a person appears.
//   size   = width of the round picture in px. The border is drawn bigger than that, centred on it
//            (the ring's hole is 56.25% of the border image, the picture fills about 58%), and it
//            may reach outside the box: nothing clips it.
//   border = set false to hide the border (for example in a tiny list).
// Order: uploaded photo, then preset, then the person's initial.
export function Avatar({
  user,
  size = 32,
  border = true,
  className,
}: {
  user: AvatarUser
  size?: number
  border?: boolean
  className?: string
}) {
  const name = user.name || ''
  const photo = user.avatar_url || null
  const preset = !photo && isAvatarKey(user.avatar_key) ? user.avatar_key : null
  const ring = border && isBorderKey(user.border_key) ? user.border_key : null
  const initial = (name.trim()[0] ?? '?').toUpperCase()

  return (
    <span
      className={`av${className ? ` ${className}` : ''}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <span className="av-disc">
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="av-img av-photo" src={photo} alt="" width={size} height={size} />
        ) : preset ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            className="av-img av-pixel"
            src={`/avatars/${preset}.png`}
            alt=""
            width={size}
            height={size}
          />
        ) : (
          <span className="av-initial" style={{ ...tint(name), fontSize: Math.round(size * 0.42) }}>
            {initial}
          </span>
        )}
      </span>
      {ring && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="av-ring av-pixel" src={`/borders/${ring}.png`} alt="" />
      )}
    </span>
  )
}
