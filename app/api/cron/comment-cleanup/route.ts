import { NextResponse } from 'next/server'
import { timingSafeEqual } from 'crypto'
import { createAdminClient } from '@/lib/supabase/admin'
import { COMMENT_CONFIG } from '@/lib/comments-config'
import { COMMENT_BUCKET } from '@/lib/comments-server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

function safeEqual(a: string, b: string) {
  const A = Buffer.from(a)
  const B = Buffer.from(b)
  return A.length === B.length && timingSafeEqual(A, B)
}

const DAY = 86_400_000

// Called once a day by the database (pg_cron + pg_net), same secret as the push webhook.
export async function POST(req: Request) {
  const secret = process.env.PUSH_WEBHOOK_SECRET
  const given = req.headers.get('x-push-secret') ?? ''
  if (!secret || !safeEqual(given, secret)) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  try {
    const admin = createAdminClient()
    const now = Date.now()
    const iso = (ms: number) => new Date(ms).toISOString()
    const { filesKeepDays, filesWarnDaysBefore, deletedKeepDays } = COMMENT_CONFIG

    // 1) Warn admins and mods about files that will be deleted soon (once per comment)
    const warnCutoff = iso(now - (filesKeepDays - filesWarnDaysBefore) * DAY)
    const { data: toWarn } = await admin
      .from('comments')
      .select(
        'id, announcement_id, created_at, profiles!comments_user_id_fkey(name), announcements(title), comment_files!inner(id)'
      )
      .is('deleted_at', null)
      .is('files_warned_at', null)
      .is('files_removed_at', null)
      .eq('files_kept', false)
      .lte('created_at', warnCutoff)
      .limit(200)

    let warned = 0
    if (toWarn && toWarn.length > 0) {
      const { data: staff } = await admin.from('profiles').select('id').in('role', ['admin', 'mod'])
      const staffIds = (staff ?? []).map((s) => s.id as string)
      for (const c of toWarn as unknown as {
        id: string
        announcement_id: string
        created_at: string
        profiles: { name: string } | { name: string }[] | null
        announcements: { title: string } | { title: string }[] | null
      }[]) {
        const one = <T,>(v: T | T[] | null) => (Array.isArray(v) ? v[0] : v)
        const name = one(c.profiles)?.name ?? 'Someone'
        const title = one(c.announcements)?.title ?? 'an announcement'
        const age = Math.floor((now - new Date(c.created_at).getTime()) / DAY)
        const left = Math.max(1, filesKeepDays - age)
        const message = `${name}'s comment on "${title}" has files that are ${age} days old and will be deleted in ${left} day${left === 1 ? '' : 's'}. Open it to keep them.`
        if (staffIds.length > 0) {
          await admin.from('notifications').insert(
            staffIds.map((uid) => ({
              user_id: uid,
              announcement_id: c.announcement_id,
              comment_id: c.id,
              message,
              kind: 'comment',
            }))
          )
        }
        await admin.from('comments').update({ files_warned_at: iso(now) }).eq('id', c.id)
        warned++
      }
    }

    // 2) Delete files that are due (storage first, then the rows)
    const dueCutoff = iso(now - filesKeepDays * DAY)
    const { data: due } = await admin
      .from('comments')
      .select('id, comment_files!inner(id, path)')
      .is('files_removed_at', null)
      .eq('files_kept', false)
      .lte('created_at', dueCutoff)
      .limit(200)

    let removed = 0
    for (const c of (due ?? []) as unknown as { id: string; comment_files: { id: string; path: string }[] }[]) {
      const paths = c.comment_files.map((f) => f.path)
      const { error } = await admin.storage.from(COMMENT_BUCKET).remove(paths)
      if (error) continue // try again tomorrow
      await admin.from('comment_files').delete().in('id', c.comment_files.map((f) => f.id))
      await admin.from('comments').update({ files_removed_at: iso(now) }).eq('id', c.id)
      removed += paths.length
    }

    // 3) Purge comments that were deleted long ago
    const { count: purged } = await admin
      .from('comments')
      .delete({ count: 'exact' })
      .not('deleted_at', 'is', null)
      .lte('deleted_at', iso(now - deletedKeepDays * DAY))

    // 4) Sundays (Philippines time): remove stray uploads that never got attached to a comment
    let strays = 0
    const phNow = new Date(now + 8 * 3600_000)
    if (phNow.getUTCDay() === 0) {
      const store = admin.storage.from(COMMENT_BUCKET)
      const { data: folders } = await store.list('', { limit: 1000 })
      for (const folder of folders ?? []) {
        if (folder.id) continue // a file at the top level is not expected; folders have no id
        const { data: objs } = await store.list(folder.name, { limit: 100 })
        const old = (objs ?? []).filter(
          (o) => o.created_at && now - new Date(o.created_at).getTime() > DAY
        )
        if (old.length === 0) continue
        const paths = old.map((o) => `${folder.name}/${o.name}`)
        const { data: known } = await admin.from('comment_files').select('path').in('path', paths)
        const have = new Set((known ?? []).map((k) => k.path as string))
        const orphans = paths.filter((p) => !have.has(p))
        if (orphans.length > 0) {
          const { error } = await store.remove(orphans)
          if (!error) strays += orphans.length
        }
      }
    }

    if (warned + removed + (purged ?? 0) + strays > 0) {
      const parts = [
        `${removed} file${removed === 1 ? '' : 's'} removed`,
        warned ? `${warned} warning${warned === 1 ? '' : 's'} sent` : '',
        purged ? `${purged} deleted comment${purged === 1 ? '' : 's'} purged` : '',
        strays ? `${strays} stray upload${strays === 1 ? '' : 's'} removed` : '',
      ].filter(Boolean)
      await admin.rpc('log_activity', {
        p_user: null,
        p_action: 'cleanup',
        p_announcement: null,
        p_detail: `Cleaned up comment files: ${parts.join(', ')}.`,
      })
    }

    return NextResponse.json({ ok: true, warned, removed, purged: purged ?? 0, strays })
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'failed' },
      { status: 500 }
    )
  }
}
