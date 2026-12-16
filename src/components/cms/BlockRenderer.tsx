import { AuthorHero, type AuthorHeroCmsData } from '@/components/sections/AuthorHero'
import { BookAnimation } from '@/components/sections/BookAnimation'
import { Cities } from '@/components/sections/Cities'
import { CityEvents, type CityEventsCmsData } from '@/components/sections/CityEvents'
import { LitFestsA, LitFestsB } from '@/components/sections/LitFests'
import type { LitFestsCmsData } from '@/data/litFests'
import { Hero, type HeroCmsData } from '@/components/sections/Hero'
import { cmsHeadingPick, hasCmsText } from '@/lib/cms/cmsText'
import { richBodyToHtml } from '@/lib/cms/sanitizeHtml'
import { AudiobookLegacyBlock, renderAudiobookBlock } from '@/components/sections/audiobook/blocks'
import { AudiobookPlayerProvider } from '@/components/sections/audiobook/AudiobookPlayerContext'
import { AUDIOBOOK_BLOCK_TYPES, type AudiobookBlockType } from '@/data/audiobook'
import { CmsButtons } from '@/components/cms/CmsButtons'
import { readButtons } from '@/lib/cms/buttons'
import { TextStyleScope } from '@/components/cms/TextStyleScope'
import { elementStylesCss, readElementStyles, safeBlockId } from '@/lib/cms/elementStyles'
import { sectionStyleProps } from '@/lib/cms/sectionStyle'
import { textSizeWrapperProps } from '@/lib/cms/textSizes'
import { resolveTextStyles } from '@/lib/cms/textStyles'
import { Manifesto, type ManifestoCmsData } from '@/components/sections/Manifesto'
import { Mosaic, type MosaicCmsData } from '@/components/sections/Mosaic'
import { Promise, type PromiseCmsData } from '@/components/sections/Promise'
import { Testimonials } from '@/components/sections/Testimonials'
import { WallWidget, type WallCmsData } from '@/components/sections/WallWidget'
import type { BookAnimationCmsData } from '@/lib/cms/bookDefaults'
import { Conversation } from '@/components/sections/dormant/Conversation'
import { Experience } from '@/components/sections/dormant/Experience'
import { Movement } from '@/components/sections/dormant/Movement'
import { Sparks } from '@/components/sections/dormant/Sparks'
import { Truth } from '@/components/sections/dormant/Truth'
import { WallIframe } from '@/components/sections/dormant/WallIframe'
import { FaqAccordion } from '@/components/sections/faq/FaqAccordion'
import type { City } from '@/data/cities'
import { FAQ_HEADING, FAQ_ITEMS, type FaqItem } from '@/data/faq'
import type { TestimonialRow } from '@/data/testimonials'
import type { CmsBlock } from '@/lib/cms/types'

type CitiesData = {
  heading?: {
    titleLead?: string
    titleHighlight?: string
    subtitle?: string
  }
  cities?: City[]
}

type TestimonialsData = {
  heading?: {
    titleLead?: string
    titleHighlight?: string
    lede?: string
  }
  rows?: TestimonialRow[]
}

type FaqData = {
  heading?: {
    eyebrow?: string
    titleLead?: string
    titleHighlight?: string
    lede?: string
  }
  items?: FaqItem[]
}

function RichTextBlock({ data }: { data: Record<string, unknown> }) {
  const eyebrow = typeof data.eyebrow === 'string' ? data.eyebrow : ''
  const title = typeof data.title === 'string' ? data.title : ''
  const body = typeof data.body === 'string' ? richBodyToHtml(data.body) : ''

  return (
    <section className="cms-frontend-rich">
      <div className="cms-frontend-rich-inner">
        {eyebrow ? <p className="hfms-faq-eyebrow">{eyebrow}</p> : null}
        {title ? <h2 className="display">{title}</h2> : null}
        {body ? <div className="cms-rich-body" dangerouslySetInnerHTML={{ __html: body }} /> : null}
      </div>
    </section>
  )
}

