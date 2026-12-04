import Head from 'next/head'
import Link from 'next/link'
import type { GetServerSideProps } from 'next'
import { CmsPageRenderer } from '@/components/cms/BlockRenderer'
import { requireAdminPage, type AdminSessionProps } from '@/lib/cms/adminGuard'
import { findPageById, toPagePublic } from '@/lib/cms/collections'
import type { CmsPagePublic } from '@/lib/cms/types'

type PreviewProps = AdminSessionProps & {
  page: CmsPagePublic
}

export default function AdminPagePreview({ page }: PreviewProps) {
  return (
    <>
      <Head>
        <title>{`Preview · ${page.title} | HFMS Admin`}</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>

      <div className="cms-preview-bar">
        <div className="cms-preview-bar-inner">
          <span className="cms-preview-badge">
            Draft preview · {page.status === 'published' ? 'also published' : 'not live yet'}
          </span>
          <div className="cms-inline-actions">
            <Link href={`/admin/pages/${page.id}`} className="cms-ghost-btn">
              ← Back to editor
            </Link>
            <a
              className="cms-ghost-btn"
              href={page.slug === 'home' ? '/' : page.template === 'event' ? `/events/${page.slug}` : `/${page.slug}`}
              target="_blank"
              rel="noreferrer"
            >
              Open live URL
            </a>
          </div>
        </div>
      </div>

      <main id="top" className="cms-preview-frame">
        <CmsPageRenderer layout={page.layout} />
      </main>

      <style jsx global>{`
        .cms-preview-bar {
          position: sticky;
          top: 0;
          z-index: 50;
          background: rgba(255, 255, 255, 0.94);
          border-bottom: 1px solid #e7e7e2;
          backdrop-filter: blur(8px);
        }
        .cms-preview-bar-inner {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 12px clamp(16px, 3vw, 28px);
        }
      `}</style>
    </>
  )
}

export const getServerSideProps: GetServerSideProps<PreviewProps> = async (context) => {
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

  return {
    props: {
      ...gate.props,
      page: toPagePublic(page),
    },
  }
}
