import { randomBytes } from 'crypto'
import { buildDefaultAudiobookSectionData } from '@/data/audiobook'
import { buildDefaultLitFestsData } from '@/data/litFests'
import { buildDefaultBookAnimationData } from './bookDefaults'
import {
  buildDefaultAuthorHeroData,
  buildDefaultCityEventsData,
  buildDefaultManifestoData,
  buildDefaultMosaicData,
  buildDefaultPromiseData,
  buildDefaultWallData,
} from './sectionDefaults'
import type { BlockCatalogItem, CmsBlock, CmsBlockType, CmsPageTemplate, PageTemplateDefinition } from './types'

function newId() {
  return `blk_${Date.now().toString(36)}_${randomBytes(4).toString('hex')}`
}

export const BLOCK_CATALOG: BlockCatalogItem[] = [
  { type: 'hero', label: 'Hero', description: 'Homepage hero with quote and CTAs' },
  {
    type: 'bookAnimation',
    label: 'Book animation',
    description: 'Book launch / flip animation section',
    defaultData: buildDefaultBookAnimationData(),
  },
  { type: 'cities', label: 'Cities cards', description: 'City tour cards with reorderable sequence' },
  {
    type: 'litFestsA',
    label: 'Literature festivals (stacked cards)',
    description: 'Literature festival sessions as stacking scroll cards',
    defaultData: buildDefaultLitFestsData(),
  },
  {
    type: 'litFestsB',
    label: 'Literature festivals (ticket rows)',
    description: 'Literature festival sessions as ticket-style rows',
    defaultData: buildDefaultLitFestsData(),
  },
  {
    type: 'cityEvents',
    label: 'City events',
    description: 'World tour event highlights',
    defaultData: buildDefaultCityEventsData(),
  },
  {
    type: 'authorHero',
    label: 'Author hero',
    description: 'Vineet author spotlight',
    defaultData: buildDefaultAuthorHeroData(),
  },
  {
    type: 'mosaic',
    label: 'Mosaic',
    description: 'Vineet in action mosaic',
    defaultData: buildDefaultMosaicData(),
  },
  {
    type: 'wall',
    label: 'The Wall',
    description: 'Wall widget section',
    defaultData: buildDefaultWallData(),
  },
  { type: 'testimonials', label: 'Testimonials', description: 'Reorderable testimonial rows and quotes' },
  {
    type: 'promise',
    label: 'Promise',
    description: 'Closing promise / CTA section',
    defaultData: buildDefaultPromiseData(),
  },
  { type: 'faq', label: 'FAQ', description: 'Frequently asked questions accordion' },
  {
    type: 'manifesto',
    label: 'Manifesto',
    description: 'Manifesto section',
    defaultData: buildDefaultManifestoData(),
  },
  { type: 'movement', label: 'Movement', description: 'Movement section' },
  { type: 'truth', label: 'Truth', description: 'Truth section' },
  { type: 'conversation', label: 'Conversation', description: 'Conversation section' },
  { type: 'sparks', label: 'Sparks', description: 'Sparks section' },
  { type: 'experience', label: 'Experience', description: 'Experience section' },
  { type: 'wallIframe', label: 'Wall iframe', description: 'Embedded wall experience' },
  {
    type: 'richText',
    label: 'Rich text',
    description: 'Eyebrow, title, and body copy',
    defaultData: { eyebrow: '', title: 'New section', body: '' },
  },
  {
    type: 'media',
    label: 'Image',
    description: 'Single image block',
    defaultData: { url: '', alt: '', caption: '' },
  },
  {
    type: 'video',
    label: 'Video',
    description: 'Uploaded or hosted video',
    defaultData: { url: '', poster: '', title: '' },
  },
  {
    type: 'cards',
    label: 'Cards',
    description: 'Reorderable content cards with optional links and border radius',
    defaultData: {
      title: 'Cards',
      borderRadius: 16,
      items: [
        { id: 'card_1', title: 'Card one', body: 'Describe this card.', image: '', href: '', borderRadius: '' },
        { id: 'card_2', title: 'Card two', body: 'Describe this card.', image: '', href: '', borderRadius: '' },
      ],
    },
  },
  {
    type: 'cta',
    label: 'CTA',
    description: 'Call-to-action band with primary and secondary buttons',
    defaultData: {
      eyebrow: 'Join us',
      title: 'Ready to start?',
      body: 'Add a short supporting line for this call to action.',
      primaryLabel: 'Get started',
      primaryHref: '#',
      secondaryLabel: 'Learn more',
      secondaryHref: '#',
    },
  },
  {
    type: 'logoStrip',
    label: 'Logo strip',
    description: 'Heading plus reorderable partner / press logos',
    defaultData: {
      heading: 'As seen in',
      logos: [
        { id: 'logo_1', image: '', alt: 'Partner logo', href: '' },
        { id: 'logo_2', image: '', alt: 'Partner logo', href: '' },
      ],
    },
  },
  {
    type: 'embed',
    label: 'Embed',
    description: 'Iframe or HTML embed (video, form, map)',
    defaultData: {
      title: '',
      provider: 'iframe',
      url: '',
      html: '',
      aspectRatio: '16 / 9',
    },
  },
  {
    type: 'eventMeta',
    label: 'Event details',
    description: 'Date, venue, city, gallery and featured flag for event pages',
    defaultData: {
      city: '',
      date: '',
      venue: '',
      featured: false,
      heroImage: '',
      gallery: [],
      links: [],
    },
  },
  {
    type: 'audiobookHero',
    label: 'Audiobook: hero',
    description: 'Audiobook cover, title and "Listen on" platform buttons',
    defaultData: buildDefaultAudiobookSectionData('audiobookHero') as unknown as Record<string, unknown>,
  },
  {
    type: 'audiobookPreview',
    label: 'Audiobook: free preview',
    description: 'Preview player with waveform and the floating listen bar',
    defaultData: buildDefaultAudiobookSectionData('audiobookPreview') as unknown as Record<string, unknown>,
  },
  {
    type: 'audiobookThink',
    label: 'Audiobook: warm up your thinking',
    description: 'Weekly dilemma vote card',
    defaultData: buildDefaultAudiobookSectionData('audiobookThink') as unknown as Record<string, unknown>,
  },
  {
    type: 'audiobookAsk',
    label: 'Audiobook: ask Vineet',
    description: 'Question form with magazine promo',
    defaultData: buildDefaultAudiobookSectionData('audiobookAsk') as unknown as Record<string, unknown>,
  },
  {
    type: 'audiobookNote',
    label: 'Audiobook: note from the author',
    description: 'Quote card with the author message and portrait',
    defaultData: buildDefaultAudiobookSectionData('audiobookNote') as unknown as Record<string, unknown>,
  },
  {
    type: 'audiobookJoin',
    label: 'Audiobook: join the community',
    description: 'Community sign-up form',
    defaultData: buildDefaultAudiobookSectionData('audiobookJoin') as unknown as Record<string, unknown>,
  },
  {
    type: 'audiobookCta',
    label: 'Audiobook: closing call to action',
    description: 'Closing heading with platform buttons',
    defaultData: buildDefaultAudiobookSectionData('audiobookCta') as unknown as Record<string, unknown>,
  },
  {
    type: 'linkList',
    label: 'Link list',
    description: 'Reorderable list of labeled links',
    defaultData: {
      title: 'Useful links',
      links: [{ id: 'link_1', label: 'Register', href: '#' }],
    },
  },
]

