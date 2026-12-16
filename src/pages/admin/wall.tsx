import Head from 'next/head'
import Link from 'next/link'
import type { GetServerSideProps } from 'next'
import { useMemo, useState } from 'react'
import { AdminChrome } from '@/components/admin/AdminChrome'
import { requireAdminPage, type AdminSessionProps } from '@/lib/cms/adminGuard'
import { formatWallWhen, type WallSubmissionRow } from '@/lib/wallSubmissions'
import { createWallNoteFromDb, scatterWallNotes } from '@/data/wall'

type WallAdminPageProps = AdminSessionProps & {
  notes: WallSubmissionRow[]
  mongoConfigured: boolean
}

export default function AdminWallPage({ email, notes: initialNotes, mongoConfigured }: WallAdminPageProps) {
  const [notes, setNotes] = useState(initialNotes)
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return notes
    return notes.filter((note) => {
      const haystack = `${note.word} ${note.name}`.toLowerCase()
      return haystack.includes(q)
    })
  }, [notes, query])

  const visualNotes = useMemo(
    () =>
      scatterWallNotes(
        rows.map((note) => createWallNoteFromDb(note.id, note.word, note.name)),
      ),
    [rows],
  )

  function toggleSelected(id: string) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function toggleSelectAll() {
    if (selected.size === rows.length) {
      setSelected(new Set())
      return
    }
    setSelected(new Set(rows.map((row) => row.id)))
  }

  async function deleteIds(ids: string[]) {
    if (ids.length === 0 || busy) return
    const label = ids.length === 1 ? 'this note' : `${ids.length} notes`
    if (!window.confirm(`Remove ${label} from The Wall on the live site?`)) return

    setBusy(true)
    setMessage(null)
    try {
      const response = await fetch('/api/cms/wall', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids }),
      })
      const data = (await response.json().catch(() => ({}))) as { deleted?: number; error?: string }
      if (!response.ok) {
        setMessage(data.error || 'Delete failed.')
        return
      }
      const removed = new Set(ids)
      setNotes((prev) => prev.filter((note) => !removed.has(note.id)))
      setSelected((prev) => {
        const next = new Set(prev)
        ids.forEach((id) => next.delete(id))
        return next
      })
      setMessage(`Removed ${data.deleted ?? ids.length} note(s). The live Wall updates on refresh.`)
    } catch {
      setMessage('Delete failed. Try again.')
    } finally {
      setBusy(false)
    }
  }

  async function thinOldestHalf() {
    if (busy || notes.length < 2) return
    if (
      !window.confirm(
        `Remove the oldest half of wall notes (${Math.floor(notes.length / 2)} of ${notes.length})?`,
      )
    ) {
      return
    }

    setBusy(true)
    setMessage(null)
    try {
      const response = await fetch('/api/cms/wall', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'thin' }),
      })
      const data = (await response.json().catch(() => ({}))) as {
        deleted?: number
        kept?: number
        error?: string
      }
      if (!response.ok) {
        setMessage(data.error || 'Could not thin wall notes.')
        return
      }

      const refresh = await fetch('/api/cms/wall')
      const refreshed = (await refresh.json()) as { notes: WallSubmissionRow[] }
      setNotes(refreshed.notes || [])
      setSelected(new Set())
      setMessage(`Removed ${data.deleted ?? 0} oldest notes. ${data.kept ?? refreshed.notes?.length ?? 0} kept.`)
    } catch {
      setMessage('Could not thin wall notes. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Head>
        <title>The Wall | HFMS Admin</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>

      <AdminChrome
        title="The Wall"
        subtitle="Every sticky note from the live homepage. Remove notes here and they disappear on the site."
        email={email}
        actions={
          <>
            <button
              type="button"
              className="cms-ghost-btn"
              disabled={busy || notes.length < 2}
              onClick={() => void thinOldestHalf()}
            >
              Remove oldest half
            </button>
            <button
              type="button"
              className="cms-danger-btn"
              disabled={busy || selected.size === 0}
              onClick={() => void deleteIds([...selected])}
            >
              Delete selected ({selected.size})
            </button>
          </>
        }
      >
        {!mongoConfigured ? (
          <p className="cms-empty">
            Wall storage is not configured. Set <code>MONGODB_URI</code> on production so notes can load here.
          </p>
        ) : null}

        <div className="cms-stat-grid">
          <article className="cms-stat-card">
            <span>Total notes</span>
            <strong>{notes.length}</strong>
          </article>
          <article className="cms-stat-card">
            <span>Shown now</span>
            <strong>{rows.length}</strong>
          </article>
          <article className="cms-stat-card">
            <span>Selected</span>
            <strong>{selected.size}</strong>
          </article>
        </div>

        {message ? <p className="cms-muted">{message}</p> : null}

        <section className="cms-panel">
          <div className="cms-panel-head">
            <h2>Visual wall</h2>
            <span className="cms-muted">Click a note to select · Delete removes it from production</span>
          </div>

          {rows.length === 0 ? (
            <p className="cms-empty">No wall notes yet.</p>
          ) : (
            <div className="cms-wall-board" aria-label="Wall notes preview">
              {visualNotes.map((note) => {
                const isSelected = selected.has(note.id)
                return (
                  <button
                    key={note.id}
                    type="button"
                    className={`cms-wall-note${isSelected ? ' is-selected' : ''}`}
                    style={{
                      left: `${note.x}%`,
                      top: `${note.y}%`,
                      transform: `rotate(${note.rotation}deg)`,
                    }}
                    onClick={() => toggleSelected(note.id)}
                    title={`${note.word} — ${note.name}`}
                  >
                    <span className="cms-wall-note-word">{note.word}</span>
                    <span className="cms-wall-note-name">{note.name}</span>
                  </button>
                )
              })}
            </div>
          )}
        </section>

        <section className="cms-panel">
          <div className="cms-panel-head">
            <h2>All notes</h2>
            <span className="cms-muted">{rows.length} shown</span>
          </div>

          <div className="cms-submissions-toolbar">
            <label className="cms-toolbar-search">
              Search
              <input
                type="search"
                value={query}
                placeholder="Word or name…"
                onChange={(event) => setQuery(event.target.value)}
              />
            </label>
          </div>

          {rows.length === 0 ? (
            <p className="cms-empty">No matching notes.</p>
          ) : (
            <div className="cms-table-wrap">
              <table className="cms-table">
                <thead>
                  <tr>
                    <th>
                      <input
                        type="checkbox"
                        checked={rows.length > 0 && selected.size === rows.length}
                        onChange={toggleSelectAll}
                        aria-label="Select all visible notes"
                      />
                    </th>
                    <th>When</th>
                    <th>Word</th>
                    <th>Name</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id}>
                      <td>
                        <input
                          type="checkbox"
                          checked={selected.has(row.id)}
                          onChange={() => toggleSelected(row.id)}
                          aria-label={`Select ${row.word} by ${row.name}`}
                        />
                      </td>
                      <td>{formatWallWhen(row.createdAt)}</td>
                      <td>
                        <strong>{row.word}</strong>
                      </td>
                      <td>{row.name || 'Anonymous'}</td>
                      <td>
                        <button
                          type="button"
                          className="cms-danger-btn"
                          disabled={busy}
                          onClick={() => void deleteIds([row.id])}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <p>
          <Link href="/admin/dashboard" className="cms-ghost-btn">
            Back to dashboard
          </Link>
        </p>
      </AdminChrome>
    </>
  )
}

export const getServerSideProps: GetServerSideProps<WallAdminPageProps> = async (context) => {
  const gate = await requireAdminPage(context)
  if (!gate.ok) return { redirect: gate.redirect }

  const mongoConfigured = Boolean(process.env.MONGODB_URI)
  let notes: WallSubmissionRow[] = []

  if (mongoConfigured) {
    try {
      const { listWallSubmissions } = await import('@/lib/wallSubmissions.server')
      notes = await listWallSubmissions()
    } catch (error) {
      console.error('Failed to load wall submissions for admin:', error)
    }
  }

  return {
    props: {
      ...gate.props,
      notes,
      mongoConfigured,
    },
  }
}
