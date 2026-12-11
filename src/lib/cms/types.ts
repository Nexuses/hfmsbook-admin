export type CmsPageStatus = 'draft' | 'published'

export type CmsPageTemplate =
  | 'home'
  | 'faq'
  | 'blank'
  | 'content'
  | 'contact'
  | 'event'
  | 'audiobook'

export type CmsMediaKind = 'image' | 'video' | 'file'

export type CmsBlockType =
  | 'hero'
  | 'bookAnimation'
  | 'cities'
  | 'litFestsA'
  | 'litFestsB'
  | 'cityEvents'
  | 'authorHero'
  | 'mosaic'
  | 'wall'
  | 'testimonials'
  | 'promise'
  | 'faq'
  | 'manifesto'
  | 'movement'
  | 'truth'
  | 'conversation'
  | 'sparks'
  | 'experience'
  | 'wallIframe'
  | 'richText'
  | 'media'
  | 'video'
  | 'cards'
  | 'cta'
  | 'logoStrip'
  | 'embed'
  | 'eventMeta'
  | 'linkList'
  | 'audiobook'
  | 'audiobookHero'
  | 'audiobookPreview'
  | 'audiobookThink'
  | 'audiobookAsk'
  | 'audiobookNote'
  | 'audiobookJoin'
  | 'audiobookCta'

export type CmsBlock = {
  id: string
  blockType: CmsBlockType
  label: string
  enabled: boolean
  data: Record<string, unknown>
}

export type CmsPageSeo = {
  title?: string
  description?: string
}

export type CmsEventMeta = {
  city?: string
  date?: string
  venue?: string
  featured?: boolean
  heroImage?: string
}

export type CmsPage = {
  title: string
  slug: string
  template: CmsPageTemplate
  status: CmsPageStatus
  seo?: CmsPageSeo
  layout: CmsBlock[]
  /** Structured event fields when template is `event`. */
  eventMeta?: CmsEventMeta
  createdAt: Date
  updatedAt: Date
}

export type CmsPagePublic = {
  id: string
  title: string
  slug: string
  template: CmsPageTemplate
  status: CmsPageStatus
  seo?: CmsPageSeo
  layout: CmsBlock[]
  eventMeta?: CmsEventMeta
  createdAt: string
  updatedAt: string
}

export type CmsNavDropdownItem = {
  id: string
  label: string
  href: string
  sectionId?: string
  isRoute?: boolean
  enabled?: boolean
}

export type CmsNavLink = {
  id: string
  label: string
  href: string
  side: 'left' | 'right'
  sectionId?: string
  isRoute?: boolean
  enabled?: boolean
  /** When present with at least one enabled child, this nav item renders as a dropdown. */
  children?: CmsNavDropdownItem[]
}

export type CmsFooterLink = {
  id: string
  label: string
  href: string
  sectionId?: string
  isRoute?: boolean
  isExternal?: boolean
  enabled?: boolean
}

export type CmsSocialLink = {
  id: string
  label: string
  href: string
  enabled?: boolean
}

export type CmsCommunitySignup = {
  enabled: boolean
  heading: string
  body: string
  ctaLabel: string
  ctaHref: string
}

export type CmsSiteSettings = {
  key: 'site'
  navLinks: CmsNavLink[]
  footerLinks: CmsFooterLink[]
  socialLinks: CmsSocialLink[]
  communitySignup: CmsCommunitySignup
  updatedAt: Date
}

export type CmsSiteSettingsPublic = {
  navLinks: CmsNavLink[]
  footerLinks: CmsFooterLink[]
  socialLinks: CmsSocialLink[]
  communitySignup: CmsCommunitySignup
  updatedAt: string
}

export type CmsMedia = {
  filename: string
  originalName: string
  mimeType: string
  filesize: number
  url: string
  kind: CmsMediaKind
  alt?: string
  archived?: boolean
  createdAt: Date
  updatedAt: Date
}

export type CmsMediaPublic = {
  id: string
  filename: string
  originalName: string
  mimeType: string
  filesize: number
  url: string
  kind: CmsMediaKind
  alt?: string
  archived?: boolean
  createdAt: string
  updatedAt: string
}

export type BlockCatalogItem = {
  type: CmsBlockType
  label: string
  description: string
  defaultData?: Record<string, unknown>
}

export type PageTemplateDefinition = {
  label: string
  description: string
  defaultBlocks: CmsBlockType[]
}
