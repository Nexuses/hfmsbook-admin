import { buildDefaultLitFestsData } from '@/data/litFests'
import type { CmsBlock } from './types'

/**
 * Saved homepage layouts predate the literature festival blocks. When a layout has neither,
 * insert them just above the World Tour (cityEvents) block. Used by the public homepage and the
 * admin page editor so both see the same blocks; saving the page stores them in the layout.
 */
export function withLitFests(layout: CmsBlock[]): CmsBlock[] {
  if (layout.some((b) => b.blockType === 'litFestsA' || b.blockType === 'litFestsB')) return layout
  const at = layout.findIndex((b) => b.blockType === 'cityEvents')
  if (at < 0) return layout
  const data = buildDefaultLitFestsData() as unknown as Record<string, unknown>
  const make = (blockType: 'litFestsA' | 'litFestsB', label: string): CmsBlock => ({
    id: `auto_${blockType}`,
    blockType,
    label,
    enabled: true,
    data: structuredClone(data),
  })
  return [
    ...layout.slice(0, at),
    make('litFestsA', 'Literature festivals (stacked cards)'),
    make('litFestsB', 'Literature festivals (ticket rows)'),
    ...layout.slice(at),
  ]
}
