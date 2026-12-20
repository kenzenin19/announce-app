import './ann-tags.css'

// Small tags for the subject, type and platform (where it was announced), in that order.
// "None" shows nothing. The platform is outlined so it reads differently from the other two.
export function AnnTags({
  subject,
  kind,
  platform,
  doneLabel,
}: {
  subject?: string | null
  kind?: string | null
  platform?: string | null
  doneLabel?: string | null
}) {
  const tags = [
    { text: subject, className: 'tag' },
    { text: kind, className: 'tag' },
    { text: platform, className: 'tag tag-platform' },
  ].filter((t): t is { text: string; className: string } => !!t.text && t.text !== 'None')

  if (tags.length === 0 && !doneLabel) return null
  return (
    <span className="tags">
      {tags.map((t, i) => (
        <span key={`${i}-${t.text}`} className={t.className}>
          {t.text}
        </span>
      ))}
      {doneLabel && <span className="tag tag-done">{doneLabel}</span>}
    </span>
  )
}
