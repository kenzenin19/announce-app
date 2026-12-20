'use client'

import { useState, useTransition } from 'react'
import { ArrowDown, ArrowUp } from 'lucide-react'
import { addOption, deleteOption, moveOption, renameOption, setCourseLongName } from './actions'

type Item = { name: string; count: number; long?: string }

// One list (subjects or types): add, rename, reorder, delete.
export function OptionsManager({
  which,
  title,
  noun,
  items,
}: {
  which: 'subject' | 'kind' | 'platform'
  title: string
  noun: string
  items: Item[]
}) {
  const [newName, setNewName] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const [editValue, setEditValue] = useState('')
  const [newLong, setNewLong] = useState('')
  const [editingLong, setEditingLong] = useState<string | null>(null)
  const [longValue, setLongValue] = useState('')
  const isCourse = which === 'subject'
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [pending, start] = useTransition()

  function run(
    task: () => Promise<{ error?: string; count?: number }>,
    okText: (count: number) => string,
    after?: () => void
  ) {
    setMsg(null)
    start(async () => {
      const res = await task()
      if (res.error) {
        setMsg({ ok: false, text: res.error })
      } else {
        setMsg({ ok: true, text: okText(res.count ?? 0) })
        after?.()
      }
    })
  }

  function add(e: React.FormEvent) {
    e.preventDefault()
    const name = newName.trim()
    if (!name) return
    const long = newLong.trim()
    run(
      async () => {
        const res = await addOption(which, name)
        if (res.error || !isCourse || !long) return res
        return setCourseLongName(name, long)
      },
      () => `Added ${name}.`,
      () => {
        setNewName('')
        setNewLong('')
      }
    )
  }

  function saveLong(name: string) {
    const long = longValue.trim()
    run(
      () => setCourseLongName(name, long),
      () => (long ? `Full name of ${name} saved.` : `Full name of ${name} cleared.`),
      () => setEditingLong(null)
    )
  }

  function saveRename(oldName: string) {
    const name = editValue.trim()
    run(
      () => renameOption(which, oldName, name),
      (n) =>
        name === oldName
          ? 'Nothing changed.'
          : `Renamed to ${name}. ${n} announcement${n === 1 ? '' : 's'} updated, with no notifications.`,
      () => setEditing(null)
    )
  }

  function remove(item: Item) {
    const text =
      item.count > 0
        ? `Delete "${item.name}"? ${item.count} announcement${
            item.count === 1 ? '' : 's'
          } will change to None. Nobody gets a notification.`
        : `Delete "${item.name}"?`
    if (!confirm(text)) return
    run(
      () => deleteOption(which, item.name),
      () => `Deleted ${item.name}.`
    )
  }

  return (
    <section className="panel" aria-labelledby={`${which}-h`}>
      <h2 className="panel-h adm-h" id={`${which}-h`}>
        {title}
      </h2>

      <form className="sj-add" onSubmit={add}>
        <input
          className="input"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          maxLength={12}
          placeholder={`New ${noun}, like DS1`}
          aria-label={`New ${noun} name`}
          disabled={pending}
        />
        {isCourse && (
          <input
            className="input"
            value={newLong}
            onChange={(e) => setNewLong(e.target.value)}
            maxLength={80}
            placeholder="Full name (optional), like Data Structures"
            aria-label="Full course name (optional)"
            disabled={pending}
          />
        )}
        <button
          type="submit"
          className="btn btn-primary"
          disabled={pending || !newName.trim()}
        >
          Add
        </button>
      </form>

      {msg && (
        <p className={`${msg.ok ? 'ok' : 'err'} adm-pad`} role={msg.ok ? 'status' : 'alert'}>
          {msg.text}
        </p>
      )}

      {items.length === 0 ? (
        <p className="empty adm-pad">
          No {noun}s yet. Announcements can still be set to None.
        </p>
      ) : (
        <ul className="adm-list">
          {items.map((it, i) => (
            <li key={it.name} className="adm-item">
              {editingLong === it.name ? (
                <form
                  className="sj-edit"
                  onSubmit={(e) => {
                    e.preventDefault()
                    saveLong(it.name)
                  }}
                >
                  <input
                    className="input"
                    value={longValue}
                    onChange={(e) => setLongValue(e.target.value)}
                    maxLength={80}
                    placeholder="Full name, like Machine Learning"
                    aria-label={`Full name for ${it.name}`}
                    autoFocus
                    disabled={pending}
                  />
                  <button type="submit" className="btn btn-primary btn-sm" disabled={pending}>
                    Save
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setEditingLong(null)}
                    disabled={pending}
                  >
                    Cancel
                  </button>
                </form>
              ) : editing === it.name ? (
                <form
                  className="sj-edit"
                  onSubmit={(e) => {
                    e.preventDefault()
                    saveRename(it.name)
                  }}
                >
                  <input
                    className="input"
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    maxLength={12}
                    aria-label={`New name for ${it.name}`}
                    autoFocus
                    disabled={pending}
                  />
                  <button type="submit" className="btn btn-primary btn-sm" disabled={pending}>
                    Save
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setEditing(null)}
                    disabled={pending}
                  >
                    Cancel
                  </button>
                </form>
              ) : (
                <>
                  <div className="adm-main">
                    <p className="adm-name">{it.name}</p>
                    {isCourse && (
                      <p className="hint">{it.long ? it.long : 'No full name yet'}</p>
                    )}
                    <p className="hint">
                      {it.count === 0
                        ? 'Not used yet'
                        : `${it.count} announcement${it.count === 1 ? '' : 's'}`}
                    </p>
                  </div>
                  <div className="adm-actions">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      aria-label={`Move ${it.name} up`}
                      disabled={pending || i === 0}
                      onClick={() =>
                        run(() => moveOption(which, it.name, -1), () => 'Moved.')
                      }
                    >
                      <ArrowUp size={14} strokeWidth={1.75} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      aria-label={`Move ${it.name} down`}
                      disabled={pending || i === items.length - 1}
                      onClick={() =>
                        run(() => moveOption(which, it.name, 1), () => 'Moved.')
                      }
                    >
                      <ArrowDown size={14} strokeWidth={1.75} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      disabled={pending}
                      onClick={() => {
                        setEditing(it.name)
                        setEditValue(it.name)
                        setMsg(null)
                      }}
                    >
                      Rename
                    </button>
                    {isCourse && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={pending}
                        onClick={() => {
                          setEditingLong(it.name)
                          setLongValue(it.long ?? '')
                          setMsg(null)
                        }}
                      >
                        Full name
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      disabled={pending}
                      onClick={() => remove(it)}
                    >
                      Delete
                    </button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
