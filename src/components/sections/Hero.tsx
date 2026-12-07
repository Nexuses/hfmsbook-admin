import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import { BOOK_AVAILABILITY } from '../../data/bookPageContent'
import { ASSETS } from '../../data/site'
import { resolveNavHref } from '../../utils/nav'
import { useModal } from '../../context/ModalContext'
import { revealDelay } from '../../utils/reveal'

const HERO_QUOTE =
  'The greatest danger of the artificial intelligence (AI) age is not smarter machines. It is humans slowly losing belief in their own uniqueness.'

const HERO_VIDEO_TITLE = 'Why humans still matter'

export type HeroCmsData = {
  quote?: string
  ctaLabel?: string
  showVideo?: boolean
  youtubeId?: string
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
  const { openYoutubeVideo } = useModal()
  const citiesHref = resolveNavHref(
    { href: '#cities-cards', sectionId: 'cities-cards' },
    router.pathname,
  )

  const quote = cmsData?.quote?.trim() || HERO_QUOTE
  const ctaLabel = cmsData?.ctaLabel?.trim() || 'Meet Vineet Nayar'
  // The video comes only from the admin: shown when the checkbox is on and a valid ID/URL is set.
  const youtubeId = parseYoutubeId(cmsData?.youtubeId)
  const showVideo = Boolean(cmsData?.showVideo) && Boolean(youtubeId)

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
              <b>Why we choose</b>
            </span>
            <span className="hero-line">
              <b>
                <span className="hero-mark-wrap">
                  <img className="hero-mark" src={ASSETS.heroMark} alt="Humans First" />
                </span>
              </b>
            </span>
          </h1>

          <p className="hero-quote">{quote}</p>
        </div>

        <div className="hero-actions">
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
        </div>

        {showVideo ? (
          <div className="hero-video-wrap">
            <button
              type="button"
              className="hero-video-trigger reveal reveal-from-bottom"
              style={revealDelay(90)}
              onClick={() => openYoutubeVideo(youtubeId, HERO_VIDEO_TITLE)}
              aria-label={`Play ${HERO_VIDEO_TITLE}`}
            >
              <img
                src={`https://img.youtube.com/vi/${youtubeId}/maxresdefault.jpg`}
                alt={`Watch ${HERO_VIDEO_TITLE}`}
                className="hero-video-thumb"
                loading="lazy"
                onError={(event) => {
                  const img = event.currentTarget
                  const fallback = `https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg`
                  if (img.src !== fallback) img.src = fallback
                }}
              />
              <span className="hero-video-play" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M8 5v14l11-7z" />
                </svg>
              </span>
              <span className="hero-video-label">Watch the video</span>
            </button>
          </div>
        ) : null}
      </div>
    </section>
  )
}
