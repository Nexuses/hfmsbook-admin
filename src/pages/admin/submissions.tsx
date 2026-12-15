import Head from 'next/head'
import Link from 'next/link'
import type { GetServerSideProps } from 'next'
import { useMemo, useState } from 'react'
import { AdminChrome } from '@/components/admin/AdminChrome'
import { requireAdminPage, type AdminSessionProps } from '@/lib/cms/adminGuard'
import {
  formatSubmissionWhen,
  formTypeLabel,
  submissionSummary,
  type FormSubmissionCounts,
  type FormSubmissionRow,
  type FormSubmissionType,
} from '@/lib/formSubmissions'

type FilterKey = 'all' | FormSubmissionType

type SubmissionsPageProps = AdminSessionProps & {
  submissions: FormSubmissionRow[]
  counts: FormSubmissionCounts
  initialFilter: FilterKey
}

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'audiobook-ask', label: 'Audiobook ask' },
  { key: 'audiobook-join', label: 'Audiobook join' },
  { key: 'contact', label: 'Contact' },
  { key: 'join', label: 'Event join' },
]

function countForFilter(counts: FormSubmissionCounts, key: FilterKey) {
  if (key === 'all') return counts.total
  if (key === 'audiobook-ask') return counts.audiobookAsk
  if (key === 'audiobook-join') return counts.audiobookJoin
  if (key === 'contact') return counts.contact
  return counts.join
}

export default function AdminSubmissionsPage({
  email,
  submissions,
  counts,
  initialFilter,
}: SubmissionsPageProps) {
  const [filter, setFilter] = useState<FilterKey>(initialFilter)
  const [query, setQuery] = useState('')

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    return submissions.filter((row) => {
      if (filter !== 'all' && row.formType !== filter) return false
      if (!q) return true
      const haystack = [
        row.name,
        row.email,
        row.phone,
        row.city,
        row.role,
        row.question,
        row.message,
        row.wants.join(' '),
        formTypeLabel(row.formType),
      ]
        .join(' ')
        .toLowerCase()
      return haystack.includes(q)
    })
  }, [submissions, filter, query])

  return (
    <>
      <Head>
        <title>Form submissions | HFMS Admin</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>

      <AdminChrome
        title="Form submissions"
        subtitle="Ask Vineet, community join, contact, and event registrations saved from the site."
        email={email}
      >
        <div className="cms-stat-grid">
          <article className="cms-stat-card">
            <span>Total</span>
            <strong>{counts.total}</strong>
          </article>
          <article className="cms-stat-card">
            <span>Audiobook ask</span>
            <strong>{counts.audiobookAsk}</strong>
          </article>
          <article className="cms-stat-card">
            <span>Audiobook join</span>
            <strong>{counts.audiobookJoin}</strong>
          </article>
          <article className="cms-stat-card">
            <span>Contact</span>
            <strong>{counts.contact}</strong>
          </article>
          <article className="cms-stat-card">
            <span>Event join</span>
            <strong>{counts.join}</strong>
          </article>
        </div>

        <section className="cms-panel">
          <div className="cms-panel-head">
            <h2>All submissions</h2>
            <span className="cms-muted">{rows.length} shown</span>
          </div>

          <div className="cms-submissions-toolbar">
            <div className="cms-filter-pills">
              {FILTERS.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  className={`cms-filter-pill${filter === item.key ? ' is-active' : ''}`}
                  onClick={() => setFilter(item.key)}
                >
                  {item.label} ({countForFilter(counts, item.key)})
                </button>
              ))}
            </div>
            <label className="cms-toolbar-search">
              Search
              <input
                type="search"
                value={query}
                placeholder="Name, email, phone, city…"
                onChange={(event) => setQuery(event.target.value)}
              />
            </label>
          </div>

          {rows.length === 0 ? (
            <p className="cms-empty">
              No submissions yet. When someone fills an Audiobook, Contact, or Join form, it will show up here
              (and a notification email is sent).
            </p>
          ) : (
            <div className="cms-table-wrap">
              <table className="cms-table">
                <thead>
                  <tr>
                    <th>When</th>
                    <th>Form</th>
                    <th>Name</th>
                    <th>Contact</th>
                    <th>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={`${row.formType}-${row.id}`}>
                      <td>{formatSubmissionWhen(row.createdAt)}</td>
                      <td>
                        <span className="cms-status-pill is-draft">{formTypeLabel(row.formType)}</span>
                      </td>
                      <td>
                        <strong>{row.name || '—'}</strong>
                        {row.city || row.role ? (
                          <span className="cms-table-sub">
                            {[row.city, row.role].filter(Boolean).join(' · ')}
                          </span>
                        ) : null}
                      </td>
                      <td>
                        {row.email ? (
                          <a href={`mailto:${row.email}`} className="cms-table-link">
                            {row.email}
                          </a>
                        ) : (
                          '—'
                        )}
                        {row.phone ? <span className="cms-table-sub">{row.phone}</span> : null}
                      </td>
                      <td>
                        <span className="cms-table-detail">{submissionSummary(row)}</span>
                        {row.formType === 'audiobook-ask' || row.formType === 'audiobook-join' ? (
                          <span className="cms-table-sub">
                            {[
                              row.updatesEmail ? 'Email updates' : null,
                              row.updatesWhatsapp ? 'WhatsApp updates' : null,
                              row.publish ? 'OK to publish' : null,
                            ]
                              .filter(Boolean)
                              .join(' · ') || null}
                          </span>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <p className="cms-muted">
          Notification emails also go to{' '}
          <code>AUDIOBOOK_NOTIFY_EMAIL</code> / <code>CONTACT_NOTIFY_EMAIL</code> /{' '}
          <code>JOIN_NOTIFY_EMAIL</code> in <code>.env.local</code>.
        </p>
        <p>
          <Link href="/admin/dashboard" className="cms-ghost-btn">
            Back to dashboard
          </Link>
        </p>
      </AdminChrome>
    </>
  )
}

export const getServerSideProps: GetServerSideProps<SubmissionsPageProps> = async (context) => {
  const gate = await requireAdminPage(context)
  if (!gate.ok) return { redirect: gate.redirect }

  const raw = typeof context.query.type === 'string' ? context.query.type : 'all'
  const initialFilter: FilterKey =
    raw === 'join' ||
    raw === 'contact' ||
    raw === 'audiobook-ask' ||
    raw === 'audiobook-join' ||
    raw === 'all'
      ? raw
      : 'all'

  const { getFormSubmissionCounts, listFormSubmissions } = await import('@/lib/formSubmissions.server')
  const [submissions, counts] = await Promise.all([
    listFormSubmissions({ type: 'all', limit: 300 }),
    getFormSubmissionCounts(),
  ])

  return {
    props: {
      ...gate.props,
      submissions,
      counts,
      initialFilter,
    },
  }
}
