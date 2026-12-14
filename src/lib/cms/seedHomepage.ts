import { AUDIOBOOK_META, AUDIOBOOK_PAGE_SLUG } from '@/data/audiobook'
import { CITIES, CITIES_HEADING } from '@/data/cities'
import { FAQ_HEADING, FAQ_ITEMS, FAQ_META } from '@/data/faq'
import { buildDefaultLitFestsData } from '@/data/litFests'
import { FEATURES } from '@/data/site'
import { TESTIMONIALS_HEADING, TESTIMONIAL_ROWS } from '@/data/testimonials'
import { buildDefaultBookAnimationData } from './bookDefaults'
import { createBlock, createLayoutFromTemplate } from './blocks'
import { ensureCmsIndexes, findPageBySlug, getCmsPagesCollection } from './collections'
import {
  buildDefaultAuthorHeroData,
  buildDefaultCityEventsData,
  buildDefaultMosaicData,
  buildDefaultPromiseData,
  buildDefaultWallData,
} from './sectionDefaults'
import type { CmsBlock, CmsPage } from './types'

function homepageLayout(): CmsBlock[] {
  const layout: CmsBlock[] = [
    createBlock('hero', {
      data: {
        quote:
          'The greatest danger of the artificial intelligence (AI) age is not smarter machines. It is humans slowly losing belief in their own uniqueness.',
        ctaLabel: 'Meet Vineet Nayar',
        showVideo: true,
        youtubeId: 'uToRdEeLfw8',
        videoLabel: 'Watch the video',
        videoTitle: 'Why humans still matter',
      },
    }),
    createBlock('bookAnimation', { data: buildDefaultBookAnimationData() }),
  ]

  if (FEATURES.movement) layout.push(createBlock('movement'))
  if (FEATURES.truth) layout.push(createBlock('truth'))
  if (FEATURES.conversation) layout.push(createBlock('conversation'))
  if (FEATURES.manifesto) layout.push(createBlock('manifesto'))
  if (FEATURES.sparks) layout.push(createBlock('sparks'))
  if (FEATURES.experience) layout.push(createBlock('experience'))

  layout.push(
    createBlock('cities', {
      data: {
        heading: { ...CITIES_HEADING },
        cities: structuredClone(CITIES),
      },
    }),
  )
  layout.push(createBlock('litFestsA', { data: buildDefaultLitFestsData() }))
  layout.push(createBlock('litFestsB', { data: buildDefaultLitFestsData() }))
  layout.push(createBlock('cityEvents', { data: buildDefaultCityEventsData() }))
  layout.push(createBlock('authorHero', { data: buildDefaultAuthorHeroData() }))
  layout.push(createBlock('mosaic', { data: buildDefaultMosaicData() }))

  if (FEATURES.wallIframe) layout.push(createBlock('wallIframe'))
  if (FEATURES.faq) {
    layout.push(
      createBlock('faq', {
        data: {
          heading: { ...FAQ_HEADING },
          items: structuredClone(FAQ_ITEMS),
        },
      }),
    )
  }

  layout.push(createBlock('wall', { data: buildDefaultWallData() }))

  if (FEATURES.testimonials) {
    layout.push(
      createBlock('testimonials', {
        data: {
          heading: { ...TESTIMONIALS_HEADING },
          rows: structuredClone(TESTIMONIAL_ROWS),
        },
      }),
    )
  }

  layout.push(createBlock('promise', { data: buildDefaultPromiseData() }))
  return layout
}

export async function seedHomepagePage(force = false) {
  await ensureCmsIndexes()
  const existing = await findPageBySlug('home')
  const pages = await getCmsPagesCollection()
  const now = new Date()

  if (existing && !force) {
    return { created: false, page: existing }
  }

  const doc: CmsPage = {
    title: 'Homepage',
    slug: 'home',
    template: 'home',
    status: 'published',
    seo: {
      title: 'The Humans First Series - Stay Curious. Stay Inspired.',
      description:
        'A movement-led experience website for The Humans First Series with Vineet Nayar.',
    },
    layout: homepageLayout(),
    createdAt: existing?.createdAt || now,
    updatedAt: now,
  }

  if (existing) {
    await pages.updateOne(
      { _id: existing._id },
      {
        $set: {
          title: doc.title,
          template: doc.template,
          status: doc.status,
          seo: doc.seo,
          layout: doc.layout,
          updatedAt: now,
        },
      },
    )
    return { created: false, page: { ...existing, ...doc, updatedAt: now } }
  }

  const result = await pages.insertOne(doc)
  return { created: true, page: { ...doc, _id: result.insertedId } }
}

export async function seedFaqPage(force = false) {
  await ensureCmsIndexes()
  const existing = await findPageBySlug('faq')
  const pages = await getCmsPagesCollection()
  const now = new Date()

  if (existing && !force) {
    return { created: false, page: existing }
  }

  const layout = createLayoutFromTemplate('faq').map((block) => {
    if (block.blockType !== 'faq') return block
    return {
      ...block,
      data: {
        heading: { ...FAQ_HEADING },
        items: structuredClone(FAQ_ITEMS),
      },
    }
  })

  const doc: CmsPage = {
    title: 'FAQ',
    slug: 'faq',
    template: 'faq',
    status: 'published',
    seo: {
      title: FAQ_META.title,
      description: FAQ_META.description,
    },
    layout,
    createdAt: existing?.createdAt || now,
    updatedAt: now,
  }

  if (existing) {
    await pages.updateOne(
      { _id: existing._id },
      {
        $set: {
          title: doc.title,
          template: doc.template,
          status: doc.status,
          seo: doc.seo,
          layout: doc.layout,
          updatedAt: now,
        },
      },
    )
    return { created: false, page: { ...existing, ...doc, updatedAt: now } }
  }

  const result = await pages.insertOne(doc)
  return { created: true, page: { ...doc, _id: result.insertedId } }
}

/** Creates the editable /audiobook page (Admin > Pages) the first time it is needed. */
export async function seedAudiobookPage(force = false) {
  await ensureCmsIndexes()
  const existing = await findPageBySlug(AUDIOBOOK_PAGE_SLUG)
  const pages = await getCmsPagesCollection()
  const now = new Date()

  if (existing && !force) {
    return { created: false, page: existing }
  }

  const doc: CmsPage = {
    title: 'Audiobook',
    slug: AUDIOBOOK_PAGE_SLUG,
    template: 'audiobook',
    status: 'published',
    seo: {
      title: AUDIOBOOK_META.title,
      description: AUDIOBOOK_META.description,
    },
    layout: createLayoutFromTemplate('audiobook'),
    createdAt: existing?.createdAt || now,
    updatedAt: now,
  }

  if (existing) {
    await pages.updateOne(
      { _id: existing._id },
      {
        $set: {
          title: doc.title,
          template: doc.template,
          status: doc.status,
          seo: doc.seo,
          layout: doc.layout,
          updatedAt: now,
        },
      },
    )
    return { created: false, page: { ...existing, ...doc, updatedAt: now } }
  }

  const result = await pages.insertOne(doc)
  return { created: true, page: { ...doc, _id: result.insertedId } }
}
