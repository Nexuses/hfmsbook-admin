import type { GetServerSideProps } from 'next'
import { FaqPage } from '@/views/FaqPage'
import { loadPublishedPage } from '@/lib/cms/loadPage'
import type { CmsBlock } from '@/lib/cms/types'

type FaqProps = {
  layout: CmsBlock[] | null
  seo: { title?: string; description?: string } | null
}

export default function FaqRoutePage({ layout, seo }: FaqProps) {
  return <FaqPage layout={layout} seo={seo} />
}

export const getServerSideProps: GetServerSideProps<FaqProps> = async ({ res }) => {
  res.setHeader('Cache-Control', 'no-store, must-revalidate')
  const page = await loadPublishedPage('faq')
  return {
    props: {
      layout: page?.layout || null,
      seo: page?.seo || null,
    },
  }
}
