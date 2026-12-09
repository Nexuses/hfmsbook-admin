import Head from 'next/head'
import type { GetServerSideProps } from 'next'
import { CmsPageRenderer } from '@/components/cms/BlockRenderer'
import { renderAudiobookBlock } from '@/components/sections/audiobook/blocks'
import { AUDIOBOOK_PAGE_SECTIONS, AUDIOBOOK_META, AUDIOBOOK_PAGE_SLUG } from '@/data/audiobook'
import { hasLegacyAudiobookBlock, migrateLegacyAudiobookPage } from '@/lib/cms/audiobookMigration'
import { findPageBySlug, toPagePublic } from '@/lib/cms/collections'
import { loadPublishedPage } from '@/lib/cms/loadPage'
import { seedAudiobookPage } from '@/lib/cms/seedHomepage'
import type { CmsBlock } from '@/lib/cms/types'
import type { WithId } from 'mongodb'
import type { CmsPage } from '@/lib/cms/types'

type AudiobookProps = {
  layout: CmsBlock[] | null
  seo: { title?: string; description?: string } | null
}

export default function AudiobookRoutePage({ layout, seo }: AudiobookProps) {
  const title = seo?.title || AUDIOBOOK_META.title
  const description = seo?.description || AUDIOBOOK_META.description

  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
      </Head>
      <main id="top">
        {layout?.length ? (
          <CmsPageRenderer layout={layout} />
        ) : (
          AUDIOBOOK_PAGE_SECTIONS.map((type) => <div key={type}>{renderAudiobookBlock(type)}</div>)
        )}
      </main>
    </>
  )
}

export const getServerSideProps: GetServerSideProps<AudiobookProps> = async ({ res }) => {
  res.setHeader('Cache-Control', 'no-store, must-revalidate')

  let page = await loadPublishedPage(AUDIOBOOK_PAGE_SLUG)

  // First visit: create the editable page so it shows up in Admin > Pages.
  if (!page && process.env.MONGODB_URL) {
    try {
      const seeded = await seedAudiobookPage(false)
      // A page that exists but is a draft stays hidden from the public on purpose.
      const seededPage = seeded.page as WithId<CmsPage>
      // The page may exist and be published even though the cached lookup above came back empty
      // (for example a brief database hiccup). Only a draft stays hidden.
      if (seeded.created || seededPage.status === 'published') page = toPagePublic(seededPage)
      else return { notFound: true }
    } catch {
      page = null
    }
  }

  // Pages saved with the old single Audiobook block are converted to one block per section.
  if (page && hasLegacyAudiobookBlock(page.layout)) {
    try {
      const doc = await findPageBySlug(AUDIOBOOK_PAGE_SLUG)
      if (doc) page = toPagePublic(await migrateLegacyAudiobookPage(doc))
    } catch {
      // keep the page as loaded; the legacy block still renders
    }
  }

  return {
    props: {
      // "Warm up your thinking" was removed from this page; hide it even in older saved layouts.
      layout: page?.layout?.filter((block) => block.blockType !== 'audiobookThink') || null,
      seo: page?.seo || null,
    },
  }
}
