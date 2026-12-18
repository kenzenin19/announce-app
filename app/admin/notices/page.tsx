import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Pencil } from 'lucide-react'
import { Shell } from '@/components/app-shell'
import { getCurrentUser } from '@/lib/auth'
import { formatDateTime } from '@/lib/format'
import { AdminTabs } from '../admin-tabs'
import { NoticeForm, type NoticeInitial } from './notice-form'
import { DeleteNoticeButton } from './delete-notice-button'
import { setNoticeActive } from './actions'
import '../admin.css'
import './notices.css'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

type Row = {
  id: string
  title: string
  body: string
  style: string
  active: boolean
  ends_at: string | null
  updated_at: string
}

export default async function NoticesPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>
}) {
  const { supabase, role } = await getCurrentUser()
  if (role !== 'admin') redirect('/')

  const sp = await searchParams
  const editId = sp.edit && UUID.test(sp.edit) ? sp.edit : null

  const { data, error } = await supabase
    .from('admin_notices')
    .select('id, title, body, style, active, ends_at, updated_at')
    .order('created_at', { ascending: false })

  const rows = (data ?? []) as Row[]
  const now = new Date()
  const editing = editId ? rows.find((r) => r.id === editId) : undefined
  const initial: NoticeInitial | undefined = editing
    ? {
        id: editing.id,
        title: editing.title,
        body: editing.body,
        style: editing.style,
        ends_at: editing.ends_at,
      }
    : undefined

  return (
    <Shell>
      <div>
        <h1 className="title">Admin</h1>
        <p className="sub">Members, announcements and what people have been doing.</p>
      </div>

      <AdminTabs active="notices" />

      <section className="panel panel-pad" aria-labelledby="nform-h">
        <h2 className="panel-h" id="nform-h">
          {editing ? 'Edit notice' : 'New notice'}
        </h2>
        <p className="hint" style={{ margin: '4px 0 12px' }}>
          A banner stays at the top of the board. A pop-up opens once when someone
          opens the app. People can close either one; it comes back if you edit it.
        </p>
        <NoticeForm key={initial?.id ?? 'new'} initial={initial} />
      </section>

      <section className="panel" aria-labelledby="nlist-h">
        <h2 className="panel-h adm-h" id="nlist-h">
          Your notices
        </h2>
        {error ? (
          <p className="err adm-pad" role="alert">
            Couldn&apos;t load notices: {error.message}. Did you run the notices SQL
            (file 15)?
          </p>
        ) : rows.length === 0 ? (
          <p className="empty adm-pad">No notices yet.</p>
        ) : (
          <ul className="adm-list">
            {rows.map((n) => {
              const ended = n.ends_at
                ? new Date(n.ends_at).getTime() <= now.getTime()
                : false
              const status = ended ? 'Ended' : n.active ? 'On' : 'Off'
              return (
                <li key={n.id} className="adm-item adm-item-top">
                  <div className="adm-main">
                    <p className="adm-name">
                      {n.title || 'Untitled notice'}
                      <span className="adm-pill">
                        {n.style === 'popup' ? 'Pop-up' : 'Banner'}
                      </span>
                      <span
                        className={`adm-pill ${
                          status === 'On' ? 'adm-pill-posted' : ''
                        }`}
                      >
                        {status}
                      </span>
                    </p>
                    <p className="adm-detail nt-body">{n.body}</p>
                    <p className="hint">
                      {n.ends_at
                        ? `${ended ? 'Ended' : 'Ends'} ${formatDateTime(n.ends_at)}`
                        : 'No end time'}
                    </p>
                  </div>
                  <div className="adm-actions">
                    <Link
                      href={`/admin/notices?edit=${n.id}`}
                      className="btn btn-secondary btn-sm"
                    >
                      <Pencil size={14} strokeWidth={1.75} aria-hidden="true" />
                      Edit
                    </Link>
                    <form action={setNoticeActive.bind(null, n.id, !n.active)}>
                      <button type="submit" className="btn btn-secondary btn-sm">
                        {n.active ? 'Turn off' : 'Turn on'}
                      </button>
                    </form>
                    <DeleteNoticeButton id={n.id} label={n.title || 'Untitled notice'} />
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </Shell>
  )
}
