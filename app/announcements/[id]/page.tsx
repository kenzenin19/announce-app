import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, MessageCircle, Pencil } from 'lucide-react'
import { Shell } from '@/components/app-shell'
import { AnnTags } from '@/components/ann-tags'
import { DoneToggle } from '@/components/done-toggle'
import { SeenMarker } from '@/components/seen-marker'
import { DueBadge } from '@/components/due-badge'
import { getCurrentUser } from '@/lib/auth'
import { authorName, formatDateTime } from '@/lib/format'
import { Avatar } from '@/components/avatar'
import { avatarUserFrom } from '@/lib/avatars'
import { loadComments } from '@/lib/comments-server'
import { CommentSection } from '@/components/comments/comment-section'
import '@/components/comments/comments.css'
import { deleteAnnouncement } from '../actions'
import { DeleteButton } from './delete-button'
import { DoDateForm } from './do-date-form'

export default async function AnnouncementPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const { supabase, user, role, avatar } = await getCurrentUser()
  const isStaff = role === 'admin' || role === 'mod'

  const [{ data: a }, { data: mine }, { data: doneRow }, { comments, people }] =
    await Promise.all([
      supabase
        .from('announcements')
        .select(
          'id, title, body, due_at, created_at, updated_at, created_by, subject, kind, platform, profiles!announcements_created_by_fkey(name, avatar_key, avatar_url, border_key)'
        )
        .eq('id', id)
        .maybeSingle(),
      supabase
        .from('do_dates')
        .select('do_at')
        .eq('announcement_id', id)
        .eq('user_id', user.id)
        .maybeSingle(),
      supabase
        .from('completions')
        .select('announcement_id')
        .eq('announcement_id', id)
        .eq('user_id', user.id)
        .maybeSingle(),
      loadComments(supabase, id, isStaff),
    ])

  if (!a) notFound()

  // Admin can change any; a mod only the ones they posted (the database enforces this too)
  const canDelete =
    role === 'admin' || (role === 'mod' && a.created_by === user.id)
  const canEdit = canDelete
  // @everyone: the person who posted it, mods and admins (the database enforces this too)
  const canEveryone = isStaff || a.created_by === user.id
  const author = authorName(a.profiles)
  const authorAvatar = avatarUserFrom(a.profiles)
  const liveCount = comments.filter((c) => !c.deletedAt).length

  return (
    <Shell>
      <SeenMarker announcementId={a.id} />
      <Link href="/" className="back">
        <ArrowLeft size={16} aria-hidden="true" />
        Announcements
      </Link>

      <article className="panel panel-pad">
        <header className="ig-head">
          {authorAvatar && <Avatar user={authorAvatar} size={40} />}
          <div className="ig-who">
            <strong>{author ?? 'Someone'}</strong>
            <small>
              {formatDateTime(a.created_at)}
              {a.updated_at ? ` · edited ${formatDateTime(a.updated_at)}` : ''}
            </small>
          </div>
          <div className="titlerow-actions" style={{ marginLeft: 'auto' }}>
            {canEdit && (
              <Link href={`/announcements/${a.id}/edit`} className="btn btn-secondary btn-sm">
                <Pencil size={14} strokeWidth={1.75} aria-hidden="true" />
                Edit
              </Link>
            )}
          </div>
        </header>

        <div style={{ marginTop: 12 }}>
          <AnnTags subject={a.subject} kind={a.kind} platform={a.platform} />
        </div>
        <h1 className="ig-title">{a.title}</h1>
        {a.body ? <p className="prose">{a.body}</p> : <p className="hint">No details.</p>}

        <div className="ig-meta">
          <DueBadge dueAt={a.due_at} />
          <DoneToggle
            announcementId={a.id}
            initialDone={Boolean(doneRow)}
            title={a.title}
            variant="detail"
          />
        </div>

        <div className="ig-inner">
          <DoDateForm
            announcementId={a.id}
            initialDoAt={mine?.do_at ?? null}
            dueAt={a.due_at}
          />
        </div>

        <div className="ig-bar">
          <span>
            <MessageCircle size={18} strokeWidth={1.75} aria-hidden="true" />
            {liveCount} comment{liveCount === 1 ? '' : 's'}
          </span>
        </div>
      </article>

      <CommentSection
        announcementId={a.id}
        comments={comments}
        people={people}
        me={{ id: user.id, ...avatar }}
        isStaff={isStaff}
        canEveryone={canEveryone}
      />

      {canDelete && (
        <div className="danger-zone">
          <p className="hint" style={{ maxWidth: 420 }}>
            Deleting removes this announcement, its comments and files, and
            everyone&apos;s do dates for it.
          </p>
          <DeleteButton title={a.title} action={deleteAnnouncement.bind(null, a.id)} />
        </div>
      )}
    </Shell>
  )
}
