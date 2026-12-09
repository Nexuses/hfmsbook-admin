import type { WithId } from 'mongodb'
import { AUDIOBOOK_PAGE_SECTIONS, splitLegacyAudiobookData } from '@/data/audiobook'
import { createBlock } from './blocks'
import { getCmsPagesCollection } from './collections'
import type { CmsBlock, CmsPage } from './types'

export function hasLegacyAudiobookBlock(layout: CmsBlock[] | undefined) {
  return Boolean(layout?.some((block) => block.blockType === 'audiobook'))
}

/** Swaps the old single "Audiobook page" block for one block per section (content is kept). */
export function splitAudiobookBlocks(layout: CmsBlock[]): CmsBlock[] {
  return layout.flatMap((block) => {
    if (block.blockType !== 'audiobook') return [block]
    const parts = splitLegacyAudiobookData(block.data)
    return AUDIOBOOK_PAGE_SECTIONS.map((type) =>
      createBlock(type, { data: parts[type], enabled: block.enabled }),
    )
  })
}

/** Converts a saved page in the database, once, and returns the updated page. */
export async function migrateLegacyAudiobookPage(page: WithId<CmsPage>): Promise<WithId<CmsPage>> {
  if (!hasLegacyAudiobookBlock(page.layout)) return page
  const layout = splitAudiobookBlocks(page.layout)
  try {
    const pages = await getCmsPagesCollection()
    await pages.updateOne({ _id: page._id }, { $set: { layout, updatedAt: new Date() } })
  } catch {
    // Still show the converted layout even if saving failed this time.
  }
  return { ...page, layout }
}
