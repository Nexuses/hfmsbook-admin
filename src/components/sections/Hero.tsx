import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import { BOOK_AVAILABILITY } from '../../data/bookPageContent'
import { HERO_DEFAULTS } from '../../lib/cms/heroDefaults'
import { resolveNavHref } from '../../utils/nav'
import { readButtons } from '../../lib/cms/buttons'
import { HeroVideoSection } from './HeroVideoSection'

export type HeroCmsData = {
  headingLead?: string
  markImage?: string
  markAlt?: string
  quote?: string
  videoLabel?: string
  videoTitle?: string
  ctaLabel?: string
  showVideo?: boolean
  youtubeId?: string
  /** Admin-edited buttons. When missing, the two original buttons are shown. */
  buttons?: unknown
}

/** Accepts a bare ID or any YouTube URL (watch, youtu.be, embed, shorts). */
function parseYoutubeId(value?: string): string {
  const raw = (value || '').trim()
  if (!raw) return ''
  const match = raw.match(/(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/|\/live\/)([A-Za-z0-9_-]{11})/)
  if (match) return match[1]
  return /^[A-Za-z0-9_-]{11}$/.test(raw) ? raw : ''
}

export function Hero({ cmsData }: { cmsData?: HeroCmsData } = {}) {
  const router = useRouter()
  const [entered, setEntered] = useState(false)
  const citiesHref = resolveNavHref(
    { href: '#cities-cards', sectionId: 'cities-cards' },
    router.pathname,
  )

  const quote = cmsData?.quote?.trim() || HERO_DEFAULTS.quote
  const headingLead = cmsData?.headingLead?.trim() || HERO_DEFAULTS.headingLead
  const markImage = cmsData?.markImage?.trim() || HERO_DEFAULTS.markImage
  const markAlt = cmsData?.markAlt?.trim() || HERO_DEFAULTS.markAlt
  const videoLabel = cmsData?.videoLabel?.trim() || HERO_DEFAULTS.videoLabel
  const videoTitle = cmsData?.videoTitle?.trim() || HERO_DEFAULTS.videoTitle
  const ctaLabel = cmsData?.ctaLabel?.trim() || 'Meet Vineet Nayar'
  const customButtons = Array.isArray(cmsData?.buttons) ? readButtons(cmsData?.buttons) : null
  // Show by default (featured video). Explicit admin "Show video" off only hides when an ID was set.
  const configuredId = parseYoutubeId(cmsData?.youtubeId)
  const youtubeId = configuredId || parseYoutubeId(HERO_DEFAULTS.youtubeId)
  const showVideo =
    cmsData?.showVideo === false && Boolean(configuredId) ? false : Boolean(youtubeId)

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      requestAnimationFrame(() => setEntered(true))
    })
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <>
    <section className={`hero${entered ? ' hero-enter' : ''}`} data-hero>
      <div className="hero-content">
        <div className="hero-main">
          <h1 className="display">
            <span className="hero-line">
              <b>{headingLead}</b>
            </span>
            <span className="hero-line">
              <b>
                <span className="hero-mark-wrap">
                  <img className="hero-mark" src={markImage} alt={markAlt} />
                </span>
              </b>
            </span>
          </h1>

          <p className="hero-quote">{quote}</p>
        </div>

        <div className="hero-actions">
          {customButtons ? (
            customButtons.map((button) => (
              <a
                key={button.id}
                className={`btn magnetic${button.variant === 'secondary' ? ' secondary' : ''}`}
                href={button.href.startsWith('#') ? resolveNavHref({ href: button.href, sectionId: button.href.slice(1) }, router.pathname) : button.href}
                {...(button.href.startsWith('#') ? { 'data-section-link': button.href.slice(1) } : {})}
                {...(button.newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              >
                {button.label}
              </a>
            ))
          ) : (
            <>
            <a className="btn magnetic hero-register-btn" href={citiesHref} data-section-link="cities-cards">
              <span className="hero-register-btn-label">
                <span>{ctaLabel}</span>
                <span>in your city</span>
              </span>
            </a>
            <a
              className="btn secondary magnetic"
              href={BOOK_AVAILABILITY.amazonUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Buy Now on Amazon
            </a>
            </>
          )}
        </div>

      </div>
    </section>
    {showVideo ? <HeroVideoSection youtubeId={youtubeId} label={videoLabel} title={videoTitle} /> : null}
    </>
  )
}
