import { Avatar } from '@/components/avatar'
import Link from 'next/link'
import { Shell } from '@/components/app-shell'
import { AnnTags } from '@/components/ann-tags'
import { DoneToggle } from '@/components/done-toggle'
import { DueBadge } from '@/components/due-badge'
import { getCurrentUser } from '@/lib/auth'
import { firstRow } from '@/lib/format'
import { getSubjectPrefs, isShown } from '@/lib/subjects'
import { DoPlanner } from './do-planner'

// My do dates: the tasks I planned to do, in the order I plan to do them.
const TZ = 'Asia/Manila'

type Ann = {
  id: string
  title: string
  due_at: string | null
  subject: string | null
  kind: string | null
  platform: string | null
}
type Item = Ann & { do_at: string }

function dayKey(iso: string | Date) {
  return new Date(iso).toLocaleDateString('en-CA', { timeZone: TZ })
}

function dayLabel(key: string, todayKey: string, tomorrowKey: string) {
  if (key === todayKey) return 'Today'
  if (key === tomorrowKey) return 'Tomorrow'
  return new Date(`${key}T12:00:00+08:00`).toLocaleDateString('en-PH', {
    timeZone: TZ,
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
}

function timeOf(iso: string) {
  return new Date(iso).toLocaleTimeString('en-PH', {
    timeZone: TZ,
    hour: 'numeric',
    minute: '2-digit',
  })
}

export default async function MyDoDatesPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string }>
}) {
  const { plan } = await searchParams
  const { supabase, user, avatar } = await getCurrentUser()
  const { hidden } = await getSubjectPrefs()

  // All three lookups at the same time
  const [{ data: rows, error }, { data: allAnn }, { data: myDone }] =
    await Promise.all([
      supabase
        .from('do_dates')
        .select('do_at, announcements(id, title, due_at, subject, kind, platform)')
        .eq('user_id', user.id)
        .order('do_at', { ascending: true }),
      // Only to count open announcements that have no do date yet
      supabase
        .from('announcements')
        .select('id, title, due_at, subject, kind, platform')
        .order('due_at', { ascending: true, nullsFirst: false }),
      supabase.from('completions').select('announcement_id').eq('user_id', user.id),
    ])

  const items: Item[] = []
  for (const r of rows ?? []) {
    const a = firstRow<Ann>(r.announcements)
    if (a && isShown(hidden, a.subject)) items.push({ ...a, do_at: r.do_at as string })
  }

  const doneSet = new Set<string>(
    (myDone ?? []).map((d) => d.announcement_id as string)
  )
  const plannedIds = new Set(items.map((i) => i.id))

  const open = items.filter((i) => !doneSet.has(i.id))
  const doneItems = items.filter((i) => doneSet.has(i.id))

  const now = Date.now()
  const passed = open.filter((i) => new Date(i.do_at).getTime() < now)
  const upcoming = open.filter((i) => new Date(i.do_at).getTime() >= now)

  // Upcoming, grouped by day (already in time order)
  const todayKey = dayKey(new Date())
  const tomorrowKey = dayKey(new Date(Date.now() + 24 * 60 * 60 * 1000))
  const days: { key: string; items: Item[] }[] = []
  for (const i of upcoming) {
    const k = dayKey(i.do_at)
    const last = days[days.length - 1]
    if (last && last.key === k) last.items.push(i)
    else days.push({ key: k, items: [i] })
  }

  // Open announcements with no do date yet
  const unplanned: Ann[] = (allAnn ?? [])
    .filter(
      (a) =>
        isShown(hidden, a.subject as string | null) &&
        !plannedIds.has(a.id as string) &&
        !doneSet.has(a.id as string)
    )
    .map((a) => a as unknown as Ann)

  const sub = error
    ? ''
    : [
        `${upcoming.length} planned`,
        passed.length ? `${passed.length} passed` : '',
        doneItems.length ? `${doneItems.length} done` : '',
      ]
        .filter(Boolean)
        .join(' · ')

  return (
    <Shell>
      <div>
        <h1 className="title" style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <Avatar user={avatar} size={32} />
          My do dates
        </h1>
        <p className="sub">{sub}</p>
      </div>

      {error && (
        <p className="notice notice-err" role="alert">
          Couldn&apos;t load your do dates: {error.message}
        </p>
      )}

      {!error && open.length === 0 && unplanned.length === 0 && (
        <p className="empty">Nothing to plan right now.</p>
      )}

      {passed.length > 0 && (
        <section>
          <h2 className="day-h">
            Do date passed <span>{passed.length}</span>
          </h2>
          <ul className="panel rows">
            {passed.map((i) => (
              <DoRow key={i.id} item={i} done={false} plan={plan} />
            ))}
          </ul>
        </section>
      )}

      {days.map((d) => (
        <section key={d.key}>
          <h2 className="day-h">
            {dayLabel(d.key, todayKey, tomorrowKey)} <span>{d.items.length}</span>
          </h2>
          <ul className="panel rows">
            {d.items.map((i) => (
              <DoRow key={i.id} item={i} done={false} plan={plan} />
            ))}
          </ul>
        </section>
      ))}

      {unplanned.length > 0 && (
        <section id="unplanned">
          <h2 className="day-h">
            Not planned yet <span>{unplanned.length}</span>
          </h2>
          <ul className="panel rows">
            {unplanned.map((a) => (
              <li key={a.id} className="rowwrap">
                <Link href={`/announcements/${a.id}`} className="row">
                  <div style={{ minWidth: 0 }}>
                    <AnnTags subject={a.subject} kind={a.kind} platform={a.platform} />
                    <h3 className="row-title">{a.title}</h3>
                  </div>
                  <DueBadge dueAt={a.due_at} />
                </Link>
                <div className="plan-slot">
                  <DoPlanner
                    announcementId={a.id}
                    dueAt={a.due_at}
                    doAt={null}
                    startOpen={plan === a.id}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {doneItems.length > 0 && (
        <details className="donegroup">
          <summary>
            Done <span>{doneItems.length}</span>
          </summary>
          <ul className="panel rows">
            {doneItems.map((i) => (
              <DoRow key={i.id} item={i} done />
            ))}
          </ul>
        </details>
      )}
    </Shell>
  )
}

function DoRow({ item, done, plan }: { item: Item; done: boolean; plan?: string }) {
  return (
    <li className={`rowwrap ${done ? 'row-done' : ''}`}>
      <Link href={`/announcements/${item.id}`} className="row dorow">
        <span className="dotime">{timeOf(item.do_at)}</span>
        <div className="dorow-body">
          <AnnTags subject={item.subject} kind={item.kind} platform={item.platform} />
          <h3 className="row-title">{item.title}</h3>
          {!done && (
            <p className="dorow-due">
              <DueBadge dueAt={item.due_at} />
            </p>
          )}
        </div>
      </Link>
      <DoneToggle
        announcementId={item.id}
        initialDone={done}
        title={item.title}
        variant="row"
      />
      {!done && (
        <div className="plan-slot">
          <DoPlanner
            announcementId={item.id}
            dueAt={item.due_at}
            doAt={item.do_at}
            startOpen={plan === item.id}
          />
        </div>
      )}
    </li>
  )
}