function MediaBlock({ data }: { data: Record<string, unknown> }) {
  const url = typeof data.url === 'string' ? data.url : ''
  const alt = typeof data.alt === 'string' ? data.alt : ''
  const caption = typeof data.caption === 'string' ? data.caption : ''
  if (!url) return null

  return (
    <section className="cms-frontend-media">
      <div className="cms-frontend-media-inner">
        <img src={url} alt={alt || ''} style={{ width: '100%', borderRadius: 18 }} />
        {caption ? <p className="lede">{caption}</p> : null}
      </div>
    </section>
  )
}

function VideoBlock({ data }: { data: Record<string, unknown> }) {
  const url = typeof data.url === 'string' ? data.url : ''
  const poster = typeof data.poster === 'string' ? data.poster : undefined
  const title = typeof data.title === 'string' ? data.title : ''
  if (!url) return null

  return (
    <section className="cms-frontend-video">
      <div className="cms-frontend-video-inner">
        {title ? <h2 className="display">{title}</h2> : null}
        <video src={url} poster={poster} controls playsInline style={{ width: '100%', borderRadius: 18 }} />
      </div>
    </section>
  )
}

function parseRadius(value: unknown, fallback: number) {
  if (typeof value === 'number' && Number.isFinite(value) && value >= 0) return value
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    if (Number.isFinite(parsed) && parsed >= 0) return parsed
  }
  return fallback
}

