import { Shell } from '@/components/app-shell'
import { BoardView } from '@/components/board-view'
import type { BoardItem } from '@/components/board-types'
import { NoticeBoard, type NoticeItem } from '@/components/notice-board'
import { PostedBanner } from '@/components/posted-banner'
import { PushToggle } from '@/components/push-toggle'
import { getCurrentUser, canPost } from '@/lib/auth'
import { loadOptions } from '@/lib/options-server'
import { getSubjectPrefs, isShown } from '@/lib/subjects'
import { SubjectsFooter } from '@/components/subjects-footer'
import { authorName, dueStatus } from '@/lib/format'
import { avatarUserFrom } from '@/lib/avatars'

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ posted?: string }>
}) {
  const { posted } = await searchParams
  const { supabase, user, role } = await getCurrentUser()
  const { hidden } = await getSubjectPrefs()
  const nowIso = new Date().toISOString()

  // Ask the database all the questions at the same time
  const [
    { data: announcements, error },
    { data: myDoDates },
    { data: myDone },
    { data: mySeen },
    { data: liveNotices },
    options,
  ] =
    await Promise.all([
      // Soonest due date first; announcements with no due date go last
      supabase
        .from('announcements')
        .select(
          'id, title, body, due_at, created_at, updated_at, created_by, subject, kind, platform, profiles!announcements_created_by_fkey(name, avatar_key, avatar_url, border_key)'
        )
        .order('due_at', { ascending: true, nullsFirst: false })
        .order('created_at', { ascending: false }),
      // This user's own do dates, so we can mark them in the list
      supabase
        .from('do_dates')
        .select('announcement_id, do_at')
        .eq('user_id', user.id),
      // What this user has marked done (private to them)
      supabase
        .from('completions')
        .select('announcement_id, done_at')
        .eq('user_id', user.id),
      // What this user has already opened (private to them)
      supabase
        .from('seen_announcements')
        .select('announcement_id')
        .eq('user_id', user.id),
      // Notices from the admin that are on and have not ended
      // (if the notices SQL was not run yet this just returns nothing)
      supabase
        .from('admin_notices')
        .select('id, title, body, style, updated_at')
        .eq('active', true)
        .or(`ends_at.is.null,ends_at.gt.${nowIso}`)
        .order('created_at', { ascending: false }),
      // The subjects and types the admin manages
      loadOptions(supabase),
    ])

  const doMap = new Map<string, string>(
    (myDoDates ?? []).map((d) => [d.announcement_id as string, d.do_at as string])
  )
  const doneSet = new Set<string>(
    (myDone ?? []).map((d) => d.announcement_id as string)
  )
  const doneAtMap = new Map<string, string>(
    (myDone ?? []).map((d) => [d.announcement_id as string, d.done_at as string])
  )

  const seenSet = new Set<string>(
    (mySeen ?? []).map((d) => d.announcement_id as string)
  )

  const noticeItems: NoticeItem[] = (liveNotices ?? []).map((n) => ({
    id: n.id as string,
    title: (n.title as string) ?? '',
    body: n.body as string,
    style: n.style === 'popup' ? 'popup' : 'banner',
    updated_at: n.updated_at as string,
  }))

  // Only the subjects this person turned on (None is always shown)
  const shownAnnouncements = (announcements ?? []).filter((a) =>
    isShown(hidden, a.subject as string | null)
  )

  const { data: countRows } = await supabase.rpc('comment_counts')
  const countMap = new Map<string, number>(
    ((countRows ?? []) as { announcement_id: string; n: number | string }[]).map((r) => [
      r.announcement_id,
      Number(r.n),
    ])
  )

  const items: BoardItem[] = shownAnnouncements.map((a) => ({
    id: a.id as string,
    title: a.title as string,
    body: (a.body as string) ?? '',
    due_at: a.due_at as string | null,
    created_at: a.created_at as string,
    updated_at: (a.updated_at as string | null) ?? null,
    subject: a.subject as string | null,
    kind: a.kind as string | null,
    platform: (a.platform as string | null) ?? null,
    author: authorName(a.profiles),
    authorAvatar: avatarUserFrom(a.profiles),
    commentCount: countMap.get(a.id as string) ?? 0,
    doAt: doMap.get(a.id as string) ?? null,
    done: doneSet.has(a.id as string),
    doneAt: doneAtMap.get(a.id as string) ?? null,
    isNew: !seenSet.has(a.id as string),
    // Admin can edit any; a mod only their own
    canEdit:
      role === 'admin' ||
      (role === 'mod' && (a.created_by as string | null) === user.id),
  }))

  // The one finding: what still needs attention (done items do not count)
  const open = items.filter((i) => !i.done)
  const newCount = open.filter((i) => i.isNew).length
  const overdue = open.filter((i) => dueStatus(i.due_at) === 'overdue').length
  const soon = open.filter((i) => dueStatus(i.due_at) === 'soon').length
  const later = open.filter((i) => dueStatus(i.due_at) === 'ok').length

  const parts: string[] = []
  if (newCount) parts.push(`${newCount} new`)
  if (overdue) parts.push(`${overdue} overdue`)
  if (soon) parts.push(`${soon} due soon`)
  if (later) parts.push(`${later} due later`)
  const finding = error
    ? ''
    : items.length === 0
      ? 'Nothing posted yet.'
      : open.length === 0
        ? 'All done.'
        : parts.length
          ? parts.join(' · ')
          : 'Nothing with a due date.'

  return (
    <Shell>
      <BoardView
        items={items}
        finding={finding}
        canPost={canPost(role)}
        subjects={options.subjects.filter((x) => isShown(hidden, x))}
        kinds={options.kinds}
        notices={
          <>
            <NoticeBoard notices={noticeItems} />
            {posted && <PostedBanner />}
            <PushToggle variant="banner" />
            {error && (
              <p className="notice notice-err" role="alert">
                Couldn&apos;t load announcements: {error.message}
              </p>
            )}
          </>
        }
      />
      <SubjectsFooter
        on={options.subjects.filter((x) => x !== 'None' && isShown(hidden, x)).length}
        total={options.subjects.filter((x) => x !== 'None').length}
      />
    </Shell>
  )
}
