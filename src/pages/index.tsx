import type { GetServerSideProps } from 'next'
import { HomePage } from '@/views/HomePage'
import { loadPublishedPage } from '@/lib/cms/loadPage'
import type { CmsBlock } from '@/lib/cms/types'

type IndexProps = {
  layout: CmsBlock[] | null
}

export default function IndexPage({ layout }: IndexProps) {
  return <HomePage layout={layout} />
}

export const getServerSideProps: GetServerSideProps<IndexProps> = async ({ res }) => {
  res.setHeader('Cache-Control', 'no-store, must-revalidate')
  const page = await loadPublishedPage('home')
  return {
    props: {
      layout: page?.layout || null,
    },
  }
}
