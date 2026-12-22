import type { PersonView } from '@/lib/comments'

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// People whose "@Name" appears in the text (names with spaces work; longest names are tried first).
export function findMentions(text: string, people: PersonView[], meId: string) {
  const found: string[] = []
  const sorted = [...people].filter((p) => p.name && p.id !== meId).sort((a, b) => b.name.length - a.name.length)
  for (const p of sorted) {
    const re = new RegExp(`(^|[^\\w])@${esc(p.name)}(?![\\w])`, 'i')
    if (re.test(text) && !found.includes(p.id)) found.push(p.id)
  }
  return found
}

// Split a comment into plain text and @mention pieces for display.
export function splitMentions(body: string, names: string[]) {
  const all = ['everyone', ...names].filter(Boolean).sort((a, b) => b.length - a.length)
  const re = new RegExp(`(^|[^\\w])(@(?:${all.map(esc).join('|')}))(?![\\w])`, 'gi')
  const out: { text: string; mention: boolean }[] = []
  let last = 0
  for (const m of body.matchAll(re)) {
    const start = m.index + m[1].length
    if (start > last) out.push({ text: body.slice(last, start), mention: false })
    out.push({ text: m[2], mention: true })
    last = start + m[2].length
  }
  if (last < body.length) out.push({ text: body.slice(last), mention: false })
  return out
}
