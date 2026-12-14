import { withLitFests } from '@/lib/cms/litFestsInject'
import Head from 'next/head'
import { hasLegacyAudiobookBlock, migrateLegacyAudiobookPage } from '@/lib/cms/audiobookMigration'
import Link from 'next/link'
import type { GetServerSideProps } from 'next'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AdminChrome } from '@/components/admin/AdminChrome'
import { BlockBuilder } from '@/components/admin/BlockBuilder'
import { VisualEditor } from '@/components/admin/VisualEditor'
import { useLayoutHistory } from '@/hooks/useLayoutHistory'
import { requireAdminPage, type AdminSessionProps } from '@/lib/cms/adminGuard'
import { findPageById, toPagePublic } from '@/lib/cms/collections'
import type { CmsBlock, CmsPagePublic, CmsPageStatus } from '@/lib/cms/types'

type EditorProps = AdminSessionProps & {
  page: CmsPagePublic
}

function publicHref(page: Pick<CmsPagePublic, 'slug' | 'template'>) {
  if (page.slug === 'home') return '/'
  if (page.template === 'event') return `/events/${page.slug}`
  return `/${page.slug}`
}

export default function AdminPageEditor({ email, page: initialPage }: EditorProps) {
  const [page, setPage] = useState(initialPage)
  const history = useLayoutHistory(initialPage.layout)
  const { layout, setLayout } = history
  const [historyTick, setHistoryTick] = useState(0)
  const [mode, setMode] = useState<'visual' | 'structure'>('visual')
  const [title, setTitle] = useState(initialPage.title)
  const [slug, setSlug] = useState(initialPage.slug)
  const [status, setStatus] = useState<CmsPageStatus>(initialPage.status)
  const [seoTitle, setSeoTitle] = useState(initialPage.seo?.title || '')
  const [seoDescription, setSeoDescription] = useState(initialPage.seo?.description || '')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [copied, setCopied] = useState(false)
  const layoutRef = useRef(layout)
  const saveRef = useRef<() => Promise<void>>(async () => undefined)
  const savedSnapshot = useRef(
    JSON.stringify({
      title: initialPage.title,
      slug: initialPage.slug,
      status: initialPage.status,
      seoTitle: initialPage.seo?.title || '',
      seoDescription: initialPage.seo?.description || '',
      layout: initialPage.layout,
    }),
  )

  useEffect(() => {
    layoutRef.current = layout
  }, [layout])

  useEffect(() => {
    const next = JSON.stringify({
      title,
      slug,
      status,
      seoTitle,
      seoDescription,
      layout,
    })
    setDirty(next !== savedSnapshot.current)
  }, [title, slug, status, seoTitle, seoDescription, layout])

  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!dirty) return
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [dirty])

  const liveNote = useMemo(() => {
    if (status === 'published') {
      return 'Published: after Save, the public site shows these blocks immediately (no deploy).'
    }
    return 'Draft: hidden on the public site until you Publish and Save.'
  }, [status])

  async function savePage(nextStatus?: CmsPageStatus) {
    setBusy(true)
    setMessage('')
    setError('')
    const statusToSave = nextStatus || status
    try {
      const layoutToSave = layoutRef.current
      const response = await fetch(`/api/cms/pages/${page.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          slug,
          status: statusToSave,
          seo: { title: seoTitle, description: seoDescription },
          layout: layoutToSave,
        }),
      })
      const data = (await response.json()) as { page?: CmsPagePublic; error?: string }
      if (!response.ok || !data.page) {
        setError(data.error || 'Save failed.')
        return
      }
      setPage(data.page)
      history.reset(data.page.layout)
      setTitle(data.page.title)
      setSlug(data.page.slug)
      setStatus(data.page.status)
      setSeoTitle(data.page.seo?.title || '')
      setSeoDescription(data.page.seo?.description || '')
      savedSnapshot.current = JSON.stringify({
        title: data.page.title,
        slug: data.page.slug,
        status: data.page.status,
        seoTitle: data.page.seo?.title || '',
        seoDescription: data.page.seo?.description || '',
        layout: data.page.layout,
      })
      setDirty(false)
      setMessage(
        data.page.status === 'published'
          ? 'Saved and live. Hard-refresh the public page if your browser cached an older view.'
          : 'Saved as draft. Not visible on the public site until Published.',
      )
    } catch {
      setError('Save failed.')
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    saveRef.current = () => savePage()
  })

  const undo = useCallback(() => {
    if (history.undo()) setHistoryTick((n) => n + 1)
  }, [history])
  const redo = useCallback(() => {
    if (history.redo()) setHistoryTick((n) => n + 1)
  }, [history])
  const saveFromChild = useCallback(() => void saveRef.current(), [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
        event.preventDefault()
        void saveRef.current()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  async function copyPublicUrl() {
    const href = publicHref({ slug, template: page.template })
    const absolute = typeof window !== 'undefined' ? `${window.location.origin}${href}` : href
    try {
      await navigator.clipboard.writeText(absolute)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      setError('Could not copy URL.')
    }
  }

  return (
    <>
      <Head>
        <title>{`Edit ${page.title} | HFMS Admin`}</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>

      <AdminChrome
        title={`Edit: ${page.title}`}
        subtitle={`Slug /${page.slug} · Template ${page.template}`}
        email={email}
        actions={
          <>
            <Link href="/admin/pages" className="cms-ghost-btn">
              ← Back
            </Link>
            <Link href={`/admin/pages/${page.id}/preview`} className="cms-ghost-btn">
              Preview
            </Link>
            <a className="cms-ghost-btn" href={publicHref(page)} target="_blank" rel="noreferrer">
              View live
            </a>
            {status === 'published' ? (
              <button
                type="button"
                className="cms-ghost-btn"
                disabled={busy}
                onClick={() => savePage('draft')}
              >
                Unpublish
              </button>
            ) : (
              <button
                type="button"
                className="cms-primary-btn"
                disabled={busy}
                onClick={() => savePage('published')}
              >
                Publish now
              </button>
            )}
            <button type="button" className="cms-primary-btn" onClick={() => savePage()} disabled={busy}>
              {busy ? 'Saving…' : dirty ? 'Save page*' : 'Save page'}
            </button>
          </>
        }
      >
        <div className="cms-back-row">
          <Link href="/admin/pages" className="cms-ghost-btn">
            ← Back to pages
          </Link>
          <span className={`cms-status-pill ${status === 'published' ? 'is-published' : 'is-draft'}`}>
            {status === 'published' ? 'Published' : 'Draft'}
          </span>
          {dirty ? <span className="cms-help">Unsaved changes · Ctrl/Cmd+S to save</span> : null}
        </div>

        <p className="cms-banner">{liveNote}</p>
        {message ? <p className="cms-banner">{message}</p> : null}
        {error ? <p className="cms-banner cms-banner-error">{error}</p> : null}

        <section className="cms-panel">
          <h2>Page settings</h2>
          <div className="cms-form-grid">
            <label>
              Title
              <input value={title} onChange={(event) => setTitle(event.target.value)} />
            </label>
            <label>
              Slug
              <input value={slug} onChange={(event) => setSlug(event.target.value)} />
            </label>
            <label>
              Status
              <select value={status} onChange={(event) => setStatus(event.target.value as CmsPageStatus)}>
                <option value="draft">Draft (hidden)</option>
                <option value="published">Published (live)</option>
              </select>
            </label>
            <label>
              SEO title
              <input value={seoTitle} onChange={(event) => setSeoTitle(event.target.value)} />
            </label>
            <label>
              SEO description
              <input value={seoDescription} onChange={(event) => setSeoDescription(event.target.value)} />
            </label>
          </div>
          <div className="cms-row-actions" style={{ marginTop: 12 }}>
            <p className="cms-help" style={{ margin: 0 }}>
              Public URL: <code>{publicHref({ slug, template: page.template })}</code>
            </p>
            <button type="button" className="cms-ghost-btn" onClick={copyPublicUrl}>
              {copied ? 'Copied' : 'Copy URL'}
            </button>
          </div>
          {page.template === 'event' ? (
            <p className="cms-help">
              Event pages go live at <code>/events/{slug || '…'}</code>. Edit city/date/venue in the Event
              details block below. Featured events can drive homepage tour cards once published.
            </p>
          ) : null}
        </section>

        <section className="cms-panel">
          <div className="cms-row-actions" style={{ marginBottom: 10 }}>
            <h2 style={{ margin: 0 }}>Page builder</h2>
            <div className="cms-ve-devices" role="tablist" aria-label="Editing mode">
              <button type="button" className={mode === 'visual' ? 'is-active' : ''} onClick={() => setMode('visual')}>
                Visual editor
              </button>
              <button type="button" className={mode === 'structure' ? 'is-active' : ''} onClick={() => setMode('structure')}>
                Structure (list)
              </button>
            </div>
          </div>
          {mode === 'visual' ? (
            <VisualEditor
              pageId={page.id}
              layout={layout}
              onChange={setLayout}
              onUndo={undo}
              onRedo={redo}
              onSave={saveFromChild}
              canUndo={history.canUndo}
              canRedo={history.canRedo}
              historyTick={historyTick}
              dirty={dirty}
              busy={busy}
              published={status === 'published'}
              onPublish={() => void savePage('published')}
            />
          ) : (
            <>
              <p className="cms-help">
                Drag blocks from the library onto the page to add them, and drag the ⋮⋮ handle to reorder.
                Duplicate a block to reuse it. Disable a block to hide it without deleting.
              </p>
              <BlockBuilder layout={layout} onChange={(next) => setLayout(next)} />
            </>
          )}
        </section>
      </AdminChrome>
    </>
  )
}

export const getServerSideProps: GetServerSideProps<EditorProps> = async (context) => {
  const gate = await requireAdminPage(context)
  if (!gate.ok) return { redirect: gate.redirect }

  const id = typeof context.params?.id === 'string' ? context.params.id : ''
  const page = id ? await findPageById(id) : null
  if (!page) {
    return {
      redirect: {
        destination: '/admin/pages',
        permanent: false,
      },
    }
  }

  // Old single-block Audiobook pages are converted to one block per section when opened.
  const current = hasLegacyAudiobookBlock(page.layout) ? await migrateLegacyAudiobookPage(page) : page

  return {
    props: {
      ...gate.props,
      page: withLitFestsOnHome(toPagePublic(current)),
    },
  }
}

function withLitFestsOnHome<T extends { template: string; layout: CmsBlock[] }>(page: T): T {
  return page.template === 'home' ? { ...page, layout: withLitFests(page.layout) } : page
}
