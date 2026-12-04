import Head from 'next/head'
import type { GetServerSideProps } from 'next'
import { CmsPageRenderer } from '@/components/cms/BlockRenderer'
import { loadEventForPublic } from '@/lib/cms/loadEvents'
import type { CmsPagePublic } from '@/lib/cms/types'
import type { EventRecap } from '@/data/eventRecaps'
import { EventRecapPage } from '@/views/EventRecapPage'

type EventRouteProps =
  | { source: 'cms'; page: CmsPagePublic }
  | { source: 'static'; recap: EventRecap }

export default function EventRecapRoutePage(props: EventRouteProps) {
  if (props.source === 'cms') {
    return (
      <>
        <Head>
          <title>{props.page.seo?.title || props.page.title}</title>
          {props.page.seo?.description ? (
            <meta name="description" content={props.page.seo.description} />
          ) : null}
        </Head>
        <main id="top">
          <CmsPageRenderer layout={props.page.layout} />
        </main>
      </>
    )
  }

  return <EventRecapPage recap={props.recap} />
}

export const getServerSideProps: GetServerSideProps<EventRouteProps> = async ({ params, res }) => {
  res.setHeader('Cache-Control', 'no-store, must-revalidate')
  const slug = typeof params?.city === 'string' ? params.city : ''
  if (!slug) return { notFound: true }

  const loaded = await loadEventForPublic(slug)
  if (!loaded) return { notFound: true }

  if (loaded.source === 'cms') {
    return { props: { source: 'cms', page: loaded.page } }
  }

  return { props: { source: 'static', recap: loaded.recap } }
}
