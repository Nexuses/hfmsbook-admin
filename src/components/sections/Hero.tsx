import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import { BOOK_AVAILABILITY } from '../../data/bookPageContent'
import { HERO_DEFAULTS } from '../../lib/cms/heroDefaults'
import { resolveNavHref } from '../../utils/nav'
import { useModal } from '../../context/ModalContext'
import { revealDelay } from '../../utils/reveal'
import { readButtons } from '../../lib/cms/buttons'
import { HeroLoopVideo } from './HeroLoopVideo'

/** The hero plays the first N seconds of the video muted, on a loop. */
const HERO_LOOP_SECONDS = 10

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
  const [loopVideo, setLoopVideo] = useState(false)
  const { openYoutubeVideo } = useModal()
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
  // The video comes only from the admin: shown when the checkbox is on and a valid ID/URL is set.
  const youtubeId = parseYoutubeId(cmsData?.youtubeId)
  const showVideo = Boolean(cmsData?.showVideo) && Boolean(youtubeId)

  // Start the muted preview loop after mount, and skip it for people who prefer reduced motion.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) setLoopVideo(true)
    })
    return () => cancelAnimationFrame(frame)
  }, [])

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      requestAnimationFrame(() => setEntered(true))
    })
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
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

        {showVideo ? (
          <div className="hero-video-wrap">
            <div
              className="hero-video-trigger reveal reveal-from-bottom"
              style={revealDelay(90)}
            >
              <img
                src={`https://img.youtube.com/vi/${youtubeId}/maxresdefault.jpg`}
                alt=""
                className="hero-video-thumb"
                loading="lazy"
                onError={(event) => {
                  const img = event.currentTarget
                  const fallback = `https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg`
                  if (img.src !== fallback) img.src = fallback
                }}
              />
              {loopVideo ? <HeroLoopVideo youtubeId={youtubeId} seconds={HERO_LOOP_SECONDS} /> : null}
              <span className="hero-video-label">{videoLabel}</span>
              <button
                type="button"
                className="hero-video-hit"
                onClick={() => openYoutubeVideo(youtubeId, videoTitle)}
                aria-label={`Play ${videoTitle}`}
              />
            </div>
          </div>
        ) : null}
      </div>
    </section>
  )
}
