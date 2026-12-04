import Head from 'next/head'
import { CmsPageRenderer } from '@/components/cms/BlockRenderer'
import type { CmsPagePublic } from '@/lib/cms/types'

export function CmsPublicPage({ page }: { page: CmsPagePublic }) {
  const title = page.seo?.title || page.title
  const description = page.seo?.description || ''

  return (
    <>
      <Head>
        <title>{title}</title>
        {description ? <meta name="description" content={description} /> : null}
      </Head>
      <main id="top" className="cms-public-page">
        <CmsPageRenderer layout={page.layout} />
      </main>
    </>
  )
}
