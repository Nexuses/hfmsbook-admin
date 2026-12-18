import { buildDefaultLitFestsData } from '@/data/litFests'
import type { CmsBlock } from './types'

/**
 * Homepage layouts used to ship both lit-fest design options (A stacked + B tickets).
 * Keep a single section: prefer stacked cards (A). Drop B when both are present, and
 * inject A above World Tour when neither exists.
 */
export function withLitFests(layout: CmsBlock[]): CmsBlock[] {
  const hasA = layout.some((b) => b.blockType === 'litFestsA' && b.enabled !== false)
  const hasB = layout.some((b) => b.blockType === 'litFestsB' && b.enabled !== false)

  // Already has the preferred variant — strip the ticket-row duplicate if present.
  if (hasA) {
    return hasB ? layout.filter((b) => b.blockType !== 'litFestsB') : layout
  }

  // Only B exists — keep it (admin may have chosen that layout).
  if (hasB) return layout

  const at = layout.findIndex((b) => b.blockType === 'cityEvents')
  if (at < 0) return layout

  const block: CmsBlock = {
    id: 'auto_litFestsA',
    blockType: 'litFestsA',
    label: 'Literature festivals (stacked cards)',
    enabled: true,
    data: structuredClone(buildDefaultLitFestsData()) as unknown as Record<string, unknown>,
  }

  return [...layout.slice(0, at), block, ...layout.slice(at)]
}