function CardsBlock({ data }: { data: Record<string, unknown> }) {
  const title = typeof data.title === 'string' ? data.title : 'Cards'
  const sectionRadius = parseRadius(data.borderRadius, 16)
  const items = Array.isArray(data.items) ? data.items : []

  return (
    <section className="cms-frontend-cards">
      <div className="cms-frontend-cards-inner">
        <h2 className="display">{title}</h2>
        <div className="cms-frontend-cards-grid">
          {items.map((item, index) => {
            const card = item && typeof item === 'object' ? (item as Record<string, unknown>) : {}
            const image = typeof card.image === 'string' ? card.image : ''
            const href = typeof card.href === 'string' ? card.href.trim() : ''
            const radius = parseRadius(card.borderRadius, sectionRadius)
            const imageRadius = Math.max(0, radius > 4 ? radius - 4 : radius)
            const body = (
              <>
                {image ? (
                  <img
                    src={image}
                    alt=""
                    className="cms-frontend-card-image"
                    style={{ borderRadius: `${imageRadius}px` }}
                  />
                ) : null}
                <h3>{typeof card.title === 'string' ? card.title : `Card ${index + 1}`}</h3>
                <p>{typeof card.body === 'string' ? card.body : ''}</p>
              </>
            )
            const style = { borderRadius: `${radius}px` }
            if (href) {
              return (
                <a
                  key={typeof card.id === 'string' ? card.id : index}
                  className="cms-frontend-card cms-frontend-card-link"
                  href={href}
                  style={style}
                >
                  {body}
                </a>
              )
            }
            return (
              <article
                key={typeof card.id === 'string' ? card.id : index}
                className="cms-frontend-card"
                style={style}
              >
                {body}
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}

function CtaBlock({ data }: { data: Record<string, unknown> }) {
  const eyebrow = typeof data.eyebrow === 'string' ? data.eyebrow : ''
  const title = typeof data.title === 'string' ? data.title : ''
  const body = typeof data.body === 'string' ? data.body : ''
  const primaryLabel = typeof data.primaryLabel === 'string' ? data.primaryLabel : ''
  const primaryHref = typeof data.primaryHref === 'string' ? data.primaryHref : '#'
  const secondaryLabel = typeof data.secondaryLabel === 'string' ? data.secondaryLabel : ''
  const secondaryHref = typeof data.secondaryHref === 'string' ? data.secondaryHref : '#'

  return (
    <section className="cms-frontend-cta">
      <div className="cms-frontend-cta-inner">
        {eyebrow ? <p className="hfms-faq-eyebrow">{eyebrow}</p> : null}
        {title ? <h2 className="display">{title}</h2> : null}
        {body ? <p className="lede">{body}</p> : null}
        <div className="cms-frontend-cta-actions">
          {primaryLabel ? (
            <a className="cms-frontend-btn-primary" href={primaryHref}>
              {primaryLabel}
            </a>
          ) : null}
          {secondaryLabel ? (
            <a className="cms-frontend-btn-ghost" href={secondaryHref}>
              {secondaryLabel}
            </a>
          ) : null}
        </div>
      </div>
    </section>
  )
}

function LogoStripBlock({ data }: { data: Record<string, unknown> }) {
  const heading = typeof data.heading === 'string' ? data.heading : ''
  const logos = Array.isArray(data.logos) ? data.logos : []

  return (
    <section className="cms-frontend-logos">
      <div className="cms-frontend-logos-inner">
        {heading ? <h2 className="display">{heading}</h2> : null}
        <div className="cms-frontend-logos-row">
          {logos.map((entry, index) => {
            const logo = entry && typeof entry === 'object' ? (entry as Record<string, unknown>) : {}
            const image = typeof logo.image === 'string' ? logo.image : ''
            const alt = typeof logo.alt === 'string' ? logo.alt : ''
            const href = typeof logo.href === 'string' ? logo.href : ''
            if (!image) return null
            const img = <img src={image} alt={alt || ''} />
            return href ? (
              <a key={typeof logo.id === 'string' ? logo.id : index} href={href} className="cms-frontend-logo">
                {img}
              </a>
            ) : (
              <span key={typeof logo.id === 'string' ? logo.id : index} className="cms-frontend-logo">
                {img}
              </span>
            )
          })}
        </div>
      </div>
    </section>
  )
}

function EmbedBlock({ data }: { data: Record<string, unknown> }) {
  const title = typeof data.title === 'string' ? data.title : ''
  const provider = typeof data.provider === 'string' ? data.provider : 'iframe'
  const url = typeof data.url === 'string' ? data.url : ''
  const html = typeof data.html === 'string' ? data.html : ''
  const aspectRatio = typeof data.aspectRatio === 'string' ? data.aspectRatio : '16 / 9'

  return (
    <section className="cms-frontend-embed">
      <div className="cms-frontend-embed-inner">
        {title ? <h2 className="display">{title}</h2> : null}
        <div className="cms-frontend-embed-frame" style={{ aspectRatio }}>
          {provider === 'html' && html ? (
            <div dangerouslySetInnerHTML={{ __html: html }} />
          ) : url ? (
            <iframe src={url} title={title || 'Embedded content'} loading="lazy" allowFullScreen />
          ) : null}
        </div>
      </div>
    </section>
  )
}

function EventMetaBlock({ data }: { data: Record<string, unknown> }) {
  const city = typeof data.city === 'string' ? data.city : ''
  const date = typeof data.date === 'string' ? data.date : ''
  const venue = typeof data.venue === 'string' ? data.venue : ''
  const heroImage = typeof data.heroImage === 'string' ? data.heroImage : ''
  const featured = Boolean(data.featured)
  const gallery = Array.isArray(data.gallery) ? data.gallery : []
  const links = Array.isArray(data.links) ? data.links : []

  return (
    <section className="cms-frontend-event-meta">
      <div className="cms-frontend-event-meta-inner">
        {featured ? <p className="hfms-faq-eyebrow">Featured event</p> : null}
        {city ? <h2 className="display">{city}</h2> : null}
        <p className="lede">
          {[date, venue].filter(Boolean).join(' · ')}
        </p>
        {heroImage ? <img src={heroImage} alt={city || 'Event'} className="cms-frontend-event-hero" /> : null}
        {gallery.length ? (
          <div className="cms-frontend-cards-grid">
            {gallery.map((entry, index) => {
              const item = entry && typeof entry === 'object' ? (entry as Record<string, unknown>) : {}
              const url = typeof item.url === 'string' ? item.url : ''
              if (!url) return null
              return (
                <figure key={typeof item.id === 'string' ? item.id : index} className="cms-frontend-card">
                  <img src={url} alt={typeof item.alt === 'string' ? item.alt : ''} className="cms-frontend-card-image" />
                  {typeof item.caption === 'string' && item.caption ? <figcaption>{item.caption}</figcaption> : null}
                </figure>
              )
            })}
          </div>
        ) : null}
        {links.length ? (
          <div className="cms-frontend-cta-actions">
            {links.map((entry, index) => {
              const item = entry && typeof entry === 'object' ? (entry as Record<string, unknown>) : {}
              const label = typeof item.label === 'string' ? item.label : `Link ${index + 1}`
              const href = typeof item.href === 'string' ? item.href : '#'
              return (
                <a key={typeof item.id === 'string' ? item.id : index} className="cms-frontend-btn-primary" href={href}>
                  {label}
                </a>
              )
            })}
          </div>
        ) : null}
      </div>
    </section>
  )
}

function LinkListBlock({ data }: { data: Record<string, unknown> }) {
  const title = typeof data.title === 'string' ? data.title : ''
  const links = Array.isArray(data.links) ? data.links : []

  return (
    <section className="cms-frontend-links">
      <div className="cms-frontend-links-inner">
        {title ? <h2 className="display">{title}</h2> : null}
        <ul>
          {links.map((entry, index) => {
            const item = entry && typeof entry === 'object' ? (entry as Record<string, unknown>) : {}
            const label = typeof item.label === 'string' ? item.label : `Link ${index + 1}`
            const href = typeof item.href === 'string' ? item.href : '#'
            return (
              <li key={typeof item.id === 'string' ? item.id : index}>
                <a href={href}>{label}</a>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}

function FaqBlock({ data }: { data: FaqData }) {
  const headingData = (data.heading || {}) as Record<string, unknown>
  const heading = {
    eyebrow: cmsHeadingPick(headingData, 'eyebrow', FAQ_HEADING.eyebrow),
    titleLead: cmsHeadingPick(headingData, 'titleLead', FAQ_HEADING.titleLead),
    titleHighlight: cmsHeadingPick(headingData, 'titleHighlight', FAQ_HEADING.titleHighlight),
    lede: cmsHeadingPick(headingData, 'lede', FAQ_HEADING.lede),
  }
  const showTitle = hasCmsText(heading.titleLead, heading.titleHighlight)
  const items = Array.isArray(data.items) ? data.items : FAQ_ITEMS

  return (
    <section className="hfms-faq-section" aria-label="Frequently asked questions">
      <div className="hfms-faq-wrap">
        <div className="hfms-faq-copy">
          {heading.eyebrow ? (
            <p className="hfms-faq-eyebrow" data-cms-path="heading.eyebrow">
              {heading.eyebrow}
            </p>
          ) : null}
          {showTitle ? (
            <h2 className="hfms-faq-title">
              {heading.titleLead ? (
                <span className="hfms-faq-title-lead" data-cms-path="heading.titleLead">
                  {heading.titleLead}
                </span>
              ) : null}
              {heading.titleHighlight ? (
                <span className="hand-highlight" data-cms-path="heading.titleHighlight">
                  {heading.titleHighlight}
                </span>
              ) : null}
            </h2>
          ) : null}
          {heading.lede ? (
            <p className="hfms-faq-lede" data-cms-path="heading.lede">
              {heading.lede}
            </p>
          ) : null}
        </div>
        <FaqAccordion items={items} />
      </div>
    </section>
  )
}

function renderBlockContent(block: CmsBlock) {
  switch (block.blockType) {
    case 'hero':
      return <Hero cmsData={block.data as HeroCmsData} />
    case 'bookAnimation':
      return <BookAnimation cmsData={block.data as BookAnimationCmsData} />
    case 'cities':
      return <Cities cmsData={block.data as CitiesData} />
    case 'litFestsA':
      return <LitFestsA cmsData={block.data as LitFestsCmsData} />
    case 'litFestsB':
      return <LitFestsB cmsData={block.data as LitFestsCmsData} />
    case 'cityEvents':
      return <CityEvents cmsData={block.data as CityEventsCmsData} />
    case 'authorHero':
      return <AuthorHero cmsData={block.data as AuthorHeroCmsData} />
    case 'mosaic':
      return <Mosaic cmsData={block.data as MosaicCmsData} />
    case 'wall':
      return <WallWidget cmsData={block.data as WallCmsData} />
    case 'testimonials':
      return <Testimonials cmsData={block.data as TestimonialsData} />
    case 'promise':
      return <Promise cmsData={block.data as PromiseCmsData} />
    case 'faq':
      return <FaqBlock data={block.data as FaqData} />
    case 'manifesto':
      return <Manifesto cmsData={block.data as ManifestoCmsData} />
    case 'movement':
      return <Movement />
    case 'truth':
      return <Truth />
    case 'conversation':
      return <Conversation />
    case 'sparks':
      return <Sparks />
    case 'experience':
      return <Experience />
    case 'wallIframe':
      return <WallIframe />
    case 'richText':
      return <RichTextBlock data={block.data} />
    case 'media':
      return <MediaBlock data={block.data} />
    case 'video':
      return <VideoBlock data={block.data} />
    case 'cards':
      return <CardsBlock data={block.data} />
    case 'cta':
      return <CtaBlock data={block.data} />
    case 'logoStrip':
      return <LogoStripBlock data={block.data} />
    case 'embed':
      return <EmbedBlock data={block.data} />
    case 'eventMeta':
      return <EventMetaBlock data={block.data} />
    case 'linkList':
      return <LinkListBlock data={block.data} />
    case 'audiobook':
      return <AudiobookLegacyBlock cmsData={block.data} />
    default:
      if ((AUDIOBOOK_BLOCK_TYPES as readonly string[]).includes(block.blockType)) {
        return renderAudiobookBlock(block.blockType as AudiobookBlockType, block.data)
      }
      return null
  }
}

export function BlockRenderer({ block, editing = false }: { block: CmsBlock; editing?: boolean }) {
  if (!block.enabled) return null

  const baseContent = renderBlockContent(block)
  const extraButtons = readButtons(block.data?.extraButtons)
  // Buttons added from Admin (Extra buttons panel) appear under any section.
  const withButtons =
    baseContent && extraButtons.length ? (
      <>
        {baseContent}
        <CmsButtons buttons={extraButtons} />
      </>
    ) : (
      baseContent
    )
  // Element styles (Figma-style box edits) are scoped to this wrapper, which adds no layout box.
  // Public pages only get the wrapper when the block has box edits; the visual editor always does.
  const elementStyles = readElementStyles(block.data)
  const hasElementStyles = Object.keys(elementStyles).length > 0
  const content =
    withButtons && (hasElementStyles || editing) ? (
      <div data-eb={safeBlockId(block.id)} style={{ display: 'contents' }}>
        {withButtons}
        {hasElementStyles ? (
          <style
            dangerouslySetInnerHTML={{ __html: elementStylesCss(block.id, elementStyles, editing) }}
          />
        ) : null}
      </div>
    ) : (
      withButtons
    )
  const wrapper = textSizeWrapperProps(block.data)
  const hasTextStyles = resolveTextStyles(block.data).length > 0
  // Blocks without any text styling render exactly as before (no wrapper element).
  const inner =
    (!wrapper && !hasTextStyles) || !content ? (
      content
    ) : (
      <TextStyleScope data={block.data} levelStyle={wrapper?.style} levelAttrs={wrapper?.attrs}>
        {content}
      </TextStyleScope>
    )
  // Design settings from the visual editor (background, spacing, alignment...).
  const design = sectionStyleProps(block.data)
  if (!design || !inner) return inner
  return (
    <div id={design.id} className={design.className} style={design.style}>
      {inner}
    </div>
  )
}

export function CmsPageRenderer({ layout }: { layout: CmsBlock[] }) {
  return (
    <AudiobookPlayerProvider layout={layout}>
      {layout.map((block) => (
        <BlockRenderer key={block.id} block={block} />
      ))}
    </AudiobookPlayerProvider>
  )
}
