import { cached } from './memoryCache'
import { findPageBySlug, toPagePublic } from './collections'
import type { CmsPagePublic } from './types'

const PAGE_CACHE_MS = 10_000

export async function loadPublishedPage(slug: string): Promise<CmsPagePublic | null> {
  try {
    if (!process.env.MONGODB_URL) return null
    return await cached(`page:${slug}`, PAGE_CACHE_MS, async () => {
      const page = await findPageBySlug(slug)
      if (!page || page.status !== 'published') return null
      return toPagePublic(page)
    })
  } catch {
    return null
  }
}
