import { findPageBySlug, toPagePublic } from './collections'
import type { CmsPagePublic } from './types'

export async function loadPublishedPage(slug: string): Promise<CmsPagePublic | null> {
  try {
    if (!process.env.MONGODB_URL) return null
    const page = await findPageBySlug(slug)
    if (!page || page.status !== 'published') return null
    return toPagePublic(page)
  } catch {
    return null
  }
}
