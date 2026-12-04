import { getEventRecapBySlug, type EventRecap } from '@/data/eventRecaps'
import { findPageBySlug, getCmsPagesCollection, toPagePublic } from './collections'
import type { CmsPagePublic } from './types'

export function eventPageToRecap(page: CmsPagePublic): EventRecap {
  const metaBlock = page.layout.find((block) => block.blockType === 'eventMeta' && block.enabled)
  const meta: Record<string, unknown> = {
    ...(page.eventMeta || {}),
    ...(metaBlock?.data || {}),
  }
  const city = typeof meta.city === 'string' && meta.city ? meta.city : page.title
  const date = typeof meta.date === 'string' ? meta.date : ''
  const venue = typeof meta.venue === 'string' ? meta.venue : ''
  const gallery = Array.isArray(meta.gallery)
    ? meta.gallery
        .map((entry: unknown) => {
          const item = entry && typeof entry === 'object' ? (entry as Record<string, unknown>) : {}
          return typeof item.url === 'string' ? item.url : ''
        })
        .filter(Boolean)
    : []

  return {
    slug: page.slug,
    city,
    buttonLabel: `Inside ${city} Event`,
    dateDisplay: date || undefined,
    venue: venue || undefined,
    recapNote: page.seo?.description,
    gallery,
  }
}

export async function loadCmsEventPage(slug: string): Promise<CmsPagePublic | null> {
  try {
    if (!process.env.MONGODB_URL) return null
    const page = await findPageBySlug(slug)
    if (!page || page.status !== 'published' || page.template !== 'event') return null
    return toPagePublic(page)
  } catch {
    return null
  }
}

export async function loadEventForPublic(slug: string): Promise<
  | { source: 'cms'; page: CmsPagePublic }
  | { source: 'static'; recap: EventRecap }
  | null
> {
  const cmsPage = await loadCmsEventPage(slug)
  if (cmsPage) return { source: 'cms', page: cmsPage }

  const recap = getEventRecapBySlug(slug)
  if (recap) return { source: 'static', recap }
  return null
}

export async function listFeaturedCmsEvents(): Promise<CmsPagePublic[]> {
  try {
    if (!process.env.MONGODB_URL) return []
    const pages = await getCmsPagesCollection()
    const docs = await pages
      .find({
        status: 'published',
        template: 'event',
        'eventMeta.featured': true,
      })
      .sort({ updatedAt: -1 })
      .limit(12)
      .toArray()
    return docs.map(toPagePublic)
  } catch {
    return []
  }
}
