import Head from 'next/head'
import { CmsPageRenderer } from '@/components/cms/BlockRenderer'
import { FaqAccordion } from '@/components/sections/faq/FaqAccordion'
import { FAQ_HEADING, FAQ_META } from '@/data/faq'
import type { CmsBlock } from '@/lib/cms/types'

export function FaqPage({
  layout,
  seo,
}: {
  layout?: CmsBlock[] | null
  seo?: { title?: string; description?: string } | null
}) {
  const title = seo?.title || FAQ_META.title
  const description = seo?.description || FAQ_META.description

  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
      </Head>

      <main id="top" className="hfms-faq-page">
        {layout?.length ? (
          <CmsPageRenderer layout={layout} />
        ) : (
          <section className="hfms-faq-section" aria-label="Frequently asked questions">
            <div className="hfms-faq-wrap">
              <div className="hfms-faq-copy">
                <p className="hfms-faq-eyebrow">{FAQ_HEADING.eyebrow}</p>
                <h1 className="hfms-faq-title">
                  <span className="hfms-faq-title-lead">{FAQ_HEADING.titleLead}</span>
                  <span className="hand-highlight">{FAQ_HEADING.titleHighlight}</span>
                </h1>
                <p className="hfms-faq-lede">{FAQ_HEADING.lede}</p>
              </div>
              <FaqAccordion />
            </div>
          </section>
        )}
      </main>
    </>
  )
}
