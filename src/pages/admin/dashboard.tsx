import Head from 'next/head'
import Link from 'next/link'
import type { GetServerSideProps } from 'next'
import { useState } from 'react'
import { AdminChrome } from '@/components/admin/AdminChrome'
import { requireAdminPage, type AdminSessionProps } from '@/lib/cms/adminGuard'
import { listMedia, listPages, toPagePublic } from '@/lib/cms/collections'
import type { CmsPagePublic } from '@/lib/cms/types'
import {
  formatSubmissionWhen,
  formTypeLabel,
  submissionSummary,
  type FormSubmissionCounts,
  type FormSubmissionRow,
} from '@/lib/formSubmissions'

type DashboardProps = AdminSessionProps & {
  pages: CmsPagePublic[]
  mediaCount: number
  submissionCounts: FormSubmissionCounts
  recentSubmissions: FormSubmissionRow[]
}

function publicHref(page: Pick<CmsPagePublic, 'slug' | 'template'>) {
  if (page.slug === 'home') return '/'
  if (page.template === 'event') return `/events/${page.slug}`
  return `/${page.slug}`
}

export default function AdminDashboardPage({
  email,
  pages,
  mediaCount,
  submissionCounts,
  recentSubmissions,
}: DashboardProps) {
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const published = pages.filter((page) => page.status === 'published').length
  const drafts = pages.filter((page) => page.status === 'draft').length
  const events = pages.filter((page) => page.template === 'event').length

  async function seedDefaults() {
    setBusy(true)
    setMessage('')
    try {
      const response = await fetch('/api/cms/seed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ force: false }),
      })
      const data = (await response.json()) as { ok?: boolean; error?: string }
      if (!response.ok || !data.ok) {
        setMessage(data.error || 'Seed failed.')
        return
      }
      setMessage('Homepage and FAQ templates are ready in Pages.')
      window.location.reload()
    } catch {
      setMessage('Seed failed.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Head>
        <title>CMS Dashboard | HFMS Admin</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>

      <AdminChrome
        title="CMS Dashboard"
        subtitle="Pages, blocks, media, menus, and event templates — live without redeploy."
        email={email}
        actions={
          <>
            <Link href="/admin/pages" className="cms-ghost-btn">
              New page
            </Link>
            <button type="button" className="cms-primary-btn" onClick={seedDefaults} disabled={busy}>
              {busy ? 'Seeding…' : 'Seed homepage + FAQ'}
            </button>
          </>
        }
      >
        {message ? <p className="cms-banner">{message}</p> : null}

        <div className="cms-stat-grid">
          <article className="cms-stat-card">
            <span>Pages</span>
            <strong>{pages.length}</strong>
          </article>
          <article className="cms-stat-card">
            <span>Published</span>
            <strong>{published}</strong>
          </article>
          <article className="cms-stat-card">
            <span>Drafts</span>
            <strong>{drafts}</strong>
          </article>
          <article className="cms-stat-card">
            <span>Events</span>
            <strong>{events}</strong>
          </article>
          <article className="cms-stat-card">
            <span>Media files</span>
            <strong>{mediaCount}</strong>
          </article>
          <article className="cms-stat-card">
            <span>Form submissions</span>
            <strong>{submissionCounts.total}</strong>
          </article>
          <article className="cms-stat-card">
            <span>Audiobook ask</span>
            <strong>{submissionCounts.audiobookAsk}</strong>
          </article>
          <article className="cms-stat-card">
            <span>Audiobook join</span>
            <strong>{submissionCounts.audiobookJoin}</strong>
          </article>
        </div>

        <section className="cms-panel">
          <div className="cms-panel-head">
            <h2>Quick links</h2>
          </div>
          <div className="cms-row-actions cms-row-actions-wrap">
            <Link href="/admin/pages" className="cms-ghost-btn">
              Manage pages
            </Link>
            <Link href="/admin/submissions" className="cms-ghost-btn">
              Form submissions
            </Link>
            <Link href="/admin/wall" className="cms-ghost-btn">
              The Wall notes
            </Link>
            <Link href="/admin/media" className="cms-ghost-btn">
              Media library
            </Link>
            <Link href="/admin/settings" className="cms-ghost-btn">
              Menus & footer
            </Link>
            <Link href="/admin/pages?focus=event" className="cms-ghost-btn">
              Create event page
            </Link>
          </div>
        </section>

        <section className="cms-panel">
          <div className="cms-panel-head">
            <h2>Recent form submissions</h2>
            <Link href="/admin/submissions" className="cms-ghost-btn">
              View all
            </Link>
          </div>
          {recentSubmissions.length === 0 ? (
            <p className="cms-empty">No form submissions yet.</p>
          ) : (
            <ul className="cms-simple-list">
              {recentSubmissions.map((row) => (
                <li key={`${row.formType}-${row.id}`}>
                  <div>
                    <strong>
                      {row.name || 'Untitled'}{' '}
                      <span className="cms-status-pill is-draft">{formTypeLabel(row.formType)}</span>
                    </strong>
                    <span>
                      {formatSubmissionWhen(row.createdAt)}
                      {row.email ? ` · ${row.email}` : row.phone ? ` · ${row.phone}` : ''}
                      {' · '}
                      {submissionSummary(row)}
                    </span>
                  </div>
                  <div className="cms-row-actions">
                    <Link href="/admin/submissions" className="cms-ghost-btn">
                      Open
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="cms-panel">
          <div className="cms-panel-head">
            <h2>Recent pages</h2>
            <Link href="/admin/pages" className="cms-ghost-btn">
              View all
            </Link>
          </div>
          {pages.length === 0 ? (
            <p className="cms-empty">No pages yet. Seed defaults or create a page from a template.</p>
          ) : (
            <ul className="cms-simple-list">
              {pages.slice(0, 8).map((page) => (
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
                      {publicHref(page)} · {page.template} · {page.layout.length} blocks
                    </span>
                  </div>
                  <div className="cms-row-actions">
                    <Link href={`/admin/pages/${page.id}`} className="cms-ghost-btn">
                      Edit
                    </Link>
                    <Link href={`/admin/pages/${page.id}/preview`} className="cms-ghost-btn">
                      Preview
                    </Link>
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

export const getServerSideProps: GetServerSideProps<DashboardProps> = async (context) => {
  const gate = await requireAdminPage(context)
  if (!gate.ok) return { redirect: gate.redirect }

  const emptyCounts: FormSubmissionCounts = {
    total: 0,
    join: 0,
    contact: 0,
    audiobookAsk: 0,
    audiobookJoin: 0,
  }

  try {
    const { getFormSubmissionCounts, listFormSubmissions } = await import('@/lib/formSubmissions.server')
    const [pages, media, submissionCounts, recentSubmissions] = await Promise.all([
      listPages(),
      listMedia(false),
      getFormSubmissionCounts(),
      listFormSubmissions({ type: 'all', limit: 6 }),
    ])
    return {
      props: {
        ...gate.props,
        pages: pages.map(toPagePublic),
        mediaCount: media.length,
        submissionCounts,
        recentSubmissions,
      },
    }
  } catch {
    return {
      props: {
        ...gate.props,
        pages: [],
        mediaCount: 0,
        submissionCounts: emptyCounts,
        recentSubmissions: [],
      },
    }
  }
}
