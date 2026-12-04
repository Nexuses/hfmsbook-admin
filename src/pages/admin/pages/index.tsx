import Head from 'next/head'
import Link from 'next/link'
import type { GetServerSideProps } from 'next'
import { useRouter } from 'next/router'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { AdminChrome } from '@/components/admin/AdminChrome'
import { PAGE_TEMPLATES } from '@/lib/cms/blocks'
import { requireAdminPage, type AdminSessionProps } from '@/lib/cms/adminGuard'
import { listPages, toPagePublic } from '@/lib/cms/collections'
import type { CmsPagePublic, CmsPageStatus, CmsPageTemplate } from '@/lib/cms/types'

type PagesProps = AdminSessionProps & {
  pages: CmsPagePublic[]
}

function publicHref(page: Pick<CmsPagePublic, 'slug' | 'template'>) {
  if (page.slug === 'home') return '/'
  if (page.template === 'event') return `/events/${page.slug}`
  return `/${page.slug}`
}

function formatUpdated(value: string) {
  try {
    return new Date(value).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return value
  }
}

export default function AdminPagesPage({ email, pages: initialPages }: PagesProps) {
  const router = useRouter()
  const [pages, setPages] = useState(initialPages)
  const [title, setTitle] = useState('')
  const [slug, setSlug] = useState('')
  const [template, setTemplate] = useState<CmsPageTemplate>('blank')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | CmsPageStatus>('all')
  const [templateFilter, setTemplateFilter] = useState<'all' | CmsPageTemplate>('all')
  const [actionId, setActionId] = useState<string | null>(null)

  useEffect(() => {
    if (router.query.focus === 'event') {
      setTemplate('event')
    }
  }, [router.query.focus])

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return pages.filter((page) => {
      if (statusFilter !== 'all' && page.status !== statusFilter) return false
      if (templateFilter !== 'all' && page.template !== templateFilter) return false
      if (!needle) return true
      return (
        page.title.toLowerCase().includes(needle) ||
        page.slug.toLowerCase().includes(needle) ||
        page.template.toLowerCase().includes(needle)
      )
    })
  }, [pages, query, statusFilter, templateFilter])

  async function createPage(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const response = await fetch('/api/cms/pages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, slug, template, status: 'draft' }),
      })
      const data = (await response.json()) as { page?: CmsPagePublic; error?: string }
      if (!response.ok || !data.page) {
        setError(data.error || 'Unable to create page.')
        return
      }
      await router.push(`/admin/pages/${data.page.id}`)
    } catch {
      setError('Unable to create page.')
    } finally {
      setBusy(false)
    }
  }

  async function deletePage(id: string) {
    if (!window.confirm('Delete this page? Media files are kept.')) return
    setActionId(id)
    try {
      const response = await fetch(`/api/cms/pages/${id}`, { method: 'DELETE' })
      if (!response.ok) return
      setPages((current) => current.filter((page) => page.id !== id))
    } finally {
      setActionId(null)
    }
  }

  async function duplicatePage(id: string) {
    setActionId(id)
    setError('')
    try {
      const response = await fetch(`/api/cms/pages/${id}/duplicate`, { method: 'POST' })
      const data = (await response.json()) as { page?: CmsPagePublic; error?: string }
      if (!response.ok || !data.page) {
        setError(data.error || 'Unable to duplicate page.')
        return
      }
      setPages((current) => [data.page!, ...current])
      await router.push(`/admin/pages/${data.page.id}`)
    } catch {
      setError('Unable to duplicate page.')
    } finally {
      setActionId(null)
    }
  }

  async function setPageStatus(page: CmsPagePublic, status: CmsPageStatus) {
    setActionId(page.id)
    setError('')
    try {
      const response = await fetch(`/api/cms/pages/${page.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      })
      const data = (await response.json()) as { page?: CmsPagePublic; error?: string }
      if (!response.ok || !data.page) {
        setError(data.error || 'Unable to update status.')
        return
      }
      setPages((current) => current.map((item) => (item.id === page.id ? data.page! : item)))
    } catch {
      setError('Unable to update status.')
    } finally {
      setActionId(null)
    }
  }

  return (
    <>
      <Head>
        <title>Pages | HFMS Admin</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>

      <AdminChrome
        title="Pages"
        subtitle="Create pages from templates, search drafts, duplicate, and publish live."
        email={email}
      >
        <section className="cms-panel">
          <h2>New page from template</h2>
          <form className="cms-form-grid" onSubmit={createPage}>
            <label>
              Title
              <input value={title} onChange={(event) => setTitle(event.target.value)} required />
            </label>
            <label>
              Slug
              <input
                value={slug}
                onChange={(event) => setSlug(event.target.value)}
                placeholder={template === 'event' ? 'london-2026' : 'about'}
              />
            </label>
            <label>
              Template
              <select
                value={template}
                onChange={(event) => setTemplate(event.target.value as CmsPageTemplate)}
              >
                {Object.entries(PAGE_TEMPLATES).map(([key, value]) => (
                  <option key={key} value={key}>
                    {value.label}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" className="cms-primary-btn" disabled={busy}>
              {busy ? 'Creating…' : 'Create page'}
            </button>
          </form>
          {error ? <p className="cms-inline-error">{error}</p> : null}
          <p className="cms-help">{PAGE_TEMPLATES[template].description}</p>
        </section>

        <section className="cms-panel">
          <div className="cms-panel-head">
            <h2>All pages</h2>
            <span className="cms-help">
              {filtered.length} of {pages.length}
            </span>
          </div>

          <div className="cms-toolbar">
            <label className="cms-toolbar-search">
              Search
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Title, slug, or template"
              />
            </label>
            <label>
              Status
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value as 'all' | CmsPageStatus)}
              >
                <option value="all">All</option>
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </select>
            </label>
            <label>
              Template
              <select
                value={templateFilter}
                onChange={(event) => setTemplateFilter(event.target.value as 'all' | CmsPageTemplate)}
              >
                <option value="all">All</option>
                {Object.entries(PAGE_TEMPLATES).map(([key, value]) => (
                  <option key={key} value={key}>
                    {value.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {filtered.length === 0 ? (
            <p className="cms-empty">No pages match these filters.</p>
          ) : (
            <ul className="cms-simple-list">
              {filtered.map((page) => (
                <li key={page.id}>
                  <div>
                    <strong>
                      {page.title}{' '}
                      <span
                        className={`cms-status-pill ${
                          page.status === 'published' ? 'is-published' : 'is-draft'
                        }`}
                      >
                        {page.status === 'published' ? 'Published' : 'Draft'}
                      </span>
                    </strong>
                    <span>
                      {publicHref(page)} · {PAGE_TEMPLATES[page.template]?.label || page.template} ·{' '}
                      {page.layout.length} blocks · Updated {formatUpdated(page.updatedAt)}
                    </span>
                  </div>
                  <div className="cms-row-actions">
                    <Link href={`/admin/pages/${page.id}`} className="cms-ghost-btn">
                      Edit
                    </Link>
                    <Link href={`/admin/pages/${page.id}/preview`} className="cms-ghost-btn">
                      Preview
                    </Link>
                    <a className="cms-ghost-btn" href={publicHref(page)} target="_blank" rel="noreferrer">
                      Live
                    </a>
                    <button
                      type="button"
                      className="cms-ghost-btn"
                      disabled={actionId === page.id}
                      onClick={() => duplicatePage(page.id)}
                    >
                      Duplicate
                    </button>
                    {page.status === 'published' ? (
                      <button
                        type="button"
                        className="cms-ghost-btn"
                        disabled={actionId === page.id}
                        onClick={() => setPageStatus(page, 'draft')}
                      >
                        Unpublish
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="cms-primary-btn"
                        disabled={actionId === page.id}
                        onClick={() => setPageStatus(page, 'published')}
                      >
                        Publish
                      </button>
                    )}
                    <button
                      type="button"
                      className="cms-danger-btn"
                      disabled={actionId === page.id}
                      onClick={() => deletePage(page.id)}
                    >
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </AdminChrome>
    </>
  )
}

export const getServerSideProps: GetServerSideProps<PagesProps> = async (context) => {
  const gate = await requireAdminPage(context)
  if (!gate.ok) return { redirect: gate.redirect }

  try {
    const pages = await listPages()
    return {
      props: {
        ...gate.props,
        pages: pages.map(toPagePublic),
      },
    }
  } catch {
    return {
      props: {
        ...gate.props,
        pages: [],
      },
    }
  }
}
