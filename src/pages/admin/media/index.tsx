import Head from 'next/head'
import type { GetServerSideProps } from 'next'
import { useMemo, useRef, useState } from 'react'
import { AdminChrome } from '@/components/admin/AdminChrome'
import { requireAdminPage, type AdminSessionProps } from '@/lib/cms/adminGuard'
import { listMedia, toMediaPublic } from '@/lib/cms/collections'
import type { CmsMediaKind, CmsMediaPublic } from '@/lib/cms/types'

type MediaProps = AdminSessionProps & {
  media: CmsMediaPublic[]
}

export default function AdminMediaPage({ email, media: initialMedia }: MediaProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [media, setMedia] = useState(initialMedia)
  const [alt, setAlt] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [kindFilter, setKindFilter] = useState<'all' | CmsMediaKind>('all')
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return media.filter((item) => {
      if (kindFilter !== 'all' && item.kind !== kindFilter) return false
      if (!needle) return true
      return (
        item.originalName.toLowerCase().includes(needle) ||
        item.filename.toLowerCase().includes(needle) ||
        (item.alt || '').toLowerCase().includes(needle) ||
        item.url.toLowerCase().includes(needle)
      )
    })
  }, [media, query, kindFilter])

  async function uploadFile(file: File) {
    setBusy(true)
    setMessage('')
    setError('')
    try {
      const body = new FormData()
      body.append('file', file)
      body.append('alt', alt)

      const response = await fetch('/api/cms/media', {
        method: 'POST',
        body,
      })
      const data = (await response.json()) as { media?: CmsMediaPublic; error?: string }
      if (!response.ok || !data.media) {
        setError(data.error || 'Upload failed.')
        return
      }
      setMedia((current) => [data.media!, ...current])
      setAlt('')
      setMessage('Uploaded. Previous media files are kept — nothing is overwritten.')
      if (inputRef.current) inputRef.current.value = ''
    } catch {
      setError('Upload failed.')
    } finally {
      setBusy(false)
    }
  }

  async function archiveMedia(id: string) {
    const response = await fetch(`/api/cms/media/${id}`, { method: 'DELETE' })
    if (!response.ok) return
    setMedia((current) => current.filter((item) => item.id !== id))
  }

  async function copyUrl(item: CmsMediaPublic) {
    try {
      await navigator.clipboard.writeText(item.url)
      setCopiedId(item.id)
      window.setTimeout(() => setCopiedId((current) => (current === item.id ? null : current)), 1400)
    } catch {
      setError('Could not copy URL.')
    }
  }

  return (
    <>
      <Head>
        <title>Media | HFMS Admin</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>

      <AdminChrome
        title="Media library"
        subtitle="Upload images and videos without replacing older CMS files."
        email={email}
      >
        {message ? <p className="cms-banner">{message}</p> : null}
        {error ? <p className="cms-banner cms-banner-error">{error}</p> : null}

        <section className="cms-panel">
          <h2>Upload</h2>
          <div className="cms-form-grid">
            <label>
              Alt text
              <input value={alt} onChange={(event) => setAlt(event.target.value)} />
            </label>
            <label>
              File
              <input
                ref={inputRef}
                type="file"
                accept="image/*,video/*"
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  if (file) void uploadFile(file)
                }}
                disabled={busy}
              />
            </label>
          </div>
          <p className="cms-help">
            Each upload creates a new file under `/uploads/cms`. Archiving hides media from the library
            but keeps the file so existing pages still work.
          </p>
        </section>

        <section className="cms-panel">
          <div className="cms-panel-head">
            <h2>Library</h2>
            <span className="cms-help">
              {filtered.length} of {media.length}
            </span>
          </div>

          <div className="cms-toolbar">
            <label className="cms-toolbar-search">
              Search
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Name, alt, or URL"
              />
            </label>
            <label>
              Type
              <select
                value={kindFilter}
                onChange={(event) => setKindFilter(event.target.value as 'all' | CmsMediaKind)}
              >
                <option value="all">All</option>
                <option value="image">Images</option>
                <option value="video">Videos</option>
                <option value="file">Files</option>
              </select>
            </label>
          </div>

          {filtered.length === 0 ? (
            <p className="cms-empty">No media matches these filters.</p>
          ) : (
            <div className="cms-media-grid">
              {filtered.map((item) => (
                <article key={item.id} className="cms-media-card">
                  {item.kind === 'image' ? (
                    <img src={item.url} alt={item.alt || item.originalName} />
                  ) : item.kind === 'video' ? (
                    <video src={item.url} controls preload="metadata" />
                  ) : (
                    <div className="cms-media-file">{item.originalName}</div>
                  )}
                  <div className="cms-media-meta">
                    <strong>{item.originalName}</strong>
                    <span>{item.kind} · {(item.filesize / 1024).toFixed(1)} KB</span>
                    <code>{item.url}</code>
                    <div className="cms-row-actions">
                      <button type="button" className="cms-ghost-btn" onClick={() => copyUrl(item)}>
                        {copiedId === item.id ? 'Copied' : 'Copy URL'}
                      </button>
                      <button type="button" className="cms-danger-btn" onClick={() => archiveMedia(item.id)}>
                        Archive
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </AdminChrome>
    </>
  )
}

export const getServerSideProps: GetServerSideProps<MediaProps> = async (context) => {
  const gate = await requireAdminPage(context)
  if (!gate.ok) return { redirect: gate.redirect }

  try {
    const media = await listMedia(false)
    return {
      props: {
        ...gate.props,
        media: media.map(toMediaPublic),
      },
    }
  } catch {
    return {
      props: {
        ...gate.props,
        media: [],
      },
    }
  }
}
