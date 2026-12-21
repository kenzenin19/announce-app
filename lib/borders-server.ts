import { after } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { BORDERS, EMPTY_METRICS, isEarned, type Metrics } from '@/lib/borders'
import type { Role } from '@/lib/auth'

// SERVER ONLY. Border unlocks are decided here and nowhere else: the numbers come from the
// database (quest_counts), the rules come from lib/borders.ts, and the unlocked rows are written
// with the service role. The browser can never add a row to user_borders.

export type BorderState = {
  metrics: Metrics
  unlocked: string[]
  newly: string[]
}

function toMetrics(raw: unknown): Metrics {
  const out: Metrics = { ...EMPTY_METRICS }
  if (raw && typeof raw === 'object') {
    for (const k of Object.keys(out) as (keyof Metrics)[]) {
      const v = Number((raw as Record<string, unknown>)[k])
      out[k] = Number.isFinite(v) ? v : 0
    }
  }
  return out
}

// Checks every quest for this person and saves any new unlocks. Returns null if something
// could not be read (nothing is unlocked on a failed read).
export async function refreshBorders(userId: string): Promise<BorderState | null> {
  try {
    const admin = createAdminClient()
    const [prof, counts, have] = await Promise.all([
      admin.from('profiles').select('role').eq('id', userId).maybeSingle(),
      admin.rpc('quest_counts', { p_user: userId }),
      admin.from('user_borders').select('border_key').eq('user_id', userId),
    ])
    if (prof.error || !prof.data || counts.error || have.error) return null

    const role = (prof.data.role ?? 'member') as Role
    const metrics = toMetrics(counts.data)
    const owned = new Set<string>((have.data ?? []).map((r) => r.border_key as string))

    const newly = BORDERS.filter((b) => !owned.has(b.key) && isEarned(b, metrics, role)).map(
      (b) => b.key
    )
    if (newly.length > 0) {
      const { error } = await admin
        .from('user_borders')
        .upsert(
          newly.map((border_key) => ({ user_id: userId, border_key })),
          { onConflict: 'user_id,border_key', ignoreDuplicates: true }
        )
      if (error) return null
      for (const k of newly) owned.add(k)
    }
    return { metrics, unlocked: [...owned], newly }
  } catch {
    return null
  }
}

// Same check, but after the response has gone out, so a tap never waits for it.
export function refreshBordersLater(userId: string) {
  try {
    after(async () => {
      await refreshBorders(userId)
    })
  } catch {
    // not inside a request: nothing to do
  }
}
