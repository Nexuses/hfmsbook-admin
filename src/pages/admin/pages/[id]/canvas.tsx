import Head from 'next/head'
import type { GetServerSideProps } from 'next'
import { VisualCanvas } from '@/components/cms/VisualCanvas'
import { requireAdminPage, type AdminSessionProps } from '@/lib/cms/adminGuard'
import { hasLegacyAudiobookBlock, migrateLegacyAudiobookPage } from '@/lib/cms/audiobookMigration'
import { findPageById, toPagePublic } from '@/lib/cms/collections'
import { withLitFests } from '@/lib/cms/litFestsInject'
import type { CmsBlock } from '@/lib/cms/types'

type CanvasProps = AdminSessionProps & { layout: CmsBlock[] }

/** The page as visitors see it, with the editing overlay. Embedded by the admin editor. */
export default function AdminPageCanvas({ layout }: CanvasProps) {
  return (
    <>
      <Head>
        <title>Visual editor canvas</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>
      <main id="top" className="cms-visual-canvas-page">
        <VisualCanvas initialLayout={layout} />
      </main>
    </>
  )
}

export const getServerSideProps: GetServerSideProps<CanvasProps> = async (context) => {
  const gate = await requireAdminPage(context)
  if (!gate.ok) return { redirect: gate.redirect }
  context.res.setHeader('Cache-Control', 'no-store')

  const id = typeof context.params?.id === 'string' ? context.params.id : ''
  const page = id ? await findPageById(id) : null
  if (!page) return { redirect: { destination: '/admin/pages', permanent: false } }

  const current = hasLegacyAudiobookBlock(page.layout) ? await migrateLegacyAudiobookPage(page) : page
  const pub = toPagePublic(current)
  // Same as the editor page: the home page gets the literature festival sections injected.
  const layout = pub.template === 'home' ? withLitFests(pub.layout) : pub.layout
  return { props: { ...gate.props, layout } }
}