const LABEL_BY_TYPE = Object.fromEntries(BLOCK_CATALOG.map((item) => [item.type, item.label])) as Record<
  CmsBlockType,
  string
>

const DEFAULT_DATA_BY_TYPE = Object.fromEntries(
  BLOCK_CATALOG.map((item) => [item.type, item.defaultData || {}]),
) as Record<CmsBlockType, Record<string, unknown>>

export const PAGE_TEMPLATES: Record<CmsPageTemplate, PageTemplateDefinition> = {
  home: {
    label: 'Homepage',
    description: 'Full homepage layout with tour cards, wall, testimonials, and promise.',
    defaultBlocks: [
      'hero',
      'bookAnimation',
      'cities',
      'litFestsA',
      'litFestsB',
      'cityEvents',
      'authorHero',
      'mosaic',
      'wall',
      'testimonials',
      'promise',
    ],
  },
  faq: {
    label: 'FAQ',
    description: 'FAQ page with accordion content.',
    defaultBlocks: ['faq'],
  },
  blank: {
    label: 'Blank',
    description: 'Empty page — add blocks yourself.',
    defaultBlocks: [],
  },
  content: {
    label: 'Content',
    description: 'Starter content page with rich text and cards.',
    defaultBlocks: ['richText', 'cards', 'media'],
  },
  contact: {
    label: 'Contact',
    description: 'Contact-oriented content page with rich text.',
    defaultBlocks: ['richText', 'cards'],
  },
  audiobook: {
    label: 'Audiobook',
    description: 'Audiobook landing page with platform links and audio preview.',
    defaultBlocks: [
      'audiobookHero',
      'audiobookPreview',
      'audiobookAsk',
      'audiobookNote',
      'audiobookJoin',
      'audiobookCta',
    ],
  },
  event: {
    label: 'Event / festival',
    description: 'Reusable event page: details, copy, gallery, CTA and links.',
    defaultBlocks: ['eventMeta', 'richText', 'cards', 'cta', 'linkList'],
  },
}

export function createBlock(
  type: CmsBlockType,
  overrides?: Partial<Pick<CmsBlock, 'label' | 'enabled' | 'data'>>,
): CmsBlock {
  return {
    id: newId(),
    blockType: type,
    label: overrides?.label || LABEL_BY_TYPE[type] || type,
    enabled: overrides?.enabled ?? true,
    data: structuredClone(overrides?.data ?? DEFAULT_DATA_BY_TYPE[type] ?? {}),
  }
}

export function createLayoutFromTemplate(template: CmsPageTemplate): CmsBlock[] {
  const definition = PAGE_TEMPLATES[template] || PAGE_TEMPLATES.blank
  return definition.defaultBlocks.map((type) => createBlock(type))
}

export function isCmsBlockType(value: string): value is CmsBlockType {
  return BLOCK_CATALOG.some((item) => item.type === value)
}
