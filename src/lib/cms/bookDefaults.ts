import { BOOK_BLOCKS, BOOK_PANELS } from '@/data/bookPages'
import { FLIPBOOK_PAGE_IMAGES } from '@/data/flipbookPages'

export type BookAnimationPanelData = {
  id: string
  number: string
  section: string
  title: string
  subtitle: string
  quote: string
  body: string
  leftImage: string
  rightImage: string
}

export type BookAnimationBlockData = {
  id: string
  title: string
  body: string
  iconPath: string
}

export type BookAnimationCmsData = {
  heroCap?: string
  coverImage?: string
  ctaLabel?: string
  tapHint?: string
  panels?: BookAnimationPanelData[]
  blocks?: BookAnimationBlockData[]
}

export function buildDefaultBookAnimationData(): Required<
  Pick<BookAnimationCmsData, 'heroCap' | 'coverImage' | 'ctaLabel' | 'tapHint' | 'panels' | 'blocks'>
> {
  const panels = BOOK_PANELS.map((panel, index) => {
    const leftPage = 2 + index * 2
    const rightPage = leftPage + 1
    return {
      id: `panel_${panel.index}`,
      number: panel.number,
      section: panel.section,
      title: panel.title,
      subtitle: panel.subtitle,
      quote: panel.quote,
      body: panel.body,
      leftImage: FLIPBOOK_PAGE_IMAGES[leftPage] || '',
      rightImage: FLIPBOOK_PAGE_IMAGES[rightPage] || '',
    }
  })

  return {
    heroCap: '30 Sparks to Reimagine Winning in the Age of AI',
    coverImage: FLIPBOOK_PAGE_IMAGES[1] || '/assets/figma/book-cover.png',
    ctaLabel: 'What it is',
    tapHint: 'Tap the book to explore',
    panels,
    blocks: BOOK_BLOCKS.map((block, index) => ({
      id: `block_${index + 1}`,
      title: block.title,
      body: block.body,
      iconPath: block.iconPath,
    })),
  }
}

export function resolveBookAnimationData(cmsData?: BookAnimationCmsData | null) {
  const defaults = buildDefaultBookAnimationData()
  // Important: an empty array means the editor intentionally removed all items.
  // Only fall back to defaults when the field was never set.
  const rawPanels = Array.isArray(cmsData?.panels) ? cmsData.panels : defaults.panels
  const rawBlocks = Array.isArray(cmsData?.blocks) ? cmsData.blocks : defaults.blocks

  const panels = rawPanels.map((panel, index) => ({
    id: panel.id || `panel_${index + 1}`,
    number: panel.number || String(index + 1).padStart(2, '0'),
    section: panel.section || '',
    title: panel.title || '',
    subtitle: panel.subtitle || '',
    quote: panel.quote || '',
    body: panel.body || '',
    leftImage: panel.leftImage || '',
    rightImage: panel.rightImage || '',
  }))

  const blocks = rawBlocks.map((block, index) => ({
    id: block.id || `block_${index + 1}`,
    title: block.title || '',
    body: block.body || '',
    iconPath: block.iconPath || defaults.blocks[index]?.iconPath || defaults.blocks[0].iconPath,
  }))

  return {
    heroCap: cmsData?.heroCap?.trim() || defaults.heroCap,
    coverImage: cmsData?.coverImage?.trim() || defaults.coverImage,
    ctaLabel: cmsData?.ctaLabel?.trim() || defaults.ctaLabel,
    tapHint: cmsData?.tapHint?.trim() || defaults.tapHint,
    panels,
    blocks,
  }
}

export function buildFlipbookPageImages(data: ReturnType<typeof resolveBookAnimationData>) {
  // Only include pages for the current panels — do not keep leftover static spreads.
  const pages: Record<number, string> = {}
  pages[1] = data.coverImage || FLIPBOOK_PAGE_IMAGES[1] || '/assets/figma/book-cover.png'

  data.panels.forEach((panel, index) => {
    const leftPage = 2 + index * 2
    const rightPage = leftPage + 1
    const fallbackLeft = FLIPBOOK_PAGE_IMAGES[leftPage] || FLIPBOOK_PAGE_IMAGES[2] || ''
    const fallbackRight = FLIPBOOK_PAGE_IMAGES[rightPage] || FLIPBOOK_PAGE_IMAGES[3] || ''
    pages[leftPage] = panel.leftImage || fallbackLeft
    pages[rightPage] = panel.rightImage || fallbackRight
  })

  return pages
}
