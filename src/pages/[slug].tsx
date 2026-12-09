import type { GetServerSideProps } from 'next'
import { CmsPublicPage } from '@/components/cms/CmsPublicPage'
import { loadPublishedPage } from '@/lib/cms/loadPage'
import type { CmsPagePublic } from '@/lib/cms/types'

const RESERVED_SLUGS = new Set([
  'admin',
  'api',
  'book',
  'contact',
  'faq',
  'flipbook',
  'paris',
  'about-vineet-nayar',
  'audiobook',
  'home',
  '_next',
  'uploads',
])

type SlugPageProps = {
  page: CmsPagePublic
}

export default function DynamicCmsSlugPage({ page }: SlugPageProps) {
  return <CmsPublicPage page={page} />
}

export const getServerSideProps: GetServerSideProps<SlugPageProps> = async (context) => {
  context.res.setHeader('Cache-Control', 'no-store, must-revalidate')
  const slug = typeof context.params?.slug === 'string' ? context.params.slug : ''

  if (!slug || RESERVED_SLUGS.has(slug)) {
    return { notFound: true }
  }

  const page = await loadPublishedPage(slug)
  if (!page || !page.layout?.length) {
    return { notFound: true }
  }

  return {
    props: { page },
  }
}
